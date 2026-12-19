// Who said a phrase, from ElevenLabs Scribe's speaker labels (diarize=true, set by the
// server's ELEVENLABS_STT_DIARIZE). Scribe numbers the voices it hears ("speaker_0",
// "speaker_1"...) within one connection; this turns them into "user" (the person who
// pressed Start: the borrower in a loan) and "other" (the other side).
//
// The person's voice is the first labelled phrase after Start (the screen asks them to
// speak first). Labels start again on every connection, so at a reconnect the app plays
// that first phrase's audio to Scribe again (held in memory only, at most ANCHOR_CHUNKS)
// and whichever label it gets is the person's on the new connection.

export const ANCHOR_CHUNKS = 16; // 4 s of the person's voice, in 250 ms chunks
export const LABEL_WAIT_MS = 800; // how long a phrase waits for its speaker label

/** The speaker who said most of a phrase's words, or null. */
export function mainSpeaker(words) {
  const count = new Map();
  for (const w of words || []) {
    if (w?.type && w.type !== "word") continue;
    if (!w?.speaker_id) continue;
    count.set(w.speaker_id, (count.get(w.speaker_id) || 0) + 1);
  }
  let best = null;
  for (const [id, n] of count) if (best === null || n > count.get(best)) best = id;
  return best;
}

export class SpeakerTracker {
  constructor() {
    this.user = null; // the person's label on this connection
    this.merged = new Map(); // label -> the label it was merged into
  }

  canon(id) {
    let seen = 0;
    while (id && this.merged.has(id) && seen++ < 64) id = this.merged.get(id);
    return id;
  }

  /** Scribe decided two labels are one voice (speakers_merged). */
  merge(from, to) {
    if (!from || !to || from === to) return;
    this.merged.set(from, to);
    if (this.user === from) this.user = to;
  }

  /** A new connection: labels start again. */
  newConnection() {
    this.user = null;
    this.merged.clear();
  }

  /** The person's replayed voice came back labelled. */
  anchored(words) {
    const id = this.canon(mainSpeaker(words));
    if (id) this.user = id;
  }

  /** "user", "other" or null for a phrase's words. With `claim`, the first labelled
   *  phrase becomes the person's voice. */
  roleOf(words, { claim }) {
    const id = this.canon(mainSpeaker(words));
    if (!id) return null;
    if (!this.user) {
      if (!claim) return null;
      this.user = id;
      return "user";
    }
    return id === this.user ? "user" : "other";
  }
}
