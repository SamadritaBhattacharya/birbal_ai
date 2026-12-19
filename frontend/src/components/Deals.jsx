// My deals: "your repayment record" and a passbook page per deal.

import { LayoutGrid, Table2, X } from "lucide-react";
import { useContext, useEffect, useRef, useState } from "react";

import { t } from "../lib/i18n.js";
import { cx, inr } from "../lib/text.js";
import { CallLock } from "./CallPhone.jsx";
import { RecordingCheck } from "./Recording.jsx";

// Dates follow the screen's language, not the language the deal was spoken in.
const LOCALE = { en: "en-IN", hi: "hi-IN", bn: "bn-IN", "hi-Latn": "en-IN" };
const dateIn = (iso, lang, fallback) => {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString(LOCALE[lang] || "en-IN", { day: "numeric", month: "short", year: "numeric" });
};

// Who has signed the latest receipt version (older receipts have no status to show). Balance and
// claims follow the latest version signed by both, if any (ruling S16).
const SIGN_STATUS = {
  signed_both: ["signedBoth", "bg-bank/10 text-bank"],
  borrower_only: ["borrowerOnly", "bg-ink/[0.07] text-ink-soft"],
  lender_refused: ["lenderRefused", "bg-sindoor/10 text-sindoor"],
};

function Stat({ label, value }) {
  return (
    <div className="grid content-start rounded-[14px] border border-rule/60 bg-card px-3.5 py-3 shadow-edge">
      <span className="poster text-[22px] tabular-nums">{value}</span>
      <span className="mt-1 text-[11px] font-semibold leading-tight text-ink-soft">{label}</span>
    </div>
  );
}

export function RecordPanel({ record, lang, deals = [] }) {
  const onTime = record.on_time_rate === null ? "—" : `${record.on_time_rate}%`;
  const owed = deals.every((d) => d.balance !== null && d.balance !== undefined) && deals.length > 0
    ? deals.reduce((sum, d) => sum + d.balance, 0) : null;
  return (
    <section aria-labelledby="record-title" className="mb-4">
      <div className="flex items-end justify-between gap-3 rounded-[22px] bg-ink p-5 text-paper shadow-edge-ink">
        <div className="min-w-0">
          <h3 id="record-title" className="label m-0 !text-[#8D94B5]">{owed === null ? t(lang, "record") : t(lang, "left")}</h3>
          <p className="poster m-0 mt-1.5 text-[38px] tabular-nums">{owed === null ? inr(record.total_repaid) : inr(owed)}</p>
        </div>
        <div className="text-right">
          <p className="label m-0 !text-haldi">{t(lang, "onTime")}</p>
          <p className="poster m-0 mt-1.5 text-[26px] tabular-nums">{onTime}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Stat label={t(lang, "receipts")} value={String(record.receipts)} />
        <Stat label={t(lang, "paymentsMade")} value={String(record.payments)} />
        <Stat label={t(lang, "lenderConfirmed")} value={`${record.lender_confirmed}/${record.payments}`} />
        <Stat label={t(lang, "totalRepaid")} value={inr(record.total_repaid)} />
      </div>
      {/* Never a credit score. Stored on our server for this browser only; never shared with banks. */}
      <p className="m-0 mt-3 font-serif text-[16px] italic text-ink-soft">{t(lang, "recordNote")}</p>
    </section>
  );
}

export function DealPage({ deal, lang, onAskBalance, onPlay, onNewQr }) {
  const locked = useContext(CallLock);
  const status = SIGN_STATUS[deal.receipt?.status];
  const rows = deal.payments.slice().reverse();
  let running = deal.paid;
  return (
    <article className="pinned p-5 shadow-edge">
      <header className="flex items-baseline justify-between gap-2 border-b border-rule pb-3">
        <h3 className="poster m-0 text-[28px]">{deal.counterparty || "—"}</h3>
        <span className="label tabular-nums">{dateIn(deal.created_at, lang, deal.date_text)}</span>
      </header>
      {deal.receipt && <p className="m-0 mb-3 mt-3 font-serif text-[21px] italic leading-snug text-ink">{deal.receipt.readback}</p>}
      {status && (
        <p className="m-0 mb-2">
          <span className={cx("inline-block rounded-full px-3 py-1 text-[13px] font-semibold", status[1])}>
            {t(lang, status[0])}
          </span>
        </p>
      )}
      {deal.receipt?.earlier_signed_both && (
        <p className="m-0 mb-2 font-serif text-lg italic text-bank">{t(lang, "earlierSignedBoth")}</p>
      )}
      {deal.balance !== null && (
        <p className="m-0 mb-3 flex items-baseline justify-between gap-3 rounded-xl bg-bank/[0.08] px-4 py-3 text-[15px] text-ink-soft">
          <span>{t(lang, "left")}</span>
          <strong className="poster text-[28px] font-normal tabular-nums text-bank">{inr(deal.balance)}</strong>
        </p>
      )}
      {rows.length === 0 ? (
        <p className="m-0 text-ink-soft">{t(lang, "noPayments")}</p>
      ) : (
        <ul className="m-0 list-none p-0">
          {rows.map((p) => {
            const shownRunning = running;
            running -= p.amount;
            return (
              <li key={p.id} className="flex items-center gap-3 border-b border-dashed border-rule py-3 last:border-b-0">
                <span aria-hidden="true" className={cx("grid h-[22px] w-[22px] flex-none place-items-center rounded-full", p.confirmed_by_lender ? "bg-ink text-paper" : "border-2 border-rule bg-card")}>
                  {p.confirmed_by_lender && <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L19 7" /></svg>}
                </span>
                <span className="min-w-0 flex-1 text-[14px]">
                  <span className="tabular-nums">{dateIn(p.paid_on, lang, p.date_text)}</span>
                  <span className="block text-[12px] text-ink-soft">
                    {p.confirmed_by_lender ? t(lang, "lenderStamp") : t(lang, "byYou")} · {inr(shownRunning)}
                  </span>
                </span>
                <b className="poster text-[20px] font-normal tabular-nums">{inr(p.amount)}</b>
                <span className="sr-only">{t(lang, "paid")}</span>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-rule pt-4">
        <button type="button" className="btn-primary disabled:cursor-not-allowed disabled:opacity-50" disabled={locked} onClick={() => onAskBalance(deal)}>{t(lang, "askBalance")}</button>
        {deal.receipt && (
          <button type="button" className="btn-quiet disabled:cursor-not-allowed disabled:opacity-50" disabled={locked} onClick={() => onPlay(deal)}>{t(lang, "playReceipt")}</button>
        )}
        {deal.receipt && (deal.receipt.agreement_url ? (
          <a className="btn-quiet no-underline" href={deal.receipt.agreement_url} target="_blank" rel="noopener noreferrer">{t(lang, "openAgreement")}</a>
        ) : (
          <button type="button" className="btn-quiet cursor-not-allowed opacity-50" disabled title={t(lang, "noAgreementPage")}>{t(lang, "openAgreement")}</button>
        ))}
        {deal.receipt?.status === "borrower_only" && onNewQr && (
          <button type="button" className="btn-quiet disabled:cursor-not-allowed disabled:opacity-50" disabled={locked} onClick={() => onNewQr(deal)}>{t(lang, "newQr")}</button>
        )}
        {deal.recording?.sha256 && <RecordingCheck lang={lang} sha256={deal.recording.sha256} />}
      </div>
      {deal.receipt && !deal.receipt.agreement_url && <p className="m-0 mt-2 text-[12px] text-ink-soft">{t(lang, "noAgreementPage")}</p>}
    </article>
  );
}

const MONEY_TERMS = new Set(["principal", "instalment", "deduction", "total_to_repay"]);
const termLabel = (k) => { const w = k.replace(/_/g, " "); return w.charAt(0).toUpperCase() + w.slice(1); };
const termValue = (k, v) => (MONEY_TERMS.has(k) && typeof v === "number" ? inr(v) : String(v));

/** One row of the table, kept as plain data so the table and the popup agree. */
const rowOf = (deal) => ({
  amount: deal.receipt?.terms?.principal ?? null,
  status: SIGN_STATUS[deal.receipt?.status] || null,
  count: deal.payments.length,
});

/** My deals as a table: columns scroll sideways on a narrow screen, the first column stays put. */
function DealsTable({ deals, lang, onOpen }) {
  const head = "whitespace-nowrap border-b border-rule bg-mist px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft";
  const cell = "whitespace-nowrap border-b border-rule px-3.5 py-3.5 text-[14px] tabular-nums";
  return (
    <div className="surface overflow-hidden">
      <div className="overflow-x-auto overscroll-x-contain" tabIndex={0} role="region" aria-label={t(lang, "myDeals")}>
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr>
              <th scope="col" className={cx(head, "sticky left-0 z-[1]")}>{t(lang, "colDeal")}</th>
              <th scope="col" className={head}>{t(lang, "colDate")}</th>
              <th scope="col" className={cx(head, "text-right")}>{t(lang, "colAmount")}</th>
              <th scope="col" className={head}>{t(lang, "colStatus")}</th>
              <th scope="col" className={cx(head, "text-right")}>{t(lang, "colPaid")}</th>
              <th scope="col" className={cx(head, "text-right")}>{t(lang, "colLeft")}</th>
              <th scope="col" className={cx(head, "text-right")}>{t(lang, "colPayments")}</th>
            </tr>
          </thead>
          <tbody>
            {deals.map((deal) => {
              const r = rowOf(deal);
              const open = () => onOpen(deal);
              return (
                <tr key={deal.id} tabIndex={0} role="button" aria-label={`${t(lang, "dealDetails")}: ${deal.counterparty || ""}`}
                  onClick={open} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }}
                  className="group cursor-pointer outline-none transition-colors hover:bg-mist focus-visible:bg-mist focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-azure">
                  <th scope="row" className={cx(cell, "sticky left-0 z-[1] bg-card text-left font-semibold group-hover:bg-mist")}>{deal.counterparty || "—"}</th>
                  <td className={cell}>{dateIn(deal.created_at, lang, deal.date_text)}</td>
                  <td className={cx(cell, "text-right")}>{r.amount === null ? "—" : inr(r.amount)}</td>
                  <td className={cell}>
                    {r.status ? <span className={cx("inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold", r.status[1])}>{t(lang, r.status[0])}</span> : "—"}
                  </td>
                  <td className={cx(cell, "text-right")}>{inr(deal.paid)}</td>
                  <td className={cx(cell, "text-right font-semibold text-bank")}>{deal.balance === null || deal.balance === undefined ? "—" : inr(deal.balance)}</td>
                  <td className={cx(cell, "text-right")}>{r.count}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="m-0 border-t border-rule bg-mist/60 px-3.5 py-2.5 text-[12px] text-ink-soft">{t(lang, "tapRowHint")}</p>
    </div>
  );
}

/** Everything about one deal in a popup: its terms, who signed, the links, and every payment. */
function DealModal({ deal, lang, onClose, onAskBalance, onPlay, onNewQr }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    const key = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); previous?.focus?.(); };
  }, [onClose]);
  const receipt = deal.receipt;
  const terms = Object.entries(receipt?.terms || {}).filter(([, v]) => v !== null && v !== undefined && v !== "");
  const facts = [
    receipt && [t(lang, "versionLabel"), `${receipt.version}${deal.versions?.length > 1 ? ` / ${deal.versions.length}` : ""}`],
    receipt?.fingerprint_short && [t(lang, "fingerprintLabel"), receipt.fingerprint_short],
  ].filter(Boolean);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm min-[600px]:items-center min-[600px]:p-5" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`${t(lang, "dealDetails")}: ${deal.counterparty || ""}`}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[26px] border border-rule bg-paper shadow-lift min-[600px]:rounded-[26px]">
        <div className="flex flex-none items-center justify-between gap-3 border-b border-rule px-5 py-3">
          <p className="label m-0">{t(lang, "dealDetails")}</p>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t(lang, "closeDetails")}
            className="grid h-10 w-10 place-items-center rounded-full border border-rule bg-card text-ink transition hover:bg-mist active:scale-95">
            <X className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
        <div className="grid gap-3 overflow-y-auto overscroll-contain p-4">
          {(terms.length > 0 || facts.length > 0) && (
            <section aria-label={t(lang, "termsHeading")} className="surface p-4">
              <h4 className="label m-0 mb-2.5">{t(lang, "termsHeading")}</h4>
              <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[14px]">
                {terms.map(([k, v]) => (
                  <div key={k} className="min-w-0"><dt className="text-[12px] text-ink-soft">{termLabel(k)}</dt><dd className="m-0 font-semibold tabular-nums">{termValue(k, v)}</dd></div>
                ))}
                {facts.map(([k, v]) => (
                  <div key={k} className="min-w-0"><dt className="text-[12px] text-ink-soft">{k}</dt><dd className="m-0 break-all font-semibold tabular-nums">{v}</dd></div>
                ))}
              </dl>
              {(receipt?.agreement_url || receipt?.check_url || deal.recording?.sha256) && (
                <p className="m-0 mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] font-semibold">
                  {receipt?.agreement_url && <a className="text-azure underline underline-offset-2" href={receipt.agreement_url} target="_blank" rel="noreferrer">{t(lang, "agreementLink")}</a>}
                  {receipt?.check_url && <a className="text-azure underline underline-offset-2" href={receipt.check_url} target="_blank" rel="noreferrer">{t(lang, "checkLink")}</a>}
                  {deal.recording?.sha256 && <span className="text-bank">{t(lang, "recordingOnFile")}</span>}
                </p>
              )}
            </section>
          )}
          <DealPage deal={deal} lang={lang} onAskBalance={onAskBalance} onPlay={onPlay} onNewQr={onNewQr} />
        </div>
      </div>
    </div>
  );
}

export function DealsScreen({ data, lang, reply, onAskBalance, onPlay, onNewQr }) {
  const [view, setView] = useState("cards");
  const [openId, setOpenId] = useState(null);
  const open = data?.deals.find((d) => d.id === openId) || null;
  const table = view === "table";
  return (
    <section aria-labelledby="deals-title">
      <h2 id="deals-title" className="poster mb-4 mt-6 flex items-baseline text-[38px]">
        {t(lang, "myDeals")}<span aria-hidden="true" className="stop" />
      </h2>
      {reply}
      {data && <RecordPanel record={data.record} lang={lang} deals={data.deals} />}
      {table ? (
        data && <DealsTable deals={data.deals} lang={lang} onOpen={(d) => setOpenId(d.id)} />
      ) : (
        <div className="grid gap-4">
          {data?.deals.map((deal) => (
            <DealPage key={deal.id} deal={deal} lang={lang} onAskBalance={onAskBalance} onPlay={onPlay} onNewQr={onNewQr} />
          ))}
        </div>
      )}
      {/* The floating switch: cards by default, a table on request. */}
      <div className="pointer-events-none sticky bottom-3 z-10 mt-4 flex justify-end">
        <button type="button" onClick={() => setView(table ? "cards" : "table")} aria-pressed={table}
          className="pointer-events-auto inline-flex min-h-tap items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white shadow-lift transition hover:bg-azure active:scale-95">
          {table ? <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" /> : <Table2 className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />}
          {t(lang, table ? "viewCards" : "viewTable")}
        </button>
      </div>
      {open && (
        <DealModal deal={open} lang={lang} onClose={() => setOpenId(null)}
          onAskBalance={(d) => { setOpenId(null); onAskBalance(d); }}
          onPlay={(d) => { setOpenId(null); onPlay(d); }}
          onNewQr={onNewQr && ((d) => { setOpenId(null); onNewQr(d); })} />
      )}
    </section>
  );
}
