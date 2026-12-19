// Deal recording in the browser (the web port of the Android app's recording/).
//
// The person switches it on; the same mic stream ElevenLabs Scribe hears also feeds the browser's
// MediaRecorder, and the compressed audio stays in this tab's memory. It becomes a file only when the
// person saves or shares it. Birbal's server gets only the SHA-256 of the exact file and its length,
// never audio. Nothing here writes to disk, logs or the network.

export const MAX_SECONDS = 3600; // one hour, as on Android
const SLICE_MS = 1000; // MediaRecorder hands over a chunk every second

const MIMES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

/** The best format this browser records: Opus in WebM (Chrome, Firefox), else MP4 (Safari), else its own. */
export function pickMime(isSupported) {
  return MIMES.find((m) => { try { return isSupported(m); } catch { return false; } }) || "";
}

const pad = (n) => String(n).padStart(2, "0");

/** "birbal-deal-2026-12-13-0905.webm" (or .m4a for MP4). */
export function fileName(date, mime) {
  const ext = String(mime).startsWith("audio/mp4") ? "m4a" : "webm";
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `birbal-deal-${day}-${pad(date.getHours())}${pad(date.getMinutes())}.${ext}`;
}

/** SHA-256 of a blob's exact bytes, as 64 lowercase hex characters. */
export async function sha256Hex(blob) {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Whether a file picked on this device is the deal's recording: only its hash is compared. */
export async function matchesFile(file, sha256) {
  return (await sha256Hex(file)) === String(sha256 || "").toLowerCase();
}

const clampSeconds = (s) => Math.min(MAX_SECONDS, Math.max(1, Math.round(s)));

/**
 * One recording at a time, from start(stream) to stop(reason). stop() resolves with
 * {blob, mime, seconds, sha256, startedAt, reason}; it also ends by itself at MAX_SECONDS ("limit").
 */
export class DealRecorder {
  constructor({
    Recorder = globalThis.MediaRecorder,
    now = () => Date.now(),
    after = (ms, fn) => { const id = setTimeout(fn, ms); return () => clearTimeout(id); },
    maxSeconds = MAX_SECONDS,
    onDone,
  } = {}) {
    Object.assign(this, { Recorder, now, after, maxSeconds, onDone });
    this.running = false;
    this.stopping = null;
    this.finished = null;
  }

  /** Starts recording the stream; false when this browser can't record. */
  start(stream) {
    const { Recorder } = this;
    if (!Recorder || this.running || this.stopping) return false;
    const mime = pickMime((m) => Recorder.isTypeSupported?.(m));
    let mr;
    try {
      mr = new Recorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks = [];
      mr.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
      this.finished = new Promise((resolve) => {
        mr.onstop = async () => {
          if (this.running) { // the browser stopped it (the mic stream ended), not stop()
            this.running = false;
            this.reason = "ended";
            this.endedAt = this.now();
            this.stopping = this.finished;
          }
          this.cancelLimit?.();
          const type = mr.mimeType || mime;
          const blob = new Blob(chunks, type ? { type } : undefined);
          chunks.length = 0;
          const done = {
            blob, mime: type, sha256: await sha256Hex(blob), startedAt: this.startedAt,
            seconds: clampSeconds((this.endedAt - this.startedAt) / 1000), reason: this.reason,
          };
          this.mr = null;
          this.stopping = null;
          this.onDone?.(done);
          resolve(done);
        };
      });
      mr.start(SLICE_MS);
    } catch {
      this.finished = null;
      return false;
    }
    this.mr = mr;
    this.startedAt = this.now();
    this.running = true;
    this.cancelLimit = this.after(this.maxSeconds * 1000, () => this.stop("limit"));
    return true;
  }

  /** Ends the recording; null when none is running. Called again while finishing, the same promise. */
  stop(reason = "stopped") {
    if (this.stopping) return this.stopping;
    if (!this.running) return Promise.resolve(null);
    this.running = false;
    this.reason = reason;
    this.endedAt = this.now();
    this.stopping = this.finished;
    const finishing = this.stopping;
    try { this.mr.stop(); } catch { /* already stopped: onstop still comes */ }
    return finishing;
  }
}

/**
 * Gets each recording's fingerprint to the server, even across a dropped connection (port of the
 * Android RecordingFlow): it stays pending until the server answers its id (saved, waiting or
 * refused) and is sent again after every `ready`. New deal sends what is pending once more before
 * the reset, then forgets it, so none can land on the next deal. Only the hash and length are sent.
 */
export class RecordingFlow {
  constructor() {
    this.pending = [];
    this.nextId = 1;
    this.deal = 0;
  }

  /** The message for a finished recording; null when it belongs to a deal already left. */
  onRecorded(r, forDeal = this.deal) {
    if (forDeal !== this.deal) return null;
    const entry = { type: "recording", id: `rec-${this.nextId++}`, sha256: r.sha256, seconds: clampSeconds(r.seconds) };
    this.pending.push(entry);
    return { ...entry };
  }

  /** The server's answer; null when that id isn't pending (answered already, or another deal's). */
  onReply(id, status) {
    const i = this.pending.findIndex((e) => e.id === id);
    if (i < 0) return null;
    this.pending.splice(i, 1);
    return status;
  }

  /** A new connection: everything still unanswered goes again. */
  onReady() {
    return this.pending.map((e) => ({ ...e }));
  }

  /** New deal: what is still unanswered, to send before the reset; after it, none is sent again. */
  onNewDeal() {
    const out = this.onReady();
    this.pending = [];
    this.deal += 1;
    return out;
  }
}

function download(blob, name, { doc, urls }) {
  const a = doc.createElement("a");
  const url = urls.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => urls.revokeObjectURL(url), 60_000);
}

/** Saves the recording as a file in the browser's downloads. */
export function saveFile({ blob, name }, { doc = globalThis.document, urls = globalThis.URL } = {}) {
  download(blob, name, { doc, urls });
}

/**
 * Shares the file through the device's share sheet (WhatsApp, Drive...). Where the browser can't share
 * files (most laptops) it downloads it instead. "shared", "downloaded" or "cancelled".
 */
export async function shareOrDownload({ blob, name, mime }, {
  nav = globalThis.navigator, doc = globalThis.document, urls = globalThis.URL,
} = {}) {
  const type = String(mime || "").split(";")[0] || "audio/webm";
  const file = new File([blob], name, { type });
  if (nav?.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return "shared";
    } catch (err) {
      if (err?.name === "AbortError") return "cancelled";
      // A share sheet that failed for another reason: keep the file anyway.
    }
  }
  download(blob, name, { doc, urls });
  return "downloaded";
}
