// Run: npm test (in frontend/)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  DealRecorder, RecordingFlow, MAX_SECONDS, pickMime, fileName, sha256Hex, shareOrDownload, matchesFile,
} from "../src/lib/deal_recording.js";

/** A MediaRecorder stand-in: the test pushes data chunks, stop() fires the stop event. */
class FakeMediaRecorder {
  static made = [];
  static isTypeSupported = (m) => m.startsWith("audio/webm");
  constructor(stream, options) {
    this.stream = stream;
    this.mimeType = options?.mimeType || "audio/webm";
    this.state = "inactive";
    FakeMediaRecorder.made.push(this);
  }
  start(slice) { this.state = "recording"; this.slice = slice; }
  push(bytes) { this.ondataavailable?.({ data: new Blob([bytes]) }); }
  stop() {
    this.state = "inactive";
    this.push("-end");
    this.onstop?.();
  }
}

function clock() {
  const c = { now: 1_000_000, timers: [] };
  c.after = (ms, fn) => { const t = { at: c.now + ms, fn }; c.timers.push(t); return () => { t.fn = null; }; };
  c.advance = (ms) => {
    c.now += ms;
    for (const t of c.timers.splice(0)) {
      if (t.at <= c.now) t.fn?.();
      else c.timers.push(t);
    }
  };
  return c;
}

const hex = (s) => createHash("sha256").update(s).digest("hex");

test("a recording keeps every chunk in memory and gives the exact file's SHA-256", async () => {
  const c = clock();
  const r = new DealRecorder({ Recorder: FakeMediaRecorder, now: () => c.now, after: c.after });
  assert.equal(r.start({ id: "mic" }), true);
  assert.equal(r.running, true);
  const mr = FakeMediaRecorder.made.at(-1);
  assert.equal(mr.stream.id, "mic"); // the same stream Scribe hears
  assert.equal(mr.mimeType, "audio/webm;codecs=opus");
  mr.push("abc");
  mr.push("def");
  c.advance(95_400);
  const done = await r.stop("stopped");
  assert.equal(r.running, false);
  assert.equal(done.reason, "stopped");
  assert.equal(done.seconds, 95);
  assert.equal(done.mime, "audio/webm;codecs=opus");
  assert.equal(await done.blob.text(), "abcdef-end");
  assert.equal(done.sha256, hex("abcdef-end"));
  assert.equal(done.startedAt, 1_000_000);
});

test("a recording stops itself at one hour", async () => {
  const c = clock();
  let finished = null;
  const r = new DealRecorder({ Recorder: FakeMediaRecorder, now: () => c.now, after: c.after,
    onDone: (d) => { finished = d; } });
  r.start({});
  c.advance(MAX_SECONDS * 1000);
  await new Promise((res) => setTimeout(res, 0));
  await r.finished;
  assert.equal(finished.reason, "limit");
  assert.equal(finished.seconds, MAX_SECONDS);
  assert.equal(r.running, false);
});

test("a short recording counts as one second, and stop twice gives the same recording", async () => {
  const c = clock();
  const r = new DealRecorder({ Recorder: FakeMediaRecorder, now: () => c.now, after: c.after });
  r.start({});
  c.advance(200);
  const [a, b] = await Promise.all([r.stop("stopped"), r.stop("scribe")]);
  assert.equal(a.seconds, 1);
  assert.equal(a, b);
  assert.equal(await r.stop("stopped"), null); // nothing running any more
});

test("when the mic stream ends by itself, the recording is kept with its real length", async () => {
  const c = clock();
  let finished = null;
  const r = new DealRecorder({ Recorder: FakeMediaRecorder, now: () => c.now, after: c.after,
    onDone: (d) => { finished = d; } });
  r.start({});
  FakeMediaRecorder.made.at(-1).push("abc");
  c.advance(12_000);
  FakeMediaRecorder.made.at(-1).stop(); // the browser stopped it: the stream's tracks ended
  const done = await r.finished;
  assert.equal(done, finished);
  assert.equal(done.reason, "ended");
  assert.equal(done.seconds, 12);
  assert.equal(r.running, false);
  assert.equal(await r.stop("scribe"), null);
});

test("without MediaRecorder, or when it refuses, recording doesn't start", () => {
  assert.equal(new DealRecorder({ Recorder: undefined }).start({}), false);
  class Broken { static isTypeSupported = () => false; constructor() { throw new Error("no"); } }
  const r = new DealRecorder({ Recorder: Broken });
  assert.equal(r.start({}), false);
  assert.equal(r.running, false);
});

test("the format is Opus in WebM where the browser has it, else MP4, else the browser's own", () => {
  assert.equal(pickMime((m) => true), "audio/webm;codecs=opus");
  assert.equal(pickMime((m) => m === "audio/mp4"), "audio/mp4");
  assert.equal(pickMime(() => false), "");
});

test("the file name carries the date, time and the right extension", () => {
  const d = new Date(2026, 11, 13, 9, 5);
  assert.equal(fileName(d, "audio/webm;codecs=opus"), "birbal-deal-2026-12-13-0905.webm");
  assert.equal(fileName(d, "audio/mp4"), "birbal-deal-2026-12-13-0905.m4a");
  assert.equal(fileName(d, ""), "birbal-deal-2026-12-13-0905.webm");
});

test("sha256Hex hashes a blob's bytes", async () => {
  assert.equal(await sha256Hex(new Blob(["hello"])), hex("hello"));
});

test("checking a file compares only its hash with the deal's fingerprint", async () => {
  assert.equal(await matchesFile(new Blob(["hello"]), hex("hello").toUpperCase()), true);
  assert.equal(await matchesFile(new Blob(["hellO"]), hex("hello")), false);
});

test("the fingerprint is resent until the server answers it", () => {
  const f = new RecordingFlow();
  const msg = f.onRecorded({ sha256: "a".repeat(64), seconds: 95 });
  assert.deepEqual(msg, { type: "recording", id: "rec-1", sha256: "a".repeat(64), seconds: 95 });
  assert.deepEqual(f.onReady(), [msg]); // a reconnect sends it again
  assert.equal(f.onReply("rec-2", "saved"), null); // not ours
  assert.equal(f.onReply("rec-1", "waiting"), "waiting");
  assert.equal(f.onReply("rec-1", "saved"), null); // answered already
  assert.deepEqual(f.onReady(), []);
});

test("New deal sends what is pending once more, then forgets it", () => {
  const f = new RecordingFlow();
  const old = f.deal;
  const msg = f.onRecorded({ sha256: "b".repeat(64), seconds: 4000 });
  assert.equal(msg.seconds, MAX_SECONDS); // seconds are kept within 1..3600
  assert.deepEqual(f.onNewDeal(), [msg]);
  assert.deepEqual(f.onReady(), []);
  assert.equal(f.onRecorded({ sha256: "c".repeat(64), seconds: 3 }, old), null); // from the deal just left
});

test("Share uses the share sheet when the browser can share files", async () => {
  const shared = [];
  const nav = { canShare: ({ files }) => files.length === 1, share: async (d) => { shared.push(d); } };
  const out = await shareOrDownload({ blob: new Blob(["x"]), name: "a.webm", mime: "audio/webm" }, { nav });
  assert.equal(out, "shared");
  assert.equal(shared[0].files[0].name, "a.webm");
});

test("Share falls back to a download where files can't be shared; a cancelled sheet is just cancelled", async () => {
  const clicks = [];
  const doc = { createElement: () => ({ click() { clicks.push(this.download); } }) };
  const urls = { createObjectURL: () => "blob:1", revokeObjectURL: () => {} };
  const file = { blob: new Blob(["x"]), name: "a.webm", mime: "audio/webm" };
  assert.equal(await shareOrDownload(file, { nav: {}, doc, urls }), "downloaded");
  assert.deepEqual(clicks, ["a.webm"]);
  const abort = Object.assign(new Error("cancel"), { name: "AbortError" });
  const nav = { canShare: () => true, share: async () => { throw abort; } };
  assert.equal(await shareOrDownload(file, { nav, doc, urls }), "cancelled");
});
