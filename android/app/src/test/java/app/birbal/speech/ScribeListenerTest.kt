package app.birbal.speech

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ScribeListenerTest {
    private val loud = ShortArray(PhraseDetector.CHUNK_SAMPLES) { if (it % 2 == 0) 6000 else -6000 }
    private val quiet = ShortArray(PhraseDetector.CHUNK_SAMPLES)

    private var clock = 0L
    private val timers = mutableListOf<Pair<Long, () -> Unit>>()
    private val interims = mutableListOf<String>()
    private val finals = mutableListOf<Pair<String, Long>>()
    private val speakers = mutableListOf<String?>()
    private val voiceNeeded = mutableListOf<Boolean>()
    private var diarize = false
    private val fatals = mutableListOf<SpeechFailure>()
    private var started = 0

    /** One fake connection the test controls. */
    private inner class FakeConn(
        val onOpen: (ScribeListener.Socket) -> Unit,
        val onMessage: (String) -> Unit,
        val onClosed: (String) -> Unit,
        val onError: (String) -> Unit,
    ) : ScribeListener.Socket {
        override val diarize = this@ScribeListenerTest.diarize
        val sent = mutableListOf<JSONObject>()
        var closed = false
        override fun send(text: String) { sent += JSONObject(text) }
        override fun close() { closed = true }
        fun open() = onOpen(this)
        fun say(type: String, text: String = "") = onMessage(JSONObject().put("message_type", type).put("text", text).toString())
        fun committed(text: String, segment: Int) =
            onMessage(JSONObject().put("message_type", "committed_transcript").put("text", text).put("segment_index", segment).toString())
        fun labels(segment: Int, id: String) = onMessage(JSONObject().put("message_type", "diarized_transcript")
            .put("segment_index", segment).put("words", words(id)).toString())
        fun partial(text: String, id: String) = onMessage(JSONObject().put("message_type", "partial_transcript")
            .put("text", text).put("words", words(id)).toString())
        fun merged(from: String, to: String) = onMessage(JSONObject().put("message_type", "speakers_merged")
            .put("from_speaker_id", from).put("to_speaker_id", to).toString())
        val commits get() = sent.count { it.getBoolean("commit") }
    }

    private val conns = mutableListOf<FakeConn>()
    private var onChunk: ((ShortArray) -> Unit)? = null
    private var micError: Exception? = null

    private val scribe = ScribeListener(
        connector = { onOpen, onMessage, onClosed, onError -> conns += FakeConn(onOpen, onMessage, onClosed, onError) },
        mic = object : ScribeListener.Mic {
            override fun start(onChunk: (ShortArray) -> Unit) {
                micError?.let { throw it }
                this@ScribeListenerTest.onChunk = onChunk
            }
            override fun stop() { onChunk = null }
        },
        onInterim = { interims += it },
        onFinal = { text, at, who -> finals += text to at; speakers += who },
        onLevel = {},
        onStarted = { started++ },
        onFatal = { fatals += it },
        timers = { ms, block -> val t = (clock + ms) to block; timers += t; { timers.remove(t) } },
        now = { clock },
        onVoiceNeeded = { voiceNeeded += it },
    )

    private fun words(id: String) = org.json.JSONArray()
        .put(JSONObject().put("text", "a").put("type", "word").put("speaker_id", id))
        .put(JSONObject().put("text", "b").put("type", "word").put("speaker_id", id))

    /** One phrase: a second of speech, then the pause that commits it. */
    private fun phrase() {
        feed(loud, 4)
        feed(quiet, 3)
    }

    // --- speaker labels (the server's ELEVENLABS_STT_DIARIZE) ---

    @Test fun theFirstPhraseIsThePersonsVoiceADifferentVoiceIsTheOtherSide() {
        diarize = true
        val conn = listening()
        assertEquals(listOf(true), voiceNeeded) // "you speak first"
        phrase()
        conn.committed("mujhe bees hazaar chahiye", 0)
        conn.labels(0, "speaker_0")
        phrase()
        conn.committed("teen rupaye sainkda", 1)
        conn.labels(1, "speaker_1")
        assertEquals(listOf("mujhe bees hazaar chahiye", "teen rupaye sainkda"), finals.map { it.first })
        assertEquals(listOf("user", "other"), speakers)
        assertEquals(listOf(true, false), voiceNeeded)
    }

    @Test fun withoutALabelInTimeTheDraftLabelsFromThePartialTextAreUsed() {
        diarize = true
        val conn = listening()
        phrase()
        conn.committed("pehli baat", 0)
        conn.labels(0, "speaker_0")
        feed(loud, 4)
        conn.partial("do rupaye", "speaker_1")
        feed(quiet, 3)
        conn.committed("do rupaye", 1)
        assertEquals(1, finals.size)
        runTimers() // the label wait passes
        assertEquals(listOf("user", "other"), speakers)
    }

    @Test fun afterAReconnectThePersonsVoiceIsReplayedFirstAndKeepsThemTheUser() {
        diarize = true
        val conn = listening()
        phrase()
        conn.committed("mujhe chahiye", 0)
        conn.labels(0, "speaker_0")
        conn.onClosed("closed 1000") // ElevenLabs closes after a quiet spell
        phrase() // reconnects; this phrase's audio waits for the new connection
        val next = conns.last()
        next.open()
        // The replay (its chunks, then a commit) goes before the new phrase's audio.
        val firstCommit = next.sent.indexOfFirst { it.getBoolean("commit") }
        assertTrue(firstCommit > 0)
        assertTrue(next.sent.take(firstCommit).all { it.getString("audio_base_64").isNotEmpty() })
        assertEquals(2, next.commits)
        next.committed("mujhe chahiye", 0)
        next.labels(0, "speaker_1")
        next.committed("theek hai", 1)
        next.labels(1, "speaker_1")
        // The replay itself isn't a phrase.
        assertEquals(listOf("mujhe chahiye", "theek hai"), finals.map { it.first })
        assertEquals(listOf("user", "user"), speakers)
    }

    @Test fun mergedLabelsFollowThePerson() {
        diarize = true
        val conn = listening()
        phrase()
        conn.committed("ek", 0)
        conn.labels(0, "speaker_2")
        conn.merged("speaker_2", "speaker_0")
        phrase()
        conn.committed("do", 1)
        conn.labels(1, "speaker_0")
        assertEquals(listOf("user", "user"), speakers)
    }

    @Test fun withLabelsOffPhrasesGoAtOnceWithNoSpeaker() {
        val conn = listening()
        phrase()
        conn.committed("bees hazaar", 0)
        assertEquals(listOf<String?>(null), speakers)
        assertEquals(emptyList<Boolean>(), voiceNeeded)
    }

    @Test fun stoppingDropsThePersonsVoice() {
        diarize = true
        val conn = listening()
        phrase()
        conn.committed("mujhe chahiye", 0)
        conn.labels(0, "speaker_0")
        scribe.stop()
        assertEquals(listOf(true, false, false), voiceNeeded)
        // Listening again asks for the voice again: nothing was kept.
        scribe.start("hi-IN")
        conns.last().open()
        assertEquals(listOf(true, false, false, true), voiceNeeded)
    }

    private fun feed(chunk: ShortArray, times: Int) = repeat(times) {
        clock += PhraseDetector.CHUNK_MS
        onChunk!!(chunk)
    }

    private fun runTimers() {
        val due = timers.toList()
        timers.clear()
        due.forEach { it.second() }
    }

    private fun listening(): FakeConn {
        scribe.start("hi-IN")
        conns.last().open()
        return conns.last()
    }

    @Test fun theMicStartsOnlyOnceScribeIsConnected() {
        scribe.start("hi-IN")
        assertEquals(0, started)
        conns[0].open()
        assertEquals(1, started)
    }

    @Test fun aPhraseIsStreamedThenCommittedAndItsTextGoesOnWithWhenTheSpeechEnded() {
        val conn = listening()
        feed(loud, 4)
        conn.say("partial_transcript", " bees hazaar ")
        feed(quiet, 3)
        assertEquals(listOf("bees hazaar"), interims)
        assertEquals(1, conn.commits)
        conn.say("committed_transcript", "Bees hazaar, teen rupaye sainkda.")
        assertEquals(listOf("Bees hazaar, teen rupaye sainkda." to 1000L), finals)
    }

    @Test fun audioIsSentAsLittleEndianPcmAt16kHz() {
        val conn = listening()
        feed(loud, 1)
        val chunk = conn.sent.first()
        assertEquals("input_audio_chunk", chunk.getString("message_type"))
        assertEquals(16000, chunk.getInt("sample_rate"))
        assertEquals(ScribeListener.pcm16Base64(loud), chunk.getString("audio_base_64"))
        assertEquals("cBc=", ScribeListener.pcm16Base64(shortArrayOf(6000))) // 0x1770, low byte first
    }

    @Test fun breathAndCoughsAreNotPhrases() {
        val conn = listening()
        feed(loud, 2); feed(quiet, 3)
        conn.say("partial_transcript", "hmm")
        conn.say("committed_transcript", "(cough)")
        assertTrue(interims.isEmpty())
        assertTrue(finals.isEmpty())
    }

    @Test fun whatTheMicHeardWhileBirbalSpokeIsDropped() {
        val conn = listening()
        feed(loud, 2)
        scribe.pause()
        feed(loud, 1) // the half-heard phrase is committed so it isn't glued onto the next
        conn.say("committed_transcript", "Birbal's own whisper")
        assertTrue(finals.isEmpty())
    }

    @Test fun aKeyWithoutSpeechToTextFallsBackAtOnce() {
        scribe.start("hi-IN")
        conns[0].onError("token 502")
        assertEquals(listOf(SpeechFailure.CLOUD_FAILED), fatals)
        assertEquals(0, started)
    }

    @Test fun outOfCreditsFallsBackAtOnce() {
        val conn = listening()
        conn.say("quota_exceeded")
        assertEquals(listOf(SpeechFailure.CLOUD_FAILED), fatals)
        assertEquals(null, onChunk) // the mic is off
    }

    @Test fun oneMissingFinalIsABlipTwoFallBack() {
        val conn = listening()
        feed(loud, 2); feed(quiet, 3)
        runTimers() // no final text in 5 s
        assertTrue(fatals.isEmpty())
        feed(loud, 2); feed(quiet, 3)
        runTimers()
        assertEquals(listOf(SpeechFailure.CLOUD_FAILED), fatals)
        assertEquals(2, conn.commits)
    }

    @Test fun afterAQuietSpellTheNextPhraseReconnectsAndItsAudioWaits() {
        val first = listening()
        first.onClosed("closed 1000") // ElevenLabs closes after ~20 s of quiet
        feed(loud, 2)
        assertEquals(2, conns.size)
        val second = conns[1]
        assertTrue(second.sent.isEmpty())
        second.open()
        assertEquals(2, second.sent.size) // the queued speech
        assertEquals(1, started) // the mic didn't restart
    }

    @Test fun stoppingCommitsTheLastPhraseAndWaitsForItsText() {
        val conn = listening()
        feed(loud, 3)
        scribe.stop()
        assertEquals(1, conn.commits)
        assertFalse(conn.closed)
        conn.say("committed_transcript", "kitna baaki hai")
        assertEquals("kitna baaki hai", finals.single().first)
        runTimers()
        assertTrue(conn.closed)
    }

    @Test fun noMicPermissionIsReported() {
        micError = SecurityException("no")
        listening()
        assertEquals(listOf(SpeechFailure.NO_PERMISSION), fatals)
        assertTrue(conns[0].closed)
    }
}
