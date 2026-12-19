// Run: npm test (in frontend/). A fake ElevenLabs socket: no key, no credits.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { ScribeSTT } from "../src/lib/scribe_stt.js";
import { LABEL_WAIT_MS } from "../src/lib/speakers.js";

const sockets = [];
class FakeSocket {
  static OPEN = 1;
  constructor(url) {
    this.url = url;
    this.sent = [];
    this.readyState = 1;
    sockets.push(this);
    setTimeout(() => this.onmessage?.({ data: JSON.stringify({ message_type: "session_started" }) }), 0);
  }
  send(data) { this.sent.push(JSON.parse(data)); }
  close() { this.readyState = 3; this.onclose?.({ code: 1000, reason: "" }); }
  reply(msg) { this.onmessage?.({ data: JSON.stringify(msg) }); }
}

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const words = (id) => [{ text: "a", type: "word", speaker_id: id }, { text: "b", type: "word", speaker_id: id }];
const token = (extra) => async () => ({
  ok: true, json: async () => ({ token: "t", ws_url: "wss://fake", model: "scribe_v3_live", ...extra }),
});

beforeEach(() => {
  sockets.length = 0;
  globalThis.WebSocket = FakeSocket;
  globalThis.fetch = token({ diarize: true });
});

/** A started listener without a real mic, and what it sent on. */
async function listener() {
  const finals = [];
  const voice = [];
  const stt = new ScribeSTT({ onFinal: (text, endedAt, speaker) => finals.push([text, speaker]),
    onVoiceNeeded: (v) => voice.push(v) });
  stt.recorder.start = async () => {};
  await stt.start();
  return { stt, finals, voice };
}

test("once the mic is open, the app gets its stream (for deal recording), and nothing after a failed start", async () => {
  const streams = [];
  const stt = new ScribeSTT({ onStream: (s) => streams.push(s) });
  stt.recorder.start = async () => { stt.recorder.stream = { id: "mic" }; };
  await stt.start();
  assert.deepEqual(streams, [{ id: "mic" }]);

  const blocked = new ScribeSTT({ onStream: (s) => streams.push(s), onError: () => {} });
  blocked.recorder.start = async () => { throw Object.assign(new Error("no"), { name: "NotAllowedError" }); };
  await blocked.start();
  assert.equal(streams.length, 1);
});

/** One phrase: two chunks of audio, then the pause. */
function say(stt) {
  const phrase = stt.openPhrase();
  phrase.append(new Float32Array(4000));
  phrase.append(new Float32Array(4000));
  phrase.commit(1);
}

test("speaker labels are asked for when the server turns them on", async () => {
  await listener();
  assert.match(sockets[0].url, /diarize=true/);
});

test("the first phrase is the person's voice, a different voice is the other side", async () => {
  const { stt, finals, voice } = await listener();
  assert.deepEqual(voice, [true]); // "you speak first"
  say(stt);
  sockets[0].reply({ message_type: "committed_transcript", text: "mujhe bees hazaar chahiye", segment_index: 0 });
  sockets[0].reply({ message_type: "diarized_transcript", segment_index: 0, words: words("speaker_0") });
  say(stt);
  sockets[0].reply({ message_type: "committed_transcript", text: "teen rupaye sainkda", segment_index: 1 });
  sockets[0].reply({ message_type: "diarized_transcript", segment_index: 1, words: words("speaker_1") });
  assert.deepEqual(finals, [["mujhe bees hazaar chahiye", "user"], ["teen rupaye sainkda", "other"]]);
  assert.deepEqual(voice, [true, false]);
});

test("without a label in time, the draft labels from the partial text are used", async () => {
  const { stt, finals } = await listener();
  say(stt);
  sockets[0].reply({ message_type: "committed_transcript", text: "pehli baat", segment_index: 0 });
  sockets[0].reply({ message_type: "diarized_transcript", segment_index: 0, words: words("speaker_0") });
  const p = stt.openPhrase();
  p.append(new Float32Array(4000));
  p.append(new Float32Array(4000));
  sockets[0].reply({ message_type: "partial_transcript", text: "do rupaye", words: words("speaker_1") });
  p.commit(2);
  sockets[0].reply({ message_type: "committed_transcript", text: "do rupaye", segment_index: 1 });
  assert.equal(finals.length, 1);
  await tick(LABEL_WAIT_MS + 50);
  assert.deepEqual(finals[1], ["do rupaye", "other"]);
});

test("after a reconnect the person's voice is replayed first and keeps them the user", async () => {
  const { stt, finals } = await listener();
  say(stt);
  sockets[0].reply({ message_type: "committed_transcript", text: "mujhe chahiye", segment_index: 0 });
  sockets[0].reply({ message_type: "diarized_transcript", segment_index: 0, words: words("speaker_0") });
  sockets[0].close(); // ElevenLabs closes after a quiet spell
  say(stt); // reconnects; this phrase's audio waits for the new connection
  await tick(5);
  const sent = sockets[1].sent;
  // The replay (two chunks and a commit) goes before the new phrase's audio.
  assert.deepEqual(sent.slice(0, 3).map((m) => m.commit), [false, false, true]);
  assert.equal(sent.length, 6);
  sockets[1].reply({ message_type: "committed_transcript", text: "mujhe chahiye", segment_index: 0 });
  sockets[1].reply({ message_type: "diarized_transcript", segment_index: 0, words: words("speaker_1") });
  sockets[1].reply({ message_type: "committed_transcript", text: "theek hai", segment_index: 1 });
  sockets[1].reply({ message_type: "diarized_transcript", segment_index: 1, words: words("speaker_1") });
  // The replay itself isn't a phrase.
  assert.deepEqual(finals, [["mujhe chahiye", "user"], ["theek hai", "user"]]);
});

test("merged labels follow the person", async () => {
  const { stt, finals } = await listener();
  say(stt);
  sockets[0].reply({ message_type: "committed_transcript", text: "ek", segment_index: 0 });
  sockets[0].reply({ message_type: "diarized_transcript", segment_index: 0, words: words("speaker_2") });
  sockets[0].reply({ message_type: "speakers_merged", from_speaker_id: "speaker_2", to_speaker_id: "speaker_0" });
  say(stt);
  sockets[0].reply({ message_type: "committed_transcript", text: "do", segment_index: 1 });
  sockets[0].reply({ message_type: "diarized_transcript", segment_index: 1, words: words("speaker_0") });
  assert.deepEqual(finals[1], ["do", "user"]);
});

test("with labels off, phrases go at once with no speaker", async () => {
  globalThis.fetch = token({});
  const { stt, finals } = await listener();
  assert.doesNotMatch(sockets[0].url, /diarize/);
  say(stt);
  sockets[0].reply({ message_type: "committed_transcript", text: "bees hazaar", segment_index: 0 });
  assert.deepEqual(finals, [["bees hazaar", null]]);
});
