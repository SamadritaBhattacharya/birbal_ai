package app.birbal.speech

import org.json.JSONArray

/**
 * Who said a phrase, from ElevenLabs Scribe's speaker labels (diarize=true, set by the server's
 * ELEVENLABS_STT_DIARIZE): a port of the web's frontend/src/lib/speakers.js. Scribe numbers the voices
 * it hears ("speaker_0", "speaker_1"...) within one connection; this turns them into "user" (the person
 * who pressed Start: the borrower in a loan) and "other" (the other side).
 *
 * The person's voice is the first labelled phrase after Start (the screen asks them to speak first).
 * Labels start again on every connection, so at a reconnect [ScribeListener] plays that first phrase's
 * audio to Scribe again (held in memory only, at most [ANCHOR_CHUNKS]), and whichever label it gets is
 * the person's on the new connection.
 */
class SpeakerTracker {
    var user: String? = null // the person's label on this connection
        private set
    private val merged = mutableMapOf<String, String>()

    private fun canon(id: String?): String? {
        var out = id
        var seen = 0
        while (out != null && merged.containsKey(out) && seen++ < 64) out = merged[out]
        return out
    }

    /** Scribe decided two labels are one voice (speakers_merged). */
    fun merge(from: String?, to: String?) {
        if (from.isNullOrEmpty() || to.isNullOrEmpty() || from == to) return
        merged[from] = to
        if (user == from) user = to
    }

    /** A new connection: labels start again. */
    fun newConnection() {
        user = null
        merged.clear()
    }

    /** The person's replayed voice came back labelled. */
    fun anchored(words: JSONArray?) {
        canon(mainSpeaker(words))?.let { user = it }
    }

    /** "user", "other" or null for a phrase's words. With [claim], the first labelled phrase becomes the person's voice. */
    fun roleOf(words: JSONArray?, claim: Boolean): String? {
        val id = canon(mainSpeaker(words)) ?: return null
        val known = user
        if (known == null) {
            if (!claim) return null
            user = id
            return "user"
        }
        return if (id == known) "user" else "other"
    }

    companion object {
        const val ANCHOR_CHUNKS = 16 // 4 s of the person's voice, in 250 ms chunks
        const val LABEL_WAIT_MS = 800L // how long a phrase waits for its speaker label

        /** The speaker who said most of a phrase's words, or null. */
        fun mainSpeaker(words: JSONArray?): String? {
            if (words == null) return null
            val count = linkedMapOf<String, Int>()
            for (i in 0 until words.length()) {
                val w = words.optJSONObject(i) ?: continue
                val type = w.optString("type")
                if (type.isNotEmpty() && type != "word") continue
                if (w.isNull("speaker_id")) continue
                val id = w.optString("speaker_id")
                if (id.isEmpty()) continue
                count[id] = (count[id] ?: 0) + 1
            }
            return count.maxByOrNull { it.value }?.key
        }
    }
}
