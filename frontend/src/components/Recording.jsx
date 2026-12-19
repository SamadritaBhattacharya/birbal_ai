// Deal recording on the web: the switch (with the red mark and timer while recording), the card at
// the end (save, share, delete) and "Check a recording" in My deals. The audio stays in this tab
// until the person saves or shares it; Birbal's server gets only its fingerprint.

import { useEffect, useRef, useState } from "react";
import { Download, Share2, Trash2 } from "lucide-react";

import { t } from "../lib/i18n.js";
import { matchesFile } from "../lib/deal_recording.js";
import { cx } from "../lib/text.js";

const clock = (seconds) => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

function Elapsed({ since }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{clock((now - since) / 1000)}</span>;
}

/** "Record this deal": a switch (it also stops a recording), with the red mark and timer while it runs.
 *  `done`: this deal has its one recording, so the switch rests until New deal. */
export function RecordSwitch({ lang, available, done, on, onToggle, recordingSince }) {
  const usable = available && (!done || !!recordingSince);
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 self-start">
      <button type="button" role="switch" aria-checked={on && usable} disabled={!usable} onClick={onToggle}
        className="inline-flex min-h-[48px] items-center gap-3 rounded-full border border-rule/70 bg-card shadow-edge pl-2 pr-4 text-[14px] font-semibold text-ink transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50">
        <span aria-hidden="true" className={cx("relative h-6 w-10 rounded-full transition-colors", on && usable ? "bg-sindoor" : "bg-rule")}>
          <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-all", on && usable ? "left-[18px]" : "left-0.5")} />
        </span>
        {t(lang, "recSwitch")}
      </button>
      {recordingSince && (
        <span role="status" className="inline-flex items-center gap-2 rounded-full bg-sindoor px-3 py-1.5 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-paper">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-paper motion-safe:animate-pulse" />
          {t(lang, "recNow")} · <Elapsed since={recordingSince} />
        </span>
      )}
      {!available && <span className="text-[13px] text-ink-soft">{t(lang, "recNeedsScribe")}</span>}
    </div>
  );
}

const FP_KEY = { sending: "recFpSending", saved: "recFpSaved", waiting: "recFpWaiting", refused: "recFpRefused" };
const REASON_KEY = { limit: "recReasonLimit", scribe: "recReasonScribe" };

/** The finished recording: length, short fingerprint, and Save / Share / Delete. */
export function RecordingCard({ lang, rec, onSave, onShare, onDelete }) {
  return (
    <article className="pinned mt-5 p-5" aria-label={t(lang, "recTitle")}>
      <header className="flex items-baseline justify-between gap-3 border-b border-rule pb-3">
        <h3 className="poster m-0 text-[24px] text-sindoor">{t(lang, "recTitle")}</h3>
        <span className="label tabular-nums">{clock(rec.seconds)}</span>
      </header>
      {REASON_KEY[rec.reason] && <p className="m-0 mt-3 text-[14px] text-ink-soft">{t(lang, REASON_KEY[rec.reason])}</p>}
      <p className="m-0 mt-3 break-all font-mono text-[12px] text-ink-soft">SHA-256 {rec.sha256.slice(0, 16)}…</p>
      {FP_KEY[rec.fp] && (
        <p className={cx("m-0 mt-1 text-[14px]", rec.fp === "refused" ? "text-sindoor" : "text-bank")}>{t(lang, FP_KEY[rec.fp])}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={onSave}>
          <Download className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />{t(lang, "recSave")}
        </button>
        <button type="button" className="btn-quiet inline-flex items-center gap-2" onClick={onShare}>
          <Share2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />{t(lang, "recShare")}
        </button>
        <button type="button" className="btn-quiet inline-flex items-center gap-2" onClick={onDelete}>
          <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />{t(lang, "recDelete")}
        </button>
      </div>
      {rec.note && <p role="status" className="m-0 mt-3 font-serif text-lg italic text-bank">{t(lang, rec.note)}</p>}
      <p className="m-0 mt-3 text-[13px] leading-snug text-ink-soft">{t(lang, "recShareHint")}</p>
      <p className="m-0 mt-2 text-[13px] leading-snug text-ink-soft">{t(lang, "recKept")}</p>
    </article>
  );
}

/** My deals: pick a file on this device and see whether it is this deal's recording (only its hash is compared). */
export function RecordingCheck({ lang, sha256 }) {
  const input = useRef(null);
  const [result, setResult] = useState(null);
  const check = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setResult(null);
    setResult((await matchesFile(file, sha256)) ? "recMatches" : "recNoMatch");
  };
  return (
    <>
      <button type="button" className="btn-quiet" onClick={() => input.current?.click()}>{t(lang, "recCheck")}</button>
      <input ref={input} type="file" accept="audio/*,video/webm,.webm,.m4a,.aac" className="hidden" onChange={check} />
      {result && (
        <p role="status" className={cx("m-0 w-full text-[14px] font-semibold", result === "recMatches" ? "text-bank" : "text-sindoor")}>
          {t(lang, result)}
        </p>
      )}
    </>
  );
}
