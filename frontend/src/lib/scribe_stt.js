// Speech-to-text with ElevenLabs Scribe Live (used when the server has an ElevenLabs
// key with Speech to Text access). Docs:
// https://elevenlabs.io/docs/api-reference/speech-to-text/v-1-speech-to-text-realtime
//
// One WebSocket straight to ElevenLabs, opened with a single-use token from our
// backend (/api/scribe-token; the key stays on the server). The shared
// PhraseRecorder (mic.js) finds phrases: audio is streamed only while someone is
// talking, partial text comes back as they speak, and on a pause we "commit" and
// get the final text in about 100 ms. Scribe detects the language itself.
//
// ElevenLabs closes a connection after a quiet spell; the next phrase reconnects
// (its audio is queued meanwhile). Audio is sent only to be turned into text;
// Birbal never saves it. If Scribe fails twice in a row, App moves to the next engine.
//
// Speaker labels (the server's ELEVENLABS_STT_DIARIZE): Scribe tells the voices apart and
// each phrase goes out as said by "user" (who pressed Start) or "other" (lib/speakers.js).
// A phrase waits up to LABEL_WAIT_MS for its label after its text. The person's first
// phrase (at most 4 s of audio) is kept in memory while listening and played to Scribe
// again at each reconnect, so its labels stay matched; it is dropped when listening stops.

import { trace } from "./debug.js";
import { CHUNK_SECONDS, PhraseRecorder, SAMPLE_RATE, pcm16Base64 } from "./mic.js";
import { ANCHOR_CHUNKS, LABEL_WAIT_MS, SpeakerTracker } from "./speakers.js";

const CONNECT_TIMEOUT_MS = 6000;
const FINAL_TIMEOUT_MS = 5000;
const MIN_COMMIT_SECONDS = 0.3; // Scribe closes the session on a shorter commit
// What Scribe sometimes writes for breath or a cough: not a phrase.
const NOISE = /^(h+m+|u+m+|a+h+|हम्म*|उम्म*|अं|হুম|\(.*\)|\[.*\])$/i;
// Errors that won't fix themselves by reconnecting.
const FATAL = new Set(["auth_error", "quota_exceeded", "unaccepted_terms", "resource_exhausted"]);

class ScribeConnection {
  constructor({ onOpen, onPartial, onCommitted, onFail, onClose, onLabels, onMerged, preamble }) {
    Object.assign(this, { onOpen, onPartial, onCommitted, onFail, onClose, onLabels, onMerged, preamble });
    this.ready = false;
    this.closed = false;
    this.queue = [];
  }

  async open() {
    const res = await fetch("/api/scribe-token", { method: "POST" });
    if (!res.ok) throw new Error(`token ${res.status}`);
    const { token, ws_url: wsUrl, model, diarize } = await res.json();
    this.diarize = diarize === true;
    const params = new URLSearchParams({
      model_id: model, token, audio_format: `pcm_${SAMPLE_RATE}`, commit_strategy: "manual",
      ...(this.diarize ? { diarize: "true" } : {}),
    });
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(`${wsUrl}?${params}`);
      this.ws = ws;
      const timer = setTimeout(() => reject(new Error("connect timeout")), CONNECT_TIMEOUT_MS);
      ws.onmessage = (event) => {
        let msg;
        try { msg = JSON.parse(event.data); } catch { return; }
        if (msg.message_type === "session_started") {
          clearTimeout(timer);
          this.ready = true;
          // The person's voice goes first on a new connection, before any queued phrase.
          (this.preamble?.(this) || []).forEach((m) => ws.send(m));
          this.queue.splice(0).forEach((m) => ws.send(m));
          resolve();
          return;
        }
        this.handle(msg);
      };
      ws.onerror = () => { clearTimeout(timer); reject(new Error("socket error")); };
      ws.onclose = (event) => {
        clearTimeout(timer);
        this.closed = true;
        if (!this.ready) reject(new Error(`closed ${event.code} ${event.reason}`));
        this.onClose(event.reason);
      };
    });
  }

  handle(msg) {
    const type = msg.message_type;
    if (type === "partial_transcript") this.onPartial((msg.text || "").trim(), msg.words);
    else if (type === "committed_transcript") this.onCommitted((msg.text || "").trim(), msg.segment_index);
    else if (type === "diarized_transcript") this.onLabels?.(msg.segment_index, msg.words);
    else if (type === "speakers_merged") this.onMerged?.(msg.from_speaker_id, msg.to_speaker_id);
    else if (type === "committed_transcript_with_timestamps") { /* not requested */ }
    else if (msg.error || FATAL.has(type) || /error|exceeded|limited|throttled/.test(type || "")) {
      this.onFail(type || "error", FATAL.has(type));
    }
  }

  send(obj) {
    if (this.closed) return;
    const data = JSON.stringify(obj);
    if (this.ready && this.ws.readyState === WebSocket.OPEN) this.ws.send(data);
    else this.queue.push(data);
  }

  close() {
    this.closed = true;
    try { this.ws?.close(); } catch { /* already closed */ }
  }
}

/** One phrase: chunks stream as the person talks; commit on the pause. */
class ScribePhrase {
  constructor(stt) {
    this.stt = stt;
    this.seconds = 0;
    this.audio = []; // the first few seconds, in memory only: the person's voice, if it is theirs
  }

  append(chunk) {
    this.seconds += CHUNK_SECONDS;
    if (this.stt.diarize && this.audio.length < ANCHOR_CHUNKS) this.audio.push(chunk);
    this.stt.sendAudio(chunk, false);
  }

  commit(endedAt) {
    this.stt.commit({ endedAt, keep: true, seconds: this.seconds, audio: this.audio });
  }

  cancel() {
    // A cough, or Birbal's own voice: commit it anyway (so it isn't glued onto the
    // next phrase) and drop whatever text comes back.
    this.stt.commit({ endedAt: performance.now(), keep: false, seconds: this.seconds });
  }
}

export class ScribeSTT {
  constructor({ onInterim, onFinal, onState, onError, onLevel, onWorking, onVoiceNeeded, onStream }) {
    Object.assign(this, { onInterim, onFinal, onState, onError, onWorking, onVoiceNeeded, onStream });
    this.conn = null;
    this.pending = []; // commits waiting for their final text, in order
    this.labelling = new Map(); // segment_index -> a phrase waiting for its speaker label
    this.speakers = new SpeakerTracker();
    this.anchor = null; // the person's first phrase, in memory while listening
    this.partialWords = [];
    this.failures = 0;
    this.recorder = new PhraseRecorder({ openPhrase: () => this.openPhrase(), onLevel });
  }

  get engine() {
    return "elevenlabs";
  }

  get paused() {
    return this.recorder.paused;
  }

  set paused(value) {
    this.recorder.paused = value;
  }

  setLanguage() {
    // Scribe detects the language from the audio; nothing to change.
  }

  get diarize() {
    // Known once a connection opened; kept across reconnects while listening.
    return !!(this.conn?.diarize || this.labelsOn);
  }

  async start() {
    this.stopped = false;
    this.anchor = null;
    // Connect first, so a key without Speech to Text access falls back straight away.
    try {
      await this.connect();
    } catch (err) {
      trace("scribe.failed", { error: String(err) });
      this.onError?.("scribe-failed");
      return;
    }
    try {
      await this.recorder.start();
    } catch (err) {
      this.conn?.close();
      this.onError?.(err?.name === "NotFoundError" ? "no-mic" : "blocked");
      return;
    }
    this.onState?.("listening");
    // The mic stream, for deal recording when the person switched it on (the audio stays in the tab).
    if (this.recorder.stream) this.onStream?.(this.recorder.stream);
    if (this.diarize) this.onVoiceNeeded?.(true);
  }

  stop() {
    this.stopped = true;
    this.recorder.stop(); // commits a phrase in progress
    // Give that last phrase a moment to come back, then close.
    const conn = this.conn;
    setTimeout(() => conn?.close(), this.pending.length ? FINAL_TIMEOUT_MS : 0);
    this.anchor = null; // the person's voice is never kept past listening
    this.onVoiceNeeded?.(false);
    this.onState?.("idle");
  }

  connect() {
    const t0 = performance.now();
    const conn = new ScribeConnection({
      onPartial: (text, words) => {
        if (Array.isArray(words)) this.partialWords = words;
        if (text && !NOISE.test(text)) this.onInterim?.(text);
      },
      onCommitted: (text, segment) => this.finished(text, segment),
      onLabels: (segment, words) => {
        const entry = this.labelling.get(segment);
        if (entry) this.labelled(entry, words);
      },
      onMerged: (from, to) => this.speakers.merge(from, to),
      preamble: (c) => this.preamble(c),
      onFail: (kind, fatal) => this.failed(kind, fatal),
      onClose: (reason) => {
        trace("scribe.closed", { reason });
        if (this.conn === conn) this.conn = null;
        // Commits still waiting will never come back on this connection; phrases waiting
        // for a label go with the draft labels they had.
        this.pending.splice(0).forEach((p) => clearTimeout(p.timer));
        [...this.labelling.values()].forEach((e) => this.labelled(e, e.partialWords));
        this.onWorking?.(false);
      },
    });
    this.conn = conn;
    this.speakers.newConnection();
    return conn.open().then(() => {
      trace("scribe.connected", { ms: Math.round(performance.now() - t0), diarize: conn.diarize });
      this.labelsOn = conn.diarize;
      this.failures = 0;
    });
  }

  openPhrase() {
    trace("speech.start");
    if (!this.conn || this.conn.closed) {
      // Reconnect after a quiet spell; this phrase's audio is queued until it opens.
      this.connect().catch((err) => {
        trace("scribe.reconnect failed", { error: String(err) });
        this.failed("connect", false);
      });
    }
    return new ScribePhrase(this);
  }

  sendAudio(chunk, commit) {
    this.conn?.send({
      message_type: "input_audio_chunk",
      audio_base_64: pcm16Base64(chunk),
      commit,
      sample_rate: SAMPLE_RATE,
    });
  }

  /** A new connection with labels on: the person's voice first, so its label is known. */
  preamble(conn) {
    if (!conn.diarize || !this.anchor?.length) return [];
    const entry = this.pendingEntry({ endedAt: performance.now(), keep: false, anchor: true });
    this.pending.unshift(entry); // sent before anything queued, so it comes back first
    trace("speaker.anchor", { chunks: this.anchor.length });
    return [...this.anchor.map((chunk) => JSON.stringify({
      message_type: "input_audio_chunk", audio_base_64: pcm16Base64(chunk), commit: false, sample_rate: SAMPLE_RATE,
    })), JSON.stringify({ message_type: "input_audio_chunk", audio_base_64: "", commit: true, sample_rate: SAMPLE_RATE })];
  }

  pendingEntry(fields) {
    const entry = { ...fields, sentAt: performance.now() };
    entry.timer = setTimeout(() => {
      // No final text: drop this phrase rather than hold up the next ones.
      const i = this.pending.indexOf(entry);
      if (i >= 0) this.pending.splice(i, 1);
      if (!this.pending.length) this.onWorking?.(false);
      if (!entry.anchor) this.failed("final timeout", false);
    }, FINAL_TIMEOUT_MS);
    return entry;
  }

  commit({ endedAt, keep, seconds, audio = [] }) {
    if (!this.conn || seconds < MIN_COMMIT_SECONDS) return;
    trace("speech.end (pause detected)", { seconds, keep });
    const entry = this.pendingEntry({ endedAt, keep, audio, partialWords: this.partialWords });
    this.partialWords = [];
    this.pending.push(entry);
    if (keep) this.onWorking?.(true);
    this.conn.send({ message_type: "input_audio_chunk", audio_base_64: "", commit: true,
                     sample_rate: SAMPLE_RATE });
  }

  finished(text, segment) {
    const entry = this.pending.shift();
    if (!entry) return;
    clearTimeout(entry.timer);
    if (!this.pending.some((p) => p.keep)) this.onWorking?.(false);
    trace("stt.text ←", { ms: Math.round(performance.now() - entry.sentAt), keep: entry.keep, text });
    this.failures = 0;
    entry.text = text;
    const wanted = entry.anchor || (entry.keep && text && !NOISE.test(text));
    if (!wanted) return;
    if (!this.diarize) {
      this.onFinal?.(text, entry.endedAt, null);
      return;
    }
    if (segment === undefined || segment === null) {
      this.labelled(entry, entry.partialWords);
      return;
    }
    // Wait briefly for Scribe's speaker label; else use the draft labels from the partial text.
    entry.segment = segment;
    this.labelling.set(segment, entry);
    entry.labelTimer = setTimeout(() => this.labelled(entry, entry.partialWords), LABEL_WAIT_MS);
  }

  /** A phrase's speaker is known (or as known as it will be): send it on. */
  labelled(entry, words) {
    if (entry.done) return;
    entry.done = true;
    clearTimeout(entry.labelTimer);
    if (entry.segment !== undefined) this.labelling.delete(entry.segment);
    if (entry.anchor) {
      this.speakers.anchored(words);
      trace("speaker.anchored", { user: this.speakers.user });
      return;
    }
    const claim = !this.anchor && !this.stopped;
    const speaker = this.speakers.roleOf(words, { claim });
    if (claim && speaker === "user" && entry.audio?.length) {
      this.anchor = entry.audio; // the person's voice, for the next connection
      this.onVoiceNeeded?.(false);
    }
    trace("speaker.label", { speaker, user: this.speakers.user });
    this.onFinal?.(entry.text, entry.endedAt, speaker);
  }

  failed(kind, fatal) {
    trace("scribe.error", { kind, fatal });
    this.failures += 1;
    // Out of credits or no access: switch now. Otherwise one failure can be a blip.
    if (!this.stopped && (fatal || this.failures >= 2)) {
      this.stop();
      this.onError?.("scribe-failed");
    }
  }
}
