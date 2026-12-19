// The home page's hero picture: a laptop, a phone and a pair of earbuds, composed in plain
// CSS/SVG (no 3D library, no images), with a soft pointer-driven tilt. It shows what Birbal does
// in one glance: the deal is heard, the real cost appears, and a whisper reaches the earbuds.
// Every size inside a screen is in `em`, and each screen is a container, so the mock-ups scale
// with the picture. Decorative: the whole thing is one labelled image for screen readers.

import { Check, Ear, Headphones, Play, ReceiptText } from "lucide-react";
import { useEffect, useRef } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Tilts its children in 3D toward the pointer. Touch screens and reduced motion get a still picture. */
function Tilt({ children, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced() || !window.matchMedia("(hover: hover)").matches) return undefined;
    let raf = 0;
    const set = (rx, ry) => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${rx}deg`); el.style.setProperty("--ry", `${ry}deg`);
    }); };
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height;
      set(Math.max(-1, Math.min(1, -y)) * 5, Math.max(-1, Math.min(1, x)) * 7);
    };
    const leave = () => set(0, 0);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); };
  }, []);
  return (
    <div ref={ref} className={className} style={{ perspective: "1800px" }}>
      <div className="[transform-style:preserve-3d] transition-transform duration-300 ease-out will-change-transform"
        style={{ transform: "rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))" }}>
        {children}
      </div>
    </div>
  );
}

/** Two big soft chevrons behind the picture, like the product shots they are modelled on. */
function Chevrons() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-6%] top-[2%] bottom-[6%]">
      <svg viewBox="0 0 1200 640" className="h-full w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="cv-coral" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C93C37" stopOpacity=".16" /><stop offset="1" stopColor="#C93C37" stopOpacity="0" /></linearGradient>
          <linearGradient id="cv-azure" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3358F4" stopOpacity=".16" /><stop offset="1" stopColor="#3358F4" stopOpacity="0" /></linearGradient>
        </defs>
        <path d="M0 60 L120 60 L270 320 L120 580 L0 580 L150 320Z" fill="url(#cv-coral)" />
        <path d="M1200 60 L1080 60 L930 320 L1080 580 L1200 580 L1050 320Z" fill="url(#cv-azure)" />
      </svg>
    </div>
  );
}

// --- the laptop's screen: the live coach ------------------------------------------------------------

function Bubble({ who, children, you = false }) {
  return (
    <div className={`flex flex-col ${you ? "items-end" : "items-start"}`}>
      <span className="text-[.62em] font-semibold text-ink-soft">{who}</span>
      <p className={`m-0 mt-[.25em] max-w-[88%] rounded-[.9em] px-[.9em] py-[.55em] text-[.86em] leading-snug ${you ? "rounded-br-[.25em] bg-azure text-white" : "rounded-bl-[.25em] bg-mist text-ink"}`}>{children}</p>
    </div>
  );
}

function LiveScreen() {
  return (
    <div className="flex h-full flex-col bg-paper text-ink" style={{ fontSize: "1.72cqw" }}>
      {/* top bar */}
      <div className="flex items-center gap-[1em] border-b border-rule bg-white px-[1.4em] py-[.85em]">
        <span className="poster text-[1.5em] leading-none">Birbal<span className="stop" /></span>
        <span className="rounded-full bg-mist px-[.9em] py-[.35em] text-[.72em] font-semibold text-ink-soft">Auto · Hinglish</span>
        <span className="ml-auto inline-flex items-center gap-[.5em] rounded-full border border-rule bg-white px-[.9em] py-[.35em] text-[.72em] font-semibold">
          <span className="h-[.65em] w-[.65em] rounded-full bg-bank" />Listening
        </span>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[10em_1fr_17em] gap-[1.1em] p-[1.1em]">
        {/* sidebar */}
        <div className="flex flex-col gap-[.35em]">
          {[[Ear, "Live coach", true], [ReceiptText, "My deals", false], [Play, "Demo", false]].map(([Icon, label, on]) => (
            <span key={label} className={`flex items-center gap-[.6em] rounded-[.8em] px-[.8em] py-[.65em] text-[.82em] font-semibold ${on ? "bg-white text-ink shadow-soft ring-1 ring-rule" : "text-ink-soft"}`}>
              <Icon size={15} strokeWidth={2.2} className={on ? "text-azure" : ""} />{label}
            </span>
          ))}
          <span className="mt-auto flex items-center gap-[.6em] rounded-[.8em] bg-bank/10 px-[.8em] py-[.65em] text-[.74em] font-semibold text-bank">
            <Headphones size={15} strokeWidth={2.2} />Earbuds on
          </span>
        </div>
        {/* conversation + whisper */}
        <div className="flex min-h-0 flex-col gap-[.8em]">
          <Bubble who="Lender">Bees hazaar le lo, teen rupaye sainkda.</Bubble>
          <Bubble who="You" you>Mahine ka?</Bubble>
          <Bubble who="Lender">Haan, mahine ka. Ek saal ke liye.</Bubble>
          <Bubble who="You" you>Theek hai, soch ke batata hoon.</Bubble>
          <div className="mt-auto rounded-[1.2em] border border-rule bg-white p-[1.1em] shadow-float">
            <p className="m-0 flex items-center gap-[.5em] text-[.62em] font-bold uppercase tracking-[.1em] text-azure"><span className="h-[.6em] w-[.6em] rounded-full bg-azure" />Whisper</p>
            <p className="m-0 mt-[.2em] flex items-baseline gap-[.4em]">
              <span className="poster text-[3.2em] leading-none text-sindoor">36%</span><span className="text-[.95em] font-semibold text-ink-soft">a year</span>
            </p>
            <div className="mt-[.7em] space-y-[.4em] text-[.68em] font-semibold text-ink-soft">
              <div className="flex items-center gap-[.7em]"><span className="w-[5.2em]">Their rate</span><span className="h-[.7em] flex-1 rounded-full bg-sindoor" /><span className="w-[2.6em] text-right text-ink">36%</span></div>
              <div className="flex items-center gap-[.7em]"><span className="w-[5.2em]">Bank</span><span className="h-[.7em] rounded-full bg-bank" style={{ width: "19%" }} /><span className="flex-1" /><span className="w-[2.6em] text-right text-ink">7%</span></div>
            </div>
            <p className="m-0 mt-[.9em] inline-block rounded-[.6em] bg-haldi px-[.8em] py-[.4em] text-[.82em] font-semibold">Bolo: 2 rupaye sainkda</p>
          </div>
        </div>
        {/* deal sheet */}
        <div className="flex flex-col rounded-[1.2em] border border-rule bg-white p-[1.1em] shadow-soft">
          <p className="m-0 text-[.62em] font-bold uppercase tracking-[.1em] text-ink-soft">Is deal mein</p>
          {[["Raqam", "₹20,000"], ["Byaaj", "3 per 100"], ["Muddat", "12 months"]].map(([k, v]) => (
            <div key={k} className="mt-[.8em] flex items-baseline justify-between border-b border-rule pb-[.7em] text-[.82em]">
              <span className="text-ink-soft">{k}</span><span className="font-semibold">{v}</span>
            </div>
          ))}
          {[["Interest", "₹7,200", "font-bold text-sindoor"], ["To repay", "₹27,200", "font-semibold"], ["Bank (7%)", "₹1,400", "font-semibold text-bank"]].map(([k, v, c]) => (
            <div key={k} className="mt-[.8em] flex items-baseline justify-between text-[.82em]">
              <span className="text-ink-soft">{k}</span><span className={c}>{v}</span>
            </div>
          ))}
          <span className="mt-auto inline-flex items-center justify-center gap-[.5em] rounded-full bg-ink px-[1em] py-[.7em] text-[.78em] font-semibold text-white">
            <ReceiptText size={14} strokeWidth={2.2} />Make receipt
          </span>
        </div>
      </div>
    </div>
  );
}

function Laptop({ className = "" }) {
  return (
    <div className={`keep-light ${className}`}>
      {/* lid */}
      <div className="rounded-[1.6cqw] bg-[#0B0E1D] p-[.9cqw] shadow-device">
        <div className="relative overflow-hidden rounded-[1cqw] bg-paper" style={{ containerType: "inline-size", aspectRatio: "16 / 10" }}>
          <LiveScreen />
          {/* a glint across the glass */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,.35)_0%,transparent_32%)]" />
        </div>
      </div>
      {/* base */}
      <div className="relative mx-auto h-[1.5cqw] w-[112%] -translate-x-[5.4%] rounded-b-[2cqw] rounded-t-[.4cqw] bg-gradient-to-b from-[#D9DEEC] to-[#AEB6CD] shadow-[0_18px_30px_-14px_rgba(20,24,43,.45)]">
        <span className="absolute left-1/2 top-0 h-[.55cqw] w-[14%] -translate-x-1/2 rounded-b-[.8cqw] bg-[#9AA3BD]" />
      </div>
    </div>
  );
}

// --- the phone: the whisper as it arrives --------------------------------------------------------------

function Phone({ className = "" }) {
  return (
    <div className={`keep-light ${className}`}>
      <div className="rounded-[15%/7%] bg-[#0B0E1D] p-[3.2%] shadow-device">
        <div className="relative overflow-hidden rounded-[13%/6%] bg-paper" style={{ containerType: "inline-size", aspectRatio: "9 / 19" }}>
          <div className="flex h-full flex-col items-center px-[7%] pb-[8%] pt-[8%] text-ink" style={{ fontSize: "6cqw" }}>
            <span aria-hidden="true" className="absolute left-1/2 top-[2.2%] h-[3.2%] w-[28%] -translate-x-1/2 rounded-full bg-[#0B0E1D]" />
            <span className="mt-[1.6em] inline-flex items-center gap-[.5em] rounded-full bg-ink px-[.9em] py-[.4em] text-[.7em] font-semibold text-white">
              <span className="flex h-[1.1em] items-end gap-[.18em]" aria-hidden="true">
                {[5, 9, 6, 11, 7].map((h, i) => <span key={i} className="lp-eq w-[.22em] rounded-full bg-haldi" style={{ height: `${h * 0.09}em`, animationDelay: `${-i * 160}ms` }} />)}
              </span>
              Sun raha hoon
            </span>
            <div className="mt-[1.2em] w-full rounded-[1.1em] border border-rule bg-white p-[1em] text-center shadow-float">
              <p className="m-0 text-[.62em] font-medium italic text-ink-soft">“teen rupaye sainkda”</p>
              <p className="poster m-0 mt-[.1em] text-[3.2em] leading-none text-sindoor">36%</p>
              <p className="m-0 text-[.78em] font-semibold text-ink-soft">saal ka</p>
              <p className="m-0 mt-[.7em] rounded-[.6em] bg-haldi px-[.5em] py-[.4em] text-[.7em] font-semibold">Bolo: 2 rupaye sainkda</p>
            </div>
            <div className="mt-[.9em] w-full rounded-[1em] border border-rule bg-white px-[.9em] py-[.7em] text-[.66em] shadow-soft">
              <p className="m-0 font-semibold text-ink-soft">Is deal mein</p>
              <p className="m-0 mt-[.2em] font-semibold">₹20,000 · 12 mahine</p>
            </div>
            <div className="mt-[.6em] w-full rounded-[1em] border border-rule bg-white px-[.9em] py-[.7em] text-[.66em] shadow-soft">
              <p className="m-0 font-semibold text-ink-soft">Bank ke 7% se</p>
              <div className="mt-[.5em] h-[.6em] w-full rounded-full bg-mist"><div className="h-full rounded-full bg-sindoor" style={{ width: "100%" }} /></div>
              <p className="m-0 mt-[.4em] font-semibold text-sindoor">5 guna</p>
            </div>
            <span className="relative mt-auto grid h-[3.4em] w-[3.4em] place-items-center rounded-full bg-azure text-white shadow-[0_10px_22px_-8px_rgba(51,88,244,.8)]">
              <Ear size={22} strokeWidth={2.2} />
              <span aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-azure/50 motion-safe:animate-ripple" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- the earbuds --------------------------------------------------------------------------------------

export function Earbud({ className = "" }) {
  return (
    <svg viewBox="0 0 220 300" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="eb-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".6" stopColor="#EEF1FA" /><stop offset="1" stopColor="#CBD2E6" /></linearGradient>
        <linearGradient id="eb-stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E3E8F5" /><stop offset=".5" stopColor="#FFFFFF" /><stop offset="1" stopColor="#C4CCE2" /></linearGradient>
      </defs>
      {[0, 1, 2].map((i) => (
        <path key={i} className="lp-ring" d="M44 70 A44 44 0 0 0 44 150" fill="none" stroke="#3358F4" strokeWidth="5" strokeLinecap="round" style={{ animationDelay: `${i * 0.9}s` }} />
      ))}
      <rect x="104" y="108" width="44" height="170" rx="22" fill="url(#eb-stem)" />
      <path d="M70 34 C128 18 182 52 178 112 C175 156 140 178 106 172 C70 166 50 138 52 98 C53 70 58 44 70 34Z" fill="url(#eb-body)" />
      <ellipse cx="64" cy="112" rx="15" ry="26" fill="#B8C1DB" />
      <ellipse cx="62" cy="112" rx="6" ry="14" fill="#5B6280" />
      <path d="M96 48 C122 44 150 60 156 92" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".9" />
      <circle cx="150" cy="140" r="5" fill="#16825A" />
    </svg>
  );
}

/** Two earbuds side by side (the right one mirrored), for the dark earbuds section. */
export function EarbudPair({ className = "" }) {
  return (
    <div className={`flex items-end justify-center gap-[6%] ${className}`} role="img" aria-label="A pair of wireless earbuds">
      <Earbud className="lp-float w-[42%] -scale-x-100 drop-shadow-[0_28px_30px_rgba(0,0,0,.45)]" />
      <Earbud className="lp-float w-[42%] translate-y-[8%] drop-shadow-[0_28px_30px_rgba(0,0,0,.45)]" />
    </div>
  );
}

export function Chip({ icon: Icon, tone = "azure", children, className = "", style }) {
  const tones = { azure: "bg-azure text-white", bank: "bg-bank/10 text-bank", ink: "bg-ink text-white" };
  return (
    <span style={style} className={`glass inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-[13px] font-semibold text-ink ${className}`}>
      <span className={`grid h-7 w-7 place-items-center rounded-full ${tones[tone]}`}><Icon size={15} strokeWidth={2.4} aria-hidden="true" /></span>
      {children}
    </span>
  );
}

// --- the whole picture ------------------------------------------------------------------------------------

export function Showcase({ className = "" }) {
  return (
    <figure role="img" aria-label="Birbal on a laptop and a phone: a moneylender says teen rupaye sainkda, and Birbal shows 36% a year and whispers it into the earbuds."
      className={`relative mx-auto m-0 w-full max-w-[1120px] ${className}`}>
      <Chevrons />
      <Tilt>
        <div className="relative pb-[9%] pr-[0%] [transform-style:preserve-3d]" style={{ containerType: "inline-size" }}>
          <div className="w-[88%] [transform:translateZ(0)] lg:ml-[3%] lg:w-[76%]">
            <Laptop />
          </div>
          <Phone className="absolute bottom-[-1%] right-[0%] w-[27%] min-w-[84px] lg:w-[19%] [transform:translateZ(70px)]" />
          {/* The earbud is the hero of the picture: big, in front, with the whisper coming out of it. */}
          <div className="absolute bottom-[1%] left-[-4%] w-[24%] min-w-[78px] [transform:translateZ(110px)] lg:left-[-3%] lg:w-[17%]">
            <Earbud className="lp-float w-full drop-shadow-[0_28px_26px_rgba(20,24,43,.32)]" />
          </div>
          <Chip icon={Ear} className="absolute bottom-[40%] left-[1%] hidden [transform:translateZ(130px)] lg:inline-flex">“Yeh saal ka 36% hai.”</Chip>
          <Chip icon={Headphones} tone="ink" className="absolute bottom-[5%] left-[15%] hidden [transform:translateZ(120px)] lg:inline-flex">Only you hear this</Chip>
          <Chip icon={Check} tone="bank" className="absolute right-[24%] top-[-4%] hidden [transform:translateZ(90px)] lg:inline-flex">Receipt signed by both</Chip>
        </div>
      </Tilt>
    </figure>
  );
}
