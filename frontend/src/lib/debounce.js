// Holds a finished phrase briefly before it goes to Birbal, like a search box waits for
// typing to stop. A natural pause mid-sentence ("das hazaar... rupaye le raha hoon")
// ends a phrase in the speech engine; if words start again within HOLD_MS, the parts
// go as one phrase. It listens for words (interim text), not sound, so a fan or
// traffic never keeps it waiting. Typed text and demo lines are not held. With speaker
// labels on, parts from different speakers are never joined: the held one goes first.

export const HOLD_MS = 400; // quiet after a phrase's text before it is sent
export const MAX_PARTS = 3; // parts joined at most
export const MAX_HOLD_MS = 8000; // a held phrase never waits longer than this
export const SPEAKING_WAIT_MS = 3000; // words started again but no final text came

export class PhraseDebouncer {
  /** send(text, endedAt, speaker): the joined phrase, with when its last part ended and
   *  who said it ("user", "other" or null).
   *  onHeld(text): the text being held, for the screen ("" once sent or dropped). */
  constructor({ send, onHeld, holdMs = HOLD_MS, maxParts = MAX_PARTS, maxHoldMs = MAX_HOLD_MS,
    speakingWaitMs = SPEAKING_WAIT_MS, timers = globalThis, now = () => performance.now() }) {
    Object.assign(this, { send, onHeld, holdMs, maxParts, maxHoldMs, speakingWaitMs, timers, now });
    this.parts = [];
    this.endedAt = 0;
    this.firstAt = 0;
    this.speaker = null;
    this.timer = null;
  }

  get text() {
    return this.parts.join(" ");
  }

  /** A phrase's final text arrived. */
  final(text, endedAt, speaker = null) {
    const clean = (text || "").trim();
    if (!clean) return;
    if (this.parts.length && speaker && this.speaker && speaker !== this.speaker) this.flush();
    if (!this.parts.length) {
      this.firstAt = this.now();
      this.speaker = null;
    }
    this.speaker = this.speaker || speaker || null;
    this.parts.push(clean);
    this.endedAt = endedAt;
    if (this.parts.length >= this.maxParts || this.left() <= 0) {
      this.flush();
      return;
    }
    this.onHeld?.(this.text);
    this.arm(this.holdMs);
  }

  /** Words are arriving again (interim text): wait for them instead of sending. */
  speaking() {
    if (this.parts.length) this.arm(this.speakingWaitMs);
  }

  /** Send what is held now (listening stopped, or a limit reached). */
  flush() {
    this.clear();
    if (!this.parts.length) return;
    const text = this.text;
    const endedAt = this.endedAt;
    const speaker = this.speaker;
    this.parts = [];
    this.speaker = null;
    this.onHeld?.("");
    this.send(text, endedAt, speaker);
  }

  /** Drop what is held (a new deal started). */
  cancel() {
    this.clear();
    if (!this.parts.length) return;
    this.parts = [];
    this.onHeld?.("");
  }

  left() {
    return this.maxHoldMs - (this.now() - this.firstAt);
  }

  arm(ms) {
    this.clear();
    this.timer = this.timers.setTimeout(() => {
      this.timer = null;
      this.flush();
    }, Math.max(0, Math.min(ms, this.left())));
  }

  clear() {
    if (this.timer !== null) this.timers.clearTimeout(this.timer);
    this.timer = null;
  }
}
