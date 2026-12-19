package app.birbal.speech

import org.json.JSONArray
import org.json.JSONObject
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Base64

/**
 * Speech to text with ElevenLabs Scribe Live, used when the server has an ElevenLabs key with Speech
 * to Text access: a port of the web's ScribeSTT (frontend/src/lib/scribe_stt.js). Scribe detects the
 * language from the audio, so the picker's Auto really is automatic here.
 *
 * One WebSocket straight to ElevenLabs, opened with a single-use token from our server
 * (/api/scribe-token; the key stays on the server). [PhraseDetector] finds phrases: audio is streamed
 * only while someone is talking, partial text comes back as they speak, and on a pause we "commit" and
 * get the final text in about 100 ms. ElevenLabs closes a connection after a quiet spell; the next
 * phrase reconnects (its audio is queued meanwhile). Audio is sent only to be turned into text; Birbal
 * never saves it. A fatal error, or two failures in a row, reports [SpeechFailure.CLOUD_FAILED], and the
 * app moves to Android's own recognizer.
 *
 * Speaker labels (the server's ELEVENLABS_STT_DIARIZE): Scribe tells the voices apart and each phrase
 * goes on as said by "user" (who pressed Start) or "other" ([SpeakerTracker]). A phrase waits up to
 * [SpeakerTracker.LABEL_WAIT_MS] for its label after its text. The person's first phrase (at most 4 s)
 * is kept in memory while listening and played to Scribe again at each reconnect, so its labels stay
 * matched; it is dropped when listening stops.
 *
 * Main thread only: [connector] and [mic] call back on the main thread.
 */
class ScribeListener(
    private val connector: ScribeConnector,
    private val mic: Mic,
    private val onInterim: (String) -> Unit,
    private val onFinal: (text: String, endedAt: Long, speaker: String?) -> Unit,
    private val onLevel: (Float) -> Unit,
    private val onStarted: () -> Unit,
    private val onFatal: (SpeechFailure) -> Unit,
    private val timers: (Long, () -> Unit) -> (() -> Unit),
    private val now: () -> Long,
    private val onVoiceNeeded: (Boolean) -> Unit = {},
) : SpeechEngine {

    /** One connection to Scribe, already past "session_started". */
    interface Socket {
        fun send(text: String)
        fun close()

        /** The server asked Scribe to label speakers on this connection. */
        val diarize: Boolean get() = false
    }

    /** Opens one connection: a token from our server, then the WebSocket to ElevenLabs. */
    fun interface ScribeConnector {
        fun open(onOpen: (Socket) -> Unit, onMessage: (String) -> Unit, onClosed: (String) -> Unit, onError: (String) -> Unit)
    }

    /** 16 kHz mono 16-bit microphone audio in 250 ms chunks. [start] throws SecurityException without the permission. */
    interface Mic {
        fun start(onChunk: (ShortArray) -> Unit)
        fun stop()
    }

    private class Pending(
        val endedAt: Long,
        val keep: Boolean,
        val anchor: Boolean = false, // the person's voice replayed at a new connection
        val audio: List<ShortArray> = emptyList(),
        val partialWords: JSONArray? = null, // draft speaker labels from the partial text
    ) {
        var cancelTimer: () -> Unit = {}
        var cancelLabel: () -> Unit = {}
        var text = ""
        var segment: Int? = null
        var done = false
    }

    private inner class Connection {
        var socket: Socket? = null
        var closed = false
        val queue = mutableListOf<String>()

        fun send(text: String) {
            if (closed) return
            socket?.send(text) ?: queue.add(text)
        }

        fun close() {
            closed = true
            socket?.close()
        }
    }

    private val detector = PhraseDetector(openPhrase = ::openPhrase, onLevel = onLevel, now = now)
    private var conn: Connection? = null
    private val pending = ArrayDeque<Pending>() // commits waiting for their final text, in order
    private var failures = 0
    private var active = false
    private val speakers = SpeakerTracker()
    private var anchor: List<ShortArray>? = null // the person's first phrase, in memory while listening
    private var labelsOn = false
    private val labelling = mutableMapOf<Int, Pending>() // segment_index -> a phrase waiting for its label
    private var partialWords: JSONArray? = null

    override fun start(locale: String, extras: List<String>) {
        if (active) return
        active = true
        failures = 0
        anchor = null
        // Connect first, so a key without Speech to Text access falls back straight away.
        connect(first = true)
    }

    override fun stop() {
        if (!active) return
        active = false
        detector.stop() // commits a phrase in progress
        mic.stop()
        onLevel(0f)
        // Give that last phrase a moment to come back, then close.
        val c = conn
        if (pending.isNotEmpty()) timers(FINAL_TIMEOUT_MS) { c?.close() } else c?.close()
        anchor = null // the person's voice is never kept past listening
        if (labelsOn) onVoiceNeeded(false)
    }

    override fun pause() {
        detector.paused = true
        onLevel(0f)
    }

    override fun resume() {
        detector.paused = false
    }

    override fun setLocale(locale: String, extras: List<String>) {
        // Scribe detects the language from the audio; nothing to change.
    }

    private fun connect(first: Boolean) {
        val c = Connection()
        conn = c
        speakers.newConnection()
        connector.open(
            onOpen = { socket ->
                if (c.closed) {
                    socket.close()
                } else {
                    c.socket = socket
                    labelsOn = socket.diarize
                    preamble(socket) // the person's voice first, before any queued phrase
                    c.queue.forEach(socket::send)
                    c.queue.clear()
                    failures = 0
                    if (first) {
                        startMic()
                        if (labelsOn && active) onVoiceNeeded(true)
                    }
                }
            },
            onMessage = { text -> if (conn === c || conn == null) handle(text) },
            onClosed = {
                c.closed = true
                if (conn === c) {
                    conn = null
                    // Commits still waiting will never come back on this connection; phrases waiting
                    // for a label go with the draft labels they had.
                    pending.forEach { it.cancelTimer() }
                    pending.clear()
                    labelling.values.toList().forEach { labelled(it, it.partialWords) }
                }
            },
            onError = {
                c.closed = true
                if (conn === c) conn = null
                if (first) {
                    if (active) {
                        active = false
                        onFatal(SpeechFailure.CLOUD_FAILED)
                    }
                } else {
                    failed(fatal = false)
                }
            },
        )
    }

    private fun startMic() {
        if (!active) return
        try {
            mic.start(detector::onChunk)
        } catch (e: SecurityException) {
            failStart(SpeechFailure.NO_PERMISSION)
            return
        } catch (e: Exception) {
            failStart(SpeechFailure.NO_SERVICE)
            return
        }
        onStarted()
    }

    private fun failStart(reason: SpeechFailure) {
        active = false
        conn?.close()
        conn = null
        onFatal(reason)
    }

    private fun openPhrase(): PhraseDetector.Phrase {
        // Reconnect after a quiet spell; this phrase's audio is queued until it opens.
        if (conn == null || conn?.closed == true) connect(first = false)
        return object : PhraseDetector.Phrase {
            var seconds = 0.0
            val audio = mutableListOf<ShortArray>() // in memory only: the person's voice, if it is theirs

            override fun append(chunk: ShortArray) {
                seconds += PhraseDetector.CHUNK_MS / 1000.0
                if (labelsOn && audio.size < SpeakerTracker.ANCHOR_CHUNKS) audio += chunk
                sendAudio(chunk)
            }

            override fun commit(endedAt: Long) = commit(endedAt, keep = true, seconds = seconds, audio = audio.toList())

            // A cough, or Birbal's own voice: commit it anyway (so it isn't glued onto the next
            // phrase) and drop whatever text comes back.
            override fun cancel() = commit(now(), keep = false, seconds = seconds)
        }
    }

    private fun sendAudio(chunk: ShortArray) {
        conn?.send(audioMessage(chunk))
    }

    private fun audioMessage(chunk: ShortArray) = JSONObject()
        .put("message_type", "input_audio_chunk")
        .put("audio_base_64", pcm16Base64(chunk))
        .put("commit", false)
        .put("sample_rate", PhraseDetector.SAMPLE_RATE)
        .toString()

    private fun commitMessage() = JSONObject()
        .put("message_type", "input_audio_chunk")
        .put("audio_base_64", "")
        .put("commit", true)
        .put("sample_rate", PhraseDetector.SAMPLE_RATE)
        .toString()

    /** A new connection with labels on: the person's voice first, so its label is known. */
    private fun preamble(socket: Socket) {
        val voice = anchor
        if (!socket.diarize || voice.isNullOrEmpty()) return
        val entry = pendingEntry(Pending(now(), keep = false, anchor = true))
        pending.addFirst(entry) // sent before anything queued, so it comes back first
        voice.forEach { socket.send(audioMessage(it)) }
        socket.send(commitMessage())
    }

    private fun pendingEntry(entry: Pending): Pending {
        entry.cancelTimer = timers(FINAL_TIMEOUT_MS) {
            // No final text: drop this phrase rather than hold up the next ones.
            if (pending.remove(entry) && !entry.anchor) failed(fatal = false)
        }
        return entry
    }

    private fun commit(endedAt: Long, keep: Boolean, seconds: Double, audio: List<ShortArray> = emptyList()) {
        val c = conn ?: return
        if (seconds < MIN_COMMIT_SECONDS) return // Scribe closes the session on a shorter commit
        val entry = pendingEntry(Pending(endedAt, keep, audio = audio, partialWords = partialWords))
        partialWords = null
        pending.addLast(entry)
        c.send(commitMessage())
    }

    private fun handle(text: String) {
        val msg = runCatching { JSONObject(text) }.getOrNull() ?: return
        val type = msg.optString("message_type")
        when {
            type == "partial_transcript" -> {
                msg.optJSONArray("words")?.let { partialWords = it }
                val words = msg.optString("text").trim()
                if (words.isNotEmpty() && !isNoise(words)) onInterim(words)
            }
            type == "committed_transcript" ->
                finished(msg.optString("text").trim(), if (msg.has("segment_index")) msg.optInt("segment_index") else null)
            type == "diarized_transcript" ->
                labelling[msg.optInt("segment_index", -1)]?.let { labelled(it, msg.optJSONArray("words")) }
            type == "speakers_merged" -> speakers.merge(msg.optString("from_speaker_id"), msg.optString("to_speaker_id"))
            type == "committed_transcript_with_timestamps" || type == "session_started" -> {}
            msg.has("error") || type in FATAL || ERROR_TYPE.containsMatchIn(type) -> failed(fatal = type in FATAL)
        }
    }

    private fun finished(text: String, segment: Int?) {
        val entry = pending.removeFirstOrNull() ?: return
        entry.cancelTimer()
        failures = 0
        entry.text = text
        val wanted = entry.anchor || (entry.keep && text.isNotEmpty() && !isNoise(text))
        if (!wanted) return
        if (!labelsOn) {
            onFinal(text, entry.endedAt, null)
            return
        }
        if (segment == null) {
            labelled(entry, entry.partialWords)
            return
        }
        // Wait briefly for Scribe's speaker label; else use the draft labels from the partial text.
        entry.segment = segment
        labelling[segment] = entry
        entry.cancelLabel = timers(SpeakerTracker.LABEL_WAIT_MS) { labelled(entry, entry.partialWords) }
    }

    /** A phrase's speaker is known (or as known as it will be): send it on. */
    private fun labelled(entry: Pending, words: JSONArray?) {
        if (entry.done) return
        entry.done = true
        entry.cancelLabel()
        entry.segment?.let { labelling.remove(it) }
        if (entry.anchor) {
            speakers.anchored(words)
            return
        }
        val claim = anchor == null && active
        val speaker = speakers.roleOf(words, claim)
        if (claim && speaker == "user" && entry.audio.isNotEmpty()) {
            anchor = entry.audio // the person's voice, for the next connection
            onVoiceNeeded(false)
        }
        onFinal(entry.text, entry.endedAt, speaker)
    }

    private fun failed(fatal: Boolean) {
        failures++
        // Out of credits or no access: switch now. Otherwise one failure can be a blip.
        if (active && (fatal || failures >= 2)) {
            stop()
            onFatal(SpeechFailure.CLOUD_FAILED)
        }
    }

    companion object {
        const val FINAL_TIMEOUT_MS = 5000L
        private const val MIN_COMMIT_SECONDS = 0.3

        // What Scribe sometimes writes for breath or a cough: not a phrase.
        private val NOISE = Regex("^(h+m+|u+m+|a+h+|हम्म*|उम्म*|अं|হুম|\\(.*\\)|\\[.*\\])$", RegexOption.IGNORE_CASE)

        // Errors that won't fix themselves by reconnecting.
        private val FATAL = setOf("auth_error", "quota_exceeded", "unaccepted_terms", "resource_exhausted")
        private val ERROR_TYPE = Regex("error|exceeded|limited|throttled")

        fun isNoise(text: String) = NOISE.matches(text)

        /** 16-bit little-endian PCM, base64: what Scribe's pcm_16000 format expects. */
        fun pcm16Base64(chunk: ShortArray): String {
            val bytes = ByteBuffer.allocate(chunk.size * 2).order(ByteOrder.LITTLE_ENDIAN)
            chunk.forEach { bytes.putShort(it) }
            return Base64.getEncoder().encodeToString(bytes.array())
        }
    }
}
