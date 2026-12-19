package app.birbal.speech

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SpeakerTrackerTest {
    private fun said(vararg ids: String?) = JSONArray().apply {
        ids.forEachIndexed { i, id -> put(JSONObject().put("text", "w$i").put("type", "word").put("speaker_id", id ?: JSONObject.NULL)) }
    }

    @Test fun theSpeakerOfAPhraseIsTheOneWhoSaidMostOfItsWords() {
        assertEquals("speaker_1", SpeakerTracker.mainSpeaker(said("speaker_1", "speaker_0", "speaker_1")))
        val spacing = said("speaker_2").put(JSONObject().put("text", " ").put("type", "spacing").put("speaker_id", "speaker_0"))
        assertEquals("speaker_2", SpeakerTracker.mainSpeaker(spacing))
        assertNull(SpeakerTracker.mainSpeaker(said(null, null)))
        assertNull(SpeakerTracker.mainSpeaker(null))
    }

    @Test fun theFirstLabelledPhraseAfterStartIsThePersonWhoPressedIt() {
        val s = SpeakerTracker()
        assertEquals("user", s.roleOf(said("speaker_0"), claim = true))
        assertEquals("other", s.roleOf(said("speaker_1"), claim = true))
        assertEquals("user", s.roleOf(said("speaker_0"), claim = true))
    }

    @Test fun aPhraseWithoutALabelIsUnknownAndClaimsNothing() {
        val s = SpeakerTracker()
        assertNull(s.roleOf(said(null), claim = true))
        assertEquals("user", s.roleOf(said("speaker_3"), claim = true))
    }

    @Test fun onANewConnectionTheReplayedVoiceSaysWhichLabelIsThePerson() {
        val s = SpeakerTracker()
        s.roleOf(said("speaker_0"), claim = true)
        s.newConnection()
        assertNull(s.roleOf(said("speaker_0"), claim = false))
        s.anchored(said("speaker_1"))
        assertEquals("user", s.roleOf(said("speaker_1"), claim = false))
        assertEquals("other", s.roleOf(said("speaker_0"), claim = false))
    }

    @Test fun mergedLabelsFollowThePerson() {
        val s = SpeakerTracker()
        s.roleOf(said("speaker_2"), claim = true)
        s.merge("speaker_2", "speaker_0")
        assertEquals("user", s.roleOf(said("speaker_0"), claim = true))
        s.merge("speaker_1", "speaker_0")
        assertEquals("user", s.roleOf(said("speaker_1"), claim = true))
    }
}
