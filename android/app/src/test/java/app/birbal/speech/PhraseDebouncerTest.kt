package app.birbal.speech

import org.junit.Assert.assertEquals
import org.junit.Test

/** Mirrors frontend/test/debounce.test.js, so both apps hold phrases the same way. */
class PhraseDebouncerTest {
    private class Clock : PhraseDebouncer.Timers {
        var now = 0L
        private val pending = mutableListOf<Pair<Long, () -> Unit>>()
        override fun after(ms: Long, block: () -> Unit): () -> Unit {
            val entry = (now + ms) to block
            pending += entry
            return { pending.remove(entry) }
        }
        fun advance(ms: Long) {
            val until = now + ms
            while (true) {
                val next = pending.filter { it.first <= until }.minByOrNull { it.first } ?: break
                pending.remove(next)
                now = next.first
                next.second()
            }
            now = until
        }
    }

    private val clock = Clock()
    private val sent = mutableListOf<Pair<String, Long>>()
    private val held = mutableListOf<String>()
    private val spoken = mutableListOf<Pair<String, String?>>()
    private val d = PhraseDebouncer(send = { t, e, who -> sent += t to e; spoken += t to who }, onHeld = { held += it },
        timers = clock, now = { clock.now })

    @Test fun phrasesFromDifferentSpeakersAreNeverJoined() {
        d.final("15% lagega", 1, "other")
        d.final("13% mein do", 2, "user")
        assertEquals(listOf("15% lagega" to "other"), spoken)
        clock.advance(PhraseDebouncer.HOLD_MS)
        assertEquals(listOf("15% lagega" to "other", "13% mein do" to "user"), spoken)
    }

    @Test fun aPartWithNoSpeakerJoinsALabelledOneAndKeepsItsLabel() {
        d.final("das hazaar", 1, "other")
        d.final("rupaye", 2, null)
        clock.advance(PhraseDebouncer.HOLD_MS)
        assertEquals(listOf("das hazaar rupaye" to "other"), spoken)
    }

    @Test fun aPhraseIsSentOnceTheHoldPassesWithNoNewWords() {
        d.final("bees hazaar", 5)
        clock.advance(399) // a phrase waits only 400 ms after its text
        assertEquals(emptyList<Pair<String, Long>>(), sent)
        clock.advance(1)
        assertEquals(listOf("bees hazaar" to 5L), sent)
        assertEquals(listOf("bees hazaar", ""), held)
    }

    @Test fun wordsStartingAgainJoinTheTwoPartsIntoOnePhrase() {
        d.final("das hazaar", 1)
        clock.advance(300)
        d.speaking()
        clock.advance(1000)
        d.final("rupaye le raha hoon", 2)
        clock.advance(400)
        assertEquals(listOf("das hazaar rupaye le raha hoon" to 2L), sent)
    }

    @Test fun wordsThatNeverTurnIntoTextDontHoldThePhraseForLong() {
        d.final("teen rupaye", 1)
        d.speaking()
        clock.advance(2999)
        assertEquals(0, sent.size)
        clock.advance(1)
        assertEquals(listOf("teen rupaye" to 1L), sent)
    }

    @Test fun speakingWithNothingHeldDoesNothing() {
        d.speaking()
        clock.advance(10_000)
        assertEquals(0, sent.size)
    }

    @Test fun threePartsAreSentAtOnce() {
        d.final("a", 1); d.final("b", 2); d.final("c", 3)
        assertEquals(listOf("a b c" to 3L), sent)
    }

    @Test fun aPhraseNeverWaitsPastTheLimit() {
        d.final("one", 1)
        repeat(5) { clock.advance(1500); d.speaking() }
        clock.advance(2000)
        assertEquals(listOf("one" to 1L), sent)
        assertEquals(8000L, clock.now.coerceAtMost(8000L))
    }

    @Test fun flushSendsAtOnceCancelDropsEmptyIsIgnored() {
        d.final("  ", 1)
        assertEquals(0, held.size)
        d.final("x", 1)
        d.flush()
        assertEquals(listOf("x" to 1L), sent)
        d.final("y", 2)
        d.cancel()
        clock.advance(10_000)
        assertEquals(1, sent.size)
    }
}
