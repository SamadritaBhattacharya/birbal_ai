// The home page. "Try our product" goes to the app at #/app (see main.jsx).
// Look: the pitch deck's poster (cream grid paper, navy condensed type, rust full stop,
// haldi bars), built from shadcn-style surfaces and Aceternity-style effects in plain
// React + Tailwind + CSS, so no extra dependency.

import {
  ArrowRight, Calculator, Cctv, Moon, Sun, Check, CircleHelp, Ear, GraduationCap, Globe, Headphones, Languages, Lock, Mic, ReceiptText, Rotate3d, Scale,
  MoveHorizontal, PhoneCall, Scissors, Siren, Smartphone, Wheat,
  ShieldCheck, WifiOff,
} from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";

import { BirbalAvatar } from "./components/BirbalAvatar.jsx";
import { ContainerScroll, FlipWords, GridBackground, Spotlight } from "./components/Aceternity.jsx";
import { Chip, Earbud, EarbudPair, Showcase } from "./components/Showcase.jsx";

const loadScene = () => import("./components/EarbudScene.jsx");
const EarbudScene = lazy(loadScene);
if (typeof window !== "undefined") window.setTimeout(loadScene, 0); // fetch the chunk while the opening screen plays; the scene itself mounts after it
import { Badge, ButtonLink, Card, cn } from "./components/ui.jsx";

const APP = "#/app";
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- small building blocks -------------------------------------------------------------------

/** Fades and lifts into view once. */
function Reveal({ children, delay = 0, className = "", as: Tag = "div" }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !("IntersectionObserver" in window)) { el?.classList.add("is-in"); return undefined; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add("is-in"); io.disconnect(); }
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} style={{ "--d": `${delay}ms` }} className={`lp-reveal ${className}`}>{children}</Tag>;
}

/** A card whose edge lights up under the cursor. */
function SpotCard({ children, className = "", dark = false }) {
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return <div onMouseMove={move} className={`lp-spot ${dark ? "lp-spot-dark" : ""} ${className}`}>{children}</div>;
}

/** Primary call to action with a travelling haldi-to-rust border. */
function MovingButton({ children, large = false, light = false }) {
  return (
    <a href={APP} className="group lp-moving-border inline-flex rounded-full p-[2px] shadow-lift">
      <span className={`inline-flex items-center gap-3 rounded-full font-body font-semibold transition-colors duration-200 ${large ? "min-h-[52px] px-8 text-[16px]" : "min-h-tap px-7 text-[16px]"} ${light ? "bg-paper text-ink group-hover:bg-haldi" : "bg-ink text-paper group-hover:bg-ledger dark:!bg-[#EEF1FA] dark:!text-[#0B0F1E] dark:group-hover:!bg-haldi"}`}>
        {children}
        <ArrowRight size={large ? 22 : 18} strokeWidth={2.4} className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
      </span>
    </a>
  );
}

function Eyebrow({ n, children, light = false }) {
  return (
    <p className={`label mb-6 flex items-center gap-3 ${light ? "!text-haldi" : "!text-sindoor"}`}>
      <span className="inline-block h-[2px] w-8 bg-current" aria-hidden="true" />{n} · {children}
    </p>
  );
}

const Wordmark = ({ className = "text-[23px]" }) => (
  <span className={`poster inline-flex items-end leading-none ${className}`}>Birbal<span className="stop mb-[0.08em]" /></span>
);

// --- navigation --------------------------------------------------------------------------------

const NAV = [["#idea", "The idea"], ["#earbuds", "Earbuds"], ["#language", "Auto language"], ["#languages", "Languages"], ["#how", "How it works"], ["#trust", "Trust"]];

function Nav({ dark, onToggle }) {
  const [solid, setSolid] = useState(false); // past the hero: the white pill, with the button
  const [lifted, setLifted] = useState(false); // scrolling inside the hero: just a light blur
  useEffect(() => {
    const on = () => {
      const hero = document.getElementById("hero");
      // The hero is now taller than one screen, so the bar turns into the floating pill once the first screen has scrolled by.
      const end = Math.min(hero ? hero.offsetHeight : window.innerHeight, window.innerHeight) - 96;
      setLifted(window.scrollY > 24);
      setSolid(window.scrollY > end);
    };
    on(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  // At the top: a transparent full-width bar. Past the hero: it narrows into a white floating pill and
  // "Try our product" joins it (the hero has its own button until then).
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex justify-center">
      <div
        style={{ maxWidth: solid ? 1100 : "100%", marginTop: solid ? 12 : 0, ...(solid ? {} : { paddingLeft: "clamp(20px, 3vw, 56px)", paddingRight: "clamp(12px, 3vw, 56px)" }) }}
        className={`flex w-full items-center justify-between gap-3 py-2 pr-2 transition-[max-width,margin,border-radius,background-color,box-shadow,padding] duration-500 ease-out ${solid
          ? "mx-3 rounded-full border border-rule bg-card/90 pl-5 shadow-float backdrop-blur-xl lg:pl-8"
          : `rounded-none border-b bg-transparent ${lifted ? "border-rule/60 backdrop-blur-md" : "border-transparent"}`}`}>
        <a href="#top" aria-label="Birbal, back to top" className="text-ink"><Wordmark /></a>
        <div className={solid ? "contents" : "flex items-center gap-3 lg:gap-6"}>
          <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">
            {NAV.map(([href, label]) => (
              <a key={href} href={href} className="rounded-full px-4 py-2 text-[15px] font-semibold text-ink-soft transition-colors duration-300 hover:bg-ink/5 hover:text-ink">{label}</a>
            ))}
          </nav>
          <button type="button" onClick={onToggle} aria-pressed={dark} aria-label={dark ? "Switch to the light theme" : "Switch to the dark theme"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-rule bg-white/70 text-ink transition-all duration-300 hover:-translate-y-0.5 hover:border-azure/40">
            {dark ? <Sun size={18} strokeWidth={2.2} aria-hidden="true" /> : <Moon size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
          {solid && (
            <a href={APP} className="btn lp-pop !min-h-[44px] border-2 border-ink bg-ink text-paper transition-colors duration-300 hover:border-ledger hover:bg-ledger dark:!border-[#EEF1FA] dark:!bg-[#EEF1FA] dark:!text-[#0B0F1E]">
              Try our product <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </header>
  );
}

// --- scroll helpers ----------------------------------------------------------------------------

/** 0 to 1 as an element scrolls through the viewport; used by the scroll-driven pieces. */
function useScrollProgress(ref) {
  const [p, setP] = useState(0);
  useEffect(() => {
    if (reducedMotion()) { setP(1); return undefined; }
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current; if (!el) return;
        const r = el.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        setP(Math.min(1, Math.max(0, total > 0 ? -r.top / total : 0)));
      });
    };
    on(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [ref]);
  return p;
}

/** Counts up to a number the first time it scrolls into view. */
function CountUp({ to, suffix = "", prefix = "" }) {
  const ref = useRef(null);
  const [v, setV] = useState(reducedMotion() ? to : 0);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !("IntersectionObserver" in window)) { setV(to); return undefined; }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / 1400);
        setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref}>{prefix}{v}{suffix}</span>;
}

function ScrollBar() {
  return <div id="lp-progress" aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left scale-x-0 bg-gradient-to-r from-haldi to-sindoor" />;
}

// --- hero --------------------------------------------------------------------------------------

const PHRASES = [
  "teen rupaye sainkda", "মাসে দুই টাকা সুদ", "बीस हज़ार, महीने का तीन रुपये सैकड़ा", "three percent a month", "deal pakki",
  "কত বাকি আছে?", "kitna baaki hai?", "रसीद सुनाओ", "mahine ka ya saal ka?", "receipt sunao",
];

/** The 3D earbuds (three.js, loaded only here), with a flat picture while it loads or if WebGL is missing. */
function HeroStage({ ready }) {
  const [flat, setFlat] = useState(false);
  const fail = useCallback(() => setFlat(true), []);
  const still = (
    <div className="grid h-full place-items-center"><Earbud className="lp-float h-[70%] drop-shadow-[0_28px_26px_rgba(20,24,43,.25)]" /></div>
  );
  return (
    <div className="absolute inset-0">
      <div aria-hidden="true" className="lp-orb-in absolute bottom-[4%] left-1/2 aspect-square h-[76%] -translate-x-1/2 rounded-full bg-gradient-to-b from-white via-[#EEF6F7] to-[#D5DBEE] shadow-[0_50px_110px_-44px_rgba(20,24,43,.28),inset_0_2px_0_#fff] dark:from-[#3A3D45] dark:via-[#2E3036] dark:to-[#24262B] dark:shadow-[0_40px_90px_-30px_rgba(0,0,0,.55),inset_0_2px_0_rgba(255,255,255,.10)]" />
      <div role="img" aria-label="A pair of white wireless earbuds floating in front of soft rings. Drag to turn them." className="absolute inset-0">
        {flat || !ready ? still : <Suspense fallback={still}><EarbudScene className="h-full w-full" onFail={fail} /></Suspense>}
        {!flat && ready && <p className="pointer-events-none absolute bottom-[3%] left-1/2 m-0 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[11px] font-semibold tracking-wide text-ink-soft shadow-edge backdrop-blur dark:bg-white/10 dark:text-white/70"><MoveHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />Drag to turn</p>}
      </div>
    </div>
  );
}

const bento = "relative overflow-hidden rounded-[28px] border border-white/80 shadow-float";

const inr = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const BANK_RATE = 7; // a year; the Kisan Credit Card rate, the same reference the app's calculator uses

/** "Try the maths": a worked example with its formula shown. It plays once on load, then you can drag it. */
function HeroMaths() {
  const [rate, setRate] = useState(1);
  const touched = useRef(false);
  useEffect(() => {
    if (reducedMotion()) { setRate(3); return undefined; }
    let raf = 0; const t0 = performance.now() + 1100;
    const tick = (now) => {
      if (touched.current) return;
      const k = Math.min(1, Math.max(0, (now - t0) / 1700));
      setRate(Math.round((1 + 2 * (1 - Math.pow(1 - k, 3))) * 10) / 10);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const principal = 20000, months = 12;
  const interest = (principal * rate * months) / 100, annual = rate * 12;
  return (
    <div className="p-3">
      <div className="flex items-center justify-between">
        <p className="label !text-[10px] text-azure">Try the maths</p>
        <span className="rounded-full bg-white/70 px-2 py-0.5 text-[9.5px] font-semibold text-ink-soft">Example loan</span>
      </div>
      <p className="mt-2 text-[10.5px] leading-snug text-ink-soft">{inr(principal)} for {months} months, at <strong className="text-ink">{rate.toFixed(1).replace(".0", "")} rupaye sainkda</strong> a month</p>
      <input type="range" min="1" max="5" step="0.5" value={rate} aria-label="Interest per hundred rupees, per month"
        onChange={(e) => { touched.current = true; setRate(+e.target.value); }}
        className="mt-1.5 h-1.5 w-full cursor-pointer accent-azure" />
      <div className="mt-2 flex items-end gap-2">
        <p className="poster text-[clamp(26px,min(2.5vw,4.6vh),36px)] font-normal leading-none tracking-[-0.045em] text-sindoor tabular-nums">{annual % 1 ? annual.toFixed(1) : annual}%</p>
        <p className="pb-0.5 text-[11px] font-semibold text-ink-soft">a year</p>
      </div>
      <p className="mt-1.5 rounded-lg bg-white/70 px-2 py-1 text-[10px] font-semibold tabular-nums text-ink">{inr(principal)} × {rate}% × {months} = <span className="text-sindoor">{inr(interest)}</span> interest</p>
      <div className="mt-2 space-y-1 text-[9.5px] font-semibold text-ink-soft">
        {[["Their rate", annual, "bg-sindoor"], ["Bank (Kisan card)", BANK_RATE, "bg-bank"]].map(([name, v, c]) => (
          <div key={name} className="flex items-center gap-2"><span className="w-[88px] shrink-0 whitespace-nowrap">{name}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-white/70"><span className={cn("block h-full rounded-full transition-[width] duration-300", c)} style={{ width: `${Math.min(100, (v / 60) * 100)}%` }} /></span><span className="w-9 text-right tabular-nums text-ink">{v % 1 ? v.toFixed(1) : v}%</span></div>
        ))}
      </div>
    </div>
  );
}

const LANG_DEMO = [
  ["teen rupaye sainkda", "Hinglish"],
  ["মাসে দুই টাকা সুদ", "বাংলা · Bengali"],
  ["बीस हज़ार, महीने का तीन रुपये सैकड़ा", "हिन्दी · Hindi"],
  ["three percent a month", "English"],
];

/** Auto language detection, shown live: a phrase is "heard" letter by letter, then its language is named. */
function HeroLang() {
  const [i, setI] = useState(0);
  const [n, setN] = useState(reducedMotion() ? 99 : 0);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    let t = 0;
    const phrase = LANG_DEMO[i][0];
    const step = () => {
      setN((c) => {
        if (c < phrase.length) { t = setTimeout(step, 55); return c + 1; }
        t = setTimeout(() => { setN(0); setI((k) => (k + 1) % LANG_DEMO.length); }, 1900);
        return c;
      });
    };
    t = setTimeout(step, 400);
    return () => clearTimeout(t);
  }, [i]);
  const [phrase, name] = LANG_DEMO[i];
  const done = n >= phrase.length;
  return (
    <div className="p-3">
      <div className="flex items-center justify-between">
        <p className="label !text-[10px] inline-flex items-center gap-1.5 text-azure"><Globe size={13} aria-hidden="true" />Auto language</p>
        <span className="inline-flex items-center gap-1.5 text-[9.5px] font-semibold text-ink-soft"><span className="lp-rec h-1.5 w-1.5 rounded-full bg-sindoor" />live</span>
      </div>
      <p className="mt-1 min-h-[18px] text-[12.5px] font-semibold leading-snug text-ink" aria-live="off">“{phrase.slice(0, n)}<span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-azure/70" />”</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        {LANG_DEMO.map(([, l], k) => (
          <span key={l} className={cn("rounded-full px-2 py-0.5 text-[9.5px] font-bold transition-colors duration-300", k === i && done ? "bg-azure text-white" : "bg-white/70 text-ink-soft")}>{l.split(" · ")[0]}</span>
        ))}
      </div>
    </div>
  );
}

/** Sets --p (0 to 1) on the hero as it scrolls out, so its layers can drift at different speeds. */
function useHeroScroll(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return undefined;
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; el.style.setProperty("--p", Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.9))).toFixed(3)); });
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [ref]);
}

const glass = "rounded-[18px] border border-white/70 bg-white/50 shadow-[0_24px_70px_-24px_rgba(51,88,244,.4),inset_0_1px_0_rgba(255,255,255,.95)] backdrop-blur-2xl";

/** The mini spoken receipt drawn in plain markup (the sample deal from the demos). */
function MiniReceipt() {
  return (
    <div className="mx-auto w-[82%] rounded-2xl border border-rule bg-white p-3.5 shadow-lift">
      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em] text-ink-soft"><span className="whitespace-nowrap">Rasid v1</span><span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-bank/10 px-2 py-0.5 text-[10px] text-bank"><Check size={11} strokeWidth={3} aria-hidden="true" />Dono ne sign kiya</span></div>
      {[["Raqam", "₹20,000"], ["Byaaj", "2 rupaye sainkda"], ["Muddat", "10 mahine"]].map(([k, v]) => (
        <div key={k} className="mt-2 flex items-baseline justify-between border-b border-dashed border-rule pb-1.5 text-[13px]"><span className="text-ink-soft">{k}</span><span className="font-semibold text-ink">{v}</span></div>
      ))}
    </div>
  );
}

function FeatureIcon({ kind }) {
  const rings = kind === "tap" ? [0, 0.22] : kind === "phone" ? [0, 0.5] : [0, 0.9];
  const Icon = { bud: Headphones, tap: Ear, phone: PhoneCall, lock: Lock }[kind];
  return (
    <span className="relative grid h-11 w-11 flex-none place-items-center">
      {rings.map((d) => <span key={d} aria-hidden="true" className={cn("absolute inset-0 rounded-xl border-2", kind === "lock" ? "border-bank/60" : "border-azure/60", kind === "tap" ? "lp-dtap" : "lp-softring")} style={{ animationDelay: `${d}s` }} />)}
      <span className={cn("relative grid h-11 w-11 place-items-center rounded-xl bg-ink text-white shadow-edge-ink", kind === "phone" && "lp-wiggle", kind === "bud" && "lp-nod")}><Icon size={19} strokeWidth={2.2} aria-hidden="true" /></span>
    </span>
  );
}

function Hero({ ready }) {
  const heroRef = useRef(null);
  useHeroScroll(heroRef);
  const buds = [
    ["bud", "Private in your earbud", "Only the borrower hears the cost."],
    ["tap", "Double-tap to start", "No phone held up mid-deal."],
    ["phone", "Works on a phone call", "Optional: Birbal rings you. No app."],
    ["lock", "No audio saved", "Terms and payments only."],
  ];
  return (
    <section id="hero" ref={heroRef} className="relative overflow-hidden pt-[76px] lg:pt-[84px]">
      <GridBackground />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 dark:hidden [background:radial-gradient(52%_46%_at_88%_6%,rgba(247,198,91,.16),transparent_70%),radial-gradient(46%_44%_at_6%_2%,rgba(201,60,55,.06),transparent_70%),linear-gradient(180deg,#F8F9FC,#F3F5F9_70%,#F5F7FB)]" />
      <Spotlight className="inset-0 hidden" />
      <div className="relative mx-auto grid max-w-[1360px] gap-5 px-5 lg:h-[clamp(560px,calc(100svh-92px),880px)] lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-6 lg:px-8">
        {/* row one is a flex row: the headline column, then the earbuds with the cards floating on them */}
        <div className="flex flex-col gap-5 lg:col-span-12 lg:row-start-1 lg:min-h-0 lg:flex-row lg:items-stretch lg:gap-0">
        {/* the headline, free on the page */}
        <div className="relative z-10 flex flex-col justify-center lg:w-[46%] lg:flex-none lg:pr-4 [transform:translateY(calc(var(--p,0)*-46px))] [opacity:calc(1-var(--p,0)*0.9)]">
          <div className="lp-pop flex w-fit items-center gap-2 rounded-full border border-azure/20 bg-white/70 py-1.5 pl-2.5 pr-4 text-[13px] font-semibold text-ink-soft shadow-edge backdrop-blur">
            <span className="lp-rec h-2 w-2 rounded-full bg-sindoor" />The fear of being heard keeps a deal honest
          </div>
          <h1 className="poster mt-5 max-w-[11ch] text-[clamp(42px,11vw,64px)] font-normal leading-[1] tracking-[-0.05em] text-ink lg:mt-[clamp(14px,3vh,30px)] lg:max-w-[12ch] lg:text-[clamp(42px,min(5vw,8.2vh),88px)]">
            <span className="lp-mask [text-wrap:balance]"><span>A whisper in your ear before <span className="bg-gradient-to-b from-[#3A4573] to-[#7C8DD0] dark:from-[#A7ABB8] dark:to-[#E4E6EC] bg-clip-text text-transparent">you say </span><FlipWords words={["haan", "yes", "हाँ", "হ্যাঁ"]} className="bg-gradient-to-r from-azure to-sindoor bg-clip-text text-transparent" /><span className="text-[#7C8DD0]">.</span></span></span>
          </h1>
          <p className="mt-4 max-w-[27rem] text-[clamp(15px,1.3vw,18px)] leading-relaxed text-ink-soft lg:mt-[clamp(10px,2.4vh,22px)] [@media(max-height:720px)]:hidden">
            Birbal hears your loan deal in the language you speak and <strong className="font-semibold text-ink">whispers the real cost into your earbuds</strong>, before you say yes.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 lg:mt-[clamp(12px,3vh,28px)]">
            <MovingButton large>Try Birbal</MovingButton>
            <ButtonLink href="#idea" variant="ghost" size="lg" className="!px-5">Why it works <ArrowRight size={18} className="rotate-90" aria-hidden="true" /></ButtonLink>
          </div>
        </div>

        {/* the 3D earbuds; the glass cards float on them */}
        <div className="relative z-0 -mx-5 lg:mx-0 lg:min-w-0 lg:flex-1 [transform:translateY(calc(var(--p,0)*-26px))]">
          <div className="relative h-[380px] lg:absolute lg:inset-y-0 lg:left-0 lg:right-[21%] lg:h-auto">
          <HeroStage ready={ready} />
          <span aria-hidden="true" className="lp-float pointer-events-none bottom-[19%] left-[8%] absolute hidden h-[74px] w-[74px] flex-col items-center justify-center rounded-full border border-white/80 bg-white/75 text-center shadow-[0_14px_34px_-14px_rgba(20,24,43,.35)] backdrop-blur-xl lg:flex" style={{ animationDelay: "-1.2s" }}><Smartphone size={16} strokeWidth={2.2} className="text-azure" /><span className="mt-0.5 text-[11px] font-bold leading-none text-ink">No app</span><span className="text-[9px] font-semibold leading-tight text-ink-soft">just open</span></span>
          <span aria-hidden="true" className="lp-float pointer-events-none bottom-[8%] right-[8%] absolute hidden h-[74px] w-[74px] flex-col items-center justify-center rounded-full border border-white/80 bg-white/75 text-center shadow-[0_14px_34px_-14px_rgba(20,24,43,.35)] backdrop-blur-xl lg:flex" style={{ animationDelay: "-2.6s" }}><Globe size={16} strokeWidth={2.2} className="text-bank" /><span className="mt-0.5 text-[11px] font-bold leading-none text-ink">For all</span><span className="text-[8px] font-semibold leading-tight text-ink-soft">Indian languages</span></span>
          <span aria-hidden="true" className="lp-float pointer-events-none top-[4%] right-[12%] absolute hidden h-[74px] w-[74px] flex-col items-center justify-center rounded-full border border-white/80 bg-white/75 text-center shadow-[0_14px_34px_-14px_rgba(20,24,43,.35)] backdrop-blur-xl lg:flex" style={{ animationDelay: "-3.4s" }}><Headphones size={16} strokeWidth={2.2} className="text-sindoor" /><span className="mt-0.5 text-[11px] font-bold leading-none text-ink">No screen</span><span className="text-[9px] font-semibold leading-tight text-ink-soft">earbud only</span></span>
          <Chip icon={Ear} className="lp-float pointer-events-none absolute left-[6%] top-[12%] hidden lg:inline-flex" style={{ "--r": "0deg" }}>“Yeh saal ka 36% hai.”</Chip>
          </div>

        {/* glass cards, floating on the earbuds */}
        <div className="relative z-10 flex flex-col gap-3 px-5 lg:absolute lg:right-0 lg:top-1/2 lg:w-[clamp(196px,17.5vw,236px)] lg:-translate-y-1/2 lg:gap-3 lg:px-0">
          <div className="[transform:translateY(calc(var(--p,0)*-70px))]"><div className="lp-card-in" style={{ "--d": "0.55s" }}>
            <div className={cn(glass, "lp-float")} style={{ animationDelay: "-1s" }}><HeroMaths /></div>
          </div></div>
          <div className="[transform:translateY(calc(var(--p,0)*-52px))]"><div className="lp-card-in" style={{ "--d": "0.7s" }}>
            <div className={cn(glass, "lp-float")} style={{ animationDelay: "-2.2s" }}><HeroLang /></div>
          </div></div>
        </div>
        </div>
        </div>

        {/* a plain strip, no boxes */}
        <div className="relative z-10 flex flex-wrap items-center gap-x-10 gap-y-3 border-t border-ink/10 pt-4 pb-1 lg:col-span-12 lg:row-start-2 [opacity:calc(1-var(--p,0)*1.4)]">
          {[[<CountUp key="a" to={36} suffix="%" />, "a year: what “teen rupaye sainkda” really is"], [<CountUp key="b" to={0} />, "audio saved on our server"], [<span key="c">&lt;<CountUp to={2} />s</span>, "to whisper (our target)"]].map(([n, t], i) => (
            <p key={i} className="flex items-baseline gap-2.5"><span className="poster text-[clamp(24px,2.4vw,34px)] font-normal tracking-[-0.04em] tabular-nums">{n}</span><span className="max-w-[16rem] text-[13px] leading-snug text-ink-soft">{t}</span></p>
          ))}
          <a href="#idea" className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-bold text-ink underline decoration-azure decoration-2 underline-offset-4">Discover the idea <ArrowRight size={14} className="rotate-90 lp-nod" aria-hidden="true" /></a>
        </div>
      </div>

      <ul className="relative mx-auto mt-8 grid max-w-[1120px] gap-3 px-5 text-left min-[600px]:grid-cols-2 lg:mt-10 lg:grid-cols-4 lg:gap-4 lg:px-10" aria-label="Features">
        {buds.map(([kind, title, line], i) => (
          <li key={title}>
            <Reveal delay={i * 110} className="h-full">
              <div className="lp-sheen glass group flex h-full items-start gap-3.5 rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1 hover:border-azure/30 hover:shadow-lift">
                <FeatureIcon kind={kind} />
                <span><span className="block text-[15px] font-semibold leading-tight">{title}</span><span className="mt-0.5 block text-[13px] leading-snug text-ink-soft">{line}</span></span>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>

      <ContainerScroll className="mt-10 px-5 lg:mt-8 lg:px-10">
        <Showcase />
      </ContainerScroll>

      <div className="lp-marquee-wrap mt-6 overflow-hidden border-y border-rule bg-white py-3.5" aria-label="Phrases Birbal understands">
        <div className="lp-marquee" aria-hidden="true">
          {[...PHRASES, ...PHRASES].map((p, i) => (
            <span key={i} className="flex items-center gap-8 pr-8 text-[19px] font-medium text-ink-soft">{p}<span className="inline-block h-1.5 w-1.5 rounded-full bg-azure/60" /></span>
          ))}
        </div>
      </div>
    </section>
  );
}

// --- manifesto: words light up as you scroll ------------------------------------------------------

const MANIFESTO = [
  ["Birbal", 0], ["is", 0], ["named", 0], ["for", 0], ["Akbar’s", 0], ["wittiest", 0], ["courtier.", 0],
  ["Now", 0], ["he", 0], ["sits", 0], ["in", 0], ["your", 0], ["ear:", 1], ["he", 0], ["hears", 0], ["the", 0], ["deal", 0], ["in", 0], ["your", 0], ["language,", 0],
  ["does", 0], ["the", 0], ["maths", 0], ["in", 0], ["fixed", 0], ["code,", 0], ["and", 0], ["whispers", 0], ["the", 0], ["real", 1], ["cost", 1], ["before", 0], ["you", 0], ["say", 0], ["haan.", 2],
];

function Manifesto() {
  const ref = useRef(null);
  const p = useScrollProgress(ref);
  const lit = p * 1.25 * MANIFESTO.length;
  return (
    <section ref={ref} aria-label="What Birbal is" className="relative h-[180vh]">
      <div className="sticky top-0 flex h-screen items-center">
        <div className="mx-auto max-w-[1100px] px-5 lg:px-10">
          <p className="label mb-6 !text-sindoor">Who is Birbal</p>
          <p className="font-serif text-[clamp(29px,4.8vw,63px)] leading-[1.08] text-ink">
            {MANIFESTO.map(([w, k], i) => {
              const on = lit > i;
              const color = !on ? "var(--mf-off)" : k === 2 || k === 1 ? "var(--mf-hot)" : "var(--mf-on)";
              return <span key={i} className={`transition-colors duration-300 ${k === 1 || k === 2 ? "italic" : ""}`} style={{ color }}>{w} </span>;
            })}
          </p>
        </div>
      </div>
    </section>
  );
}

// --- numbers ---------------------------------------------------------------------------------------------

const GLYPHS = ["अ", "অ", "A", "த", "తె", "ગ", "अ"];

/** A small animated picture for each number; the drawing starts when the card scrolls into view. */
function StatVisual({ kind }) {
  if (kind === "ring") {
    return (
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill="none" stroke="#E3E7F1" strokeWidth="7" />
        <circle cx="32" cy="32" r="26" fill="none" stroke="#C93C37" strokeWidth="7" strokeLinecap="round" className="lp-draw" style={{ "--len": 163, "--to": 163 * 0.64, strokeDasharray: 163 }} />
      </svg>
    );
  }
  if (kind === "glyphs") {
    return (
      <span className="block h-[52px] w-[52px] overflow-hidden rounded-2xl bg-mist" aria-hidden="true">
        <span className="lp-glyphs block" style={{ fontFamily: '"Baloo 2","Baloo Da 2",sans-serif' }}>
          {GLYPHS.map((g, i) => <span key={i} className="grid h-[52px] w-[52px] place-items-center text-[26px] font-semibold text-ink">{g}</span>)}
        </span>
      </span>
    );
  }
  if (kind === "flat") {
    return (
      <span className="flex h-16 w-16 items-center gap-[3px] [mask-image:linear-gradient(90deg,#000_20%,transparent)]" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => <span key={i} className="lp-eq w-[3px] rounded-full bg-ink/40" style={{ height: `${10 + ((i * 5) % 20)}px`, animationDelay: `${-i * 110}ms` }} />)}
      </span>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="none" stroke="#E3E7F1" strokeWidth="7" />
      <circle cx="32" cy="32" r="26" fill="none" stroke="#3358F4" strokeWidth="7" strokeLinecap="round" className="lp-draw-loop" style={{ "--len": 163, strokeDasharray: 163 }} />
    </svg>
  );
}

function Stats() {
  const items = [
    ["ring", <CountUp key="a" to={36} suffix="%" />, "a year", "what “teen rupaye sainkda” really is"],
    ["glyphs", <CountUp key="b" to={12} />, "languages", "four with no key, eight with an AI key"],
    ["flat", <CountUp key="c" to={0} />, "audio saved", "terms and payments only, never recordings"],
    ["clock", <span key="d">&lt;<CountUp to={2} />s</span>, "to whisper", "our target from end of phrase to first words"],
  ];
  return (
    <section aria-label="Birbal in numbers" className="mx-auto max-w-[1360px] px-5 pb-10 lg:px-10">
      <div className="grid gap-px overflow-hidden rounded-3xl border border-rule bg-rule shadow-float min-[600px]:grid-cols-2 lg:grid-cols-4">
        {items.map(([kind, n, t, d], i) => (
          <Reveal key={t} delay={i * 120} className="group relative bg-card p-6 transition-colors duration-300 hover:bg-mist/50">
            <span className="absolute right-5 top-5 opacity-90 transition-transform duration-500 group-hover:scale-110"><StatVisual kind={kind} /></span>
            <p className="poster text-[clamp(48px,5.5vw,70px)] leading-[.9] text-ink">{n}</p>
            <p className="mt-2 text-[16px] font-semibold text-sindoor">{t}</p>
            <p className="mt-1 max-w-[16rem] text-[14px] leading-snug text-ink-soft">{d}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// --- the earbuds: the left panel stays put, and changes with each step you scroll to ------------------

const STEPS = [
  ["01", "The lender speaks", "“Bees hazaar, teen rupaye sainkda.”", "Birbal listens only after you press start. It hears the amount, the rate and the period, and asks when one is missing."],
  ["02", "Birbal does the maths", "3 per ₹100 a month, over 12 months, is 36% a year.", "Fixed, tested code does every figure. An AI model may read the words, but it never works out or says a number."],
  ["03", "A whisper reaches only you", "“Yeh saal ka 36% hai. Bolo: 2 rupaye sainkda.”", "Spoken quietly in your language through your earbuds, with a fair line to say back. Never accept or reject."],
];

// --- the idea: the fear of being heard ---------------------------------------------------------------

const IDEA_ROWS = [
  ["The sign says", "“You are on camera.”", "Birbal says aloud: “Main yeh deal record kar raha hoon.”"],
  ["What deters", "The chance of being seen and caught", "The chance of being heard and checked"],
  ["What it stops", "The act", "The vague, hidden or changing number"],
  ["Afterwards", "Footage", "A spoken receipt and its fingerprint"],
];

/** The top panel of an idea card: a small animated picture. */
function IdeaVisual({ kind }) {
  if (kind === "camera") {
    return (
      <div className="keep-light relative h-full overflow-hidden bg-gradient-to-b from-[#C9D1E4] to-[#E9ECF5]">
        <svg aria-hidden="true" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="ivCone" x1="0" x2="1"><stop offset="0" stopColor="#C93C37" stopOpacity=".32" /><stop offset="1" stopColor="#C93C37" stopOpacity="0" /></linearGradient>
            <linearGradient id="ivWall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#DCE1EE" /><stop offset="1" stopColor="#CBD2E3" /></linearGradient>
          </defs>
          <rect width="400" height="190" fill="url(#ivWall)" />
          <g fill="#B9C1D6"><rect x="236" y="26" width="58" height="92" rx="3" /><rect x="304" y="48" width="62" height="70" rx="3" /></g>
          <g fill="#F5F7FB" opacity=".9">{[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={246 + c * 24} y={36 + r * 26} width="14" height="16" rx="2" />))}</g>
          <rect y="150" width="400" height="40" fill="#A9B2CA" />
          <rect y="150" width="400" height="3" fill="#8F99B5" />
          <path d="M92 56 L330 118 L330 160 L92 70 Z" fill="url(#ivCone)" />
          <path d="M0 0 H92 V10 H20 Z" fill="#14182B" opacity=".0" />
          <rect x="64" y="0" width="10" height="44" fill="#4A5272" />
          <rect x="64" y="40" width="46" height="8" rx="3" fill="#4A5272" />
          <rect x="84" y="46" width="36" height="22" rx="8" fill="#14182B" transform="rotate(14 84 46)" />
          <circle cx="116" cy="62" r="6" fill="#3A4573" transform="rotate(14 84 46)" /><circle cx="116" cy="62" r="2.4" fill="#8FB0FF" transform="rotate(14 84 46)" />
          <circle cx="92" cy="52" r="3" fill="#C93C37" className="lp-rec" />
          <g fill="#2B3042"><circle cx="212" cy="118" r="8" /><path d="M200 156 q0-30 12-30 q12 0 12 30 Z" /><circle cx="262" cy="126" r="7" /><path d="M251 158 q0-26 11-26 q11 0 11 26 Z" /></g>
        </svg>
        <span className="lp-scan absolute inset-x-5 top-5 h-[2px] bg-gradient-to-r from-transparent via-sindoor/60 to-transparent" aria-hidden="true" />
        <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] text-sindoor shadow-soft"><span className="lp-rec h-2 w-2 rounded-full bg-sindoor" />REC · CAM 02</span>
      </div>
    );
  }
  if (kind === "police") {
    return (
      <div className="keep-light relative h-full overflow-hidden bg-gradient-to-b from-[#CFE0FA] via-[#EAF0FF] to-[#FBE9E7]">
        <svg aria-hidden="true" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          <path d="M0 96 H400 V190 H0 Z" fill="#6B7390" />
          <path d="M0 96 H400" stroke="#8D95B0" strokeWidth="3" />
          <g fill="#F5F7FB"><rect x="20" y="134" width="64" height="5" rx="2.5" /><rect x="120" y="134" width="64" height="5" rx="2.5" /><rect x="220" y="134" width="64" height="5" rx="2.5" /><rect x="320" y="134" width="64" height="5" rx="2.5" /></g>
          <g fill="#D4D9E8"><rect x="0" y="54" width="46" height="42" /><rect x="52" y="70" width="38" height="26" /><rect x="330" y="46" width="52" height="50" /></g>
          {/* the officer */}
          <g transform="translate(232 40)">
            <rect x="-9" y="52" width="8" height="44" rx="3" fill="#2B3042" /><rect x="2" y="52" width="8" height="44" rx="3" fill="#2B3042" />
            <path d="M-16 52 q0-30 17-30 q17 0 17 30 Z" fill="#8A93B2" />
            <path d="M16 30 L40 8" stroke="#8A93B2" strokeWidth="9" strokeLinecap="round" /><circle cx="42" cy="6" r="5" fill="#E7B993" />
            <circle cx="1" cy="12" r="9" fill="#E7B993" />
            <path d="M-9 8 q10-12 20 0 Z" fill="#2B3042" /><rect x="-11" y="7" width="24" height="3" rx="1.5" fill="#14182B" />
          </g>
          <g transform="translate(60 98)"><rect width="104" height="34" rx="12" fill="#C93C37" /><rect x="22" y="-14" width="60" height="22" rx="9" fill="#E36A64" /><circle cx="24" cy="36" r="9" fill="#14182B" /><circle cx="80" cy="36" r="9" fill="#14182B" /></g>
        </svg>
        <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[12px] font-bold text-bank shadow-soft"><Check size={13} strokeWidth={3} aria-hidden="true" />Seat belt on</span>
        <span className="absolute left-4 top-4 inline-flex h-9 w-9 place-items-center justify-center rounded-full bg-white/85 text-sindoor shadow-soft"><Siren size={18} aria-hidden="true" /></span>
      </div>
    );
  }
  return (
    <div className="relative h-full overflow-hidden bg-ink">
      <span aria-hidden="true" className="lp-dots absolute inset-0 opacity-70" />
      <span aria-hidden="true" className="absolute -right-10 top-1/2 h-48 w-48 -translate-y-1/2 rounded-full bg-azure/30 blur-3xl" />
      <svg aria-hidden="true" viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <g transform="translate(112 18)">
          <path d="M6 168 q-4-60 16-86 q-6-30 6-52 q18-26 52-18 q34 8 36 46 q2 18-6 30 l8 22 l-14 6 q4 14-2 24 q-4 18-10 28 Z" fill="#2B3350" />
          <path d="M106 66 q14 4 16 18 l-12 3 q-4-10-10-12 Z" fill="#232A45" />
          <circle cx="68" cy="62" r="9" fill="#F5F7FB" /><rect x="64" y="66" width="7" height="20" rx="3.5" fill="#F5F7FB" />
          <circle cx="68" cy="62" r="2.5" fill="#16825A" />
        </g>
        {[0, 1, 2].map((k) => <path key={k} d={`M${196 + k * 14} ${64 - k * 5} q${10 + k * 4} ${14 + k * 4} 0 ${28 + k * 9}`} fill="none" stroke="#F7C65B" strokeWidth="3" strokeLinecap="round" opacity={0.9 - k * 0.25} className="lp-ring" style={{ animationDelay: `${k * 0.25}s` }} />)}
      </svg>
      <span className="absolute right-4 top-1/2 -translate-y-1/2 rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-[12.5px] font-semibold leading-snug text-ink shadow-lift">“Yeh saal ka 36% hai.”<span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-azure">Only you hear this</span></span>
      <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 text-[12px] font-bold tracking-[0.08em] text-haldi"><span className="lp-rec h-2 w-2 rounded-full bg-haldi" />HEARD</span>
    </div>
  );
}

function Idea() {
  const cards = [
    ["camera", "The camera", "Where a CCTV camera is visible, people think twice. It does not watch every second. The fear of being watched and caught does the work.", false],
    ["police", "The traffic police", "We buckle the seat belt when we see an officer ahead. The rule was always there. Being seen is what made us follow it.", false],
    ["ear", "Birbal", "A lender who knows the deal is being heard and checked has less room to stay vague. “Teen rupaye sainkda” has to become a number said out loud: 36% a year.", true],
  ];
  return (
    <section id="idea" className="relative mx-auto max-w-[1360px] px-5 py-12 lg:px-10 lg:py-20">
      <Reveal>
        <Eyebrow n="00">The idea</Eyebrow>
        <h2 className="poster max-w-[24ch] text-[clamp(36px,5vw,68px)]">
          A promise sounds different when{" "}
          <span className="text-sindoor underline decoration-sindoor/30 decoration-[0.06em] underline-offset-[0.14em]">someone is listening</span>.
        </h2>
        <p className="mt-5 max-w-[46rem] text-[17px] leading-relaxed text-ink-soft lg:text-[19px]">
          Nobody lies to a camera they can see. It does not catch everyone; the thought of being caught keeps everyone careful. Birbal puts that thought into a spoken loan, where it has never been, so both people say real numbers.
        </p>
        <div className="relative mt-8 grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr] lg:gap-0">
          <div className="relative overflow-hidden rounded-3xl border border-azure/15 bg-gradient-to-br from-azure/[0.10] via-white to-white p-5 shadow-float lg:rounded-r-none lg:pr-12">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-azure text-white"><Ear size={19} aria-hidden="true" /></span>
            <p className="label mt-4 text-azure">The borrower</p>
            <p className="mt-1 text-[18px] font-semibold leading-snug text-ink">Hears the real cost, privately, before saying haan.</p>
          </div>
          <div className="relative z-10 mx-auto -my-1 grid place-items-center lg:-mx-7 lg:my-0">
            <span aria-hidden="true" className="lp-softring absolute h-24 w-24 rounded-full border border-ink/20" />
            <span aria-hidden="true" className="lp-softring absolute h-24 w-24 rounded-full border border-ink/20" style={{ animationDelay: "0.9s" }} />
            <span className="relative grid h-[84px] w-[84px] place-items-center rounded-full bg-ink text-white shadow-lift ring-8 ring-paper">
              <span className="text-center text-[11px] font-bold uppercase leading-tight tracking-[0.08em]"><Ear size={20} className="mx-auto mb-0.5 text-haldi" aria-hidden="true" />Heard</span>
            </span>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-sindoor/15 bg-gradient-to-bl from-sindoor/[0.10] via-white to-white p-5 shadow-float lg:rounded-l-none lg:pl-12 lg:text-right">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-sindoor text-white lg:ml-auto"><Scale size={19} aria-hidden="true" /></span>
            <p className="label mt-4 text-sindoor">The lender</p>
            <p className="mt-1 text-[18px] font-semibold leading-snug text-ink">Knows the deal was heard and can be checked, so the number gets said.</p>
          </div>
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-[14px] font-semibold text-ink-soft"><ShieldCheck size={16} className="text-bank" aria-hidden="true" />Both sides end with one fair record of what was agreed.</p>
      </Reveal>
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {cards.map(([kind, title, text, dark], i) => (
          <Reveal key={kind} delay={i * 110} className="flex">
            <SpotCard dark={dark} className={cn("flex w-full flex-col overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1", dark ? "border-ink bg-ink text-white shadow-lift" : "border-rule bg-white shadow-float hover:shadow-lift")}>
              <div className="h-[190px] shrink-0"><IdeaVisual kind={kind} /></div>
              <div className="relative flex flex-1 flex-col gap-2 p-6">
                <p className={cn("text-[13px] font-semibold", dark ? "text-haldi" : "text-azure")}>{i + 1} · {title}</p>
                <p className={cn("text-[16px] leading-relaxed", dark ? "text-white/85" : "text-ink-soft")}>{text}</p>
              </div>
            </SpotCard>
          </Reveal>
        ))}
      </div>
      <Reveal delay={80} className="mt-8">
        <p className="label mb-3 text-azure">Why it is easy for everyone</p>
        <ul className="grid gap-3 min-[600px]:grid-cols-2 lg:grid-cols-5" aria-label="What makes Birbal different">
          {[
            [Smartphone, "No app to install", "Open it in the browser on any phone and talk."],
            [Headphones, "No extra screen", "The whisper is in your earbud. Keep your eyes on the person."],
            [Globe, "For everyone", "Hindi, Hinglish, English and Bengali. No login."],
            [Calculator, "Real numbers only", "Our code does the maths and shows it. The AI never invents a figure."],
            [Lock, "No audio saved", "Nothing is recorded on our server. Only terms and payments."],
          ].map(([Icon, t, d]) => (
            <li key={t} className="rounded-2xl border border-rule bg-white p-4 shadow-float transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-azure/10 text-azure"><Icon size={19} aria-hidden="true" /></span>
              <p className="mt-3 text-[15px] font-bold leading-tight text-ink">{t}</p>
              <p className="mt-1 text-[13px] leading-snug text-ink-soft">{d}</p>
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal delay={120} className="mt-8">
        <div className="relative overflow-hidden rounded-3xl border border-rule bg-gradient-to-r from-azure/[0.08] via-white to-sindoor/[0.08] p-6 text-center lg:p-9">
          <p className="poster mx-auto max-w-[30ch] text-[clamp(24px,3.2vw,40px)]">Be heard. Be checked. <span className="text-sindoor">Be fair.</span></p>
          <p className="mx-auto mt-3 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
            The whisper stays private, in the borrower’s earbud. The announcement is public, like the sign beside a camera, so the other side knows. Fewer quiet corners, fewer hidden charges.
          </p>
        </div>
      </Reveal>
      <Reveal delay={160} className="mt-10">
        <p className="mb-3 text-[13px] font-semibold text-ink-soft">The same idea, side by side</p>
        <div className="surface overflow-hidden">
          <div className="grid grid-cols-[1fr] text-[15px] lg:grid-cols-[11rem_1fr_1fr]">
            <div className="hidden bg-mist/60 px-5 py-4 lg:block" />
            <div className="hidden border-l border-rule bg-mist/60 px-5 py-4 text-[13px] font-semibold text-ink-soft lg:block">CCTV and traffic police</div>
            <div className="hidden border-l border-rule bg-ink px-5 py-4 text-[13px] font-semibold text-white lg:block">Birbal</div>
            {IDEA_ROWS.map(([k, a, b]) => (
              <div key={k} className="contents">
                <div className="border-t border-rule px-5 pb-1 pt-4 text-[13px] font-semibold text-ink-soft lg:py-4">{k}</div>
                <div className="px-5 py-1 text-ink-soft lg:border-l lg:border-t lg:border-rule lg:py-4"><span className="mr-2 text-[12px] font-semibold uppercase tracking-[0.08em] lg:hidden">Camera</span>{a}</div>
                <div className="px-5 pb-4 pt-1 font-semibold lg:border-l lg:border-t lg:border-rule lg:py-4"><span className="mr-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-azure lg:hidden">Birbal</span>{b}</div>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-5 max-w-[46rem] text-[14px] leading-relaxed text-ink-soft">
          Not surveillance: nobody at Birbal listens, the server never receives or saves audio, a recording happens only if you switch it on, and it is never called legal proof. It is a design idea we have not yet tested in the field.
        </p>
      </Reveal>
    </section>
  );
}

function EarbudsSection() {
  const [step, setStep] = useState(0);
  const refs = useRef([]);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setStep(Number(e.target.dataset.i)); });
    }, { rootMargin: "-42% 0px -42% 0px" });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  const s = STEPS[step];
  return (
    <section id="earbuds" className="relative bg-ink text-paper">
      <div aria-hidden="true" className="lp-dots absolute inset-0" />
      <div aria-hidden="true" className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-haldi/20 blur-3xl" />
      <div className="relative mx-auto grid max-w-[1360px] gap-9 px-5 py-12 lg:grid-cols-2 lg:gap-24 lg:px-10 lg:py-16">
        {/* sticky panel */}
        <div className="lg:sticky lg:top-[96px] lg:self-start">
          <Reveal className="relative mx-auto w-full max-w-[440px] xl:max-w-[520px]">
            <div className="relative aspect-square">
              <div aria-hidden="true" className="absolute inset-[4%] rounded-full bg-gradient-to-b from-white/[0.12] to-white/[0.03] ring-1 ring-white/20" />
              <div aria-hidden="true" className={`absolute inset-[10%] rounded-full border border-white/10 transition-transform duration-700 ${step === 2 ? "scale-[1.06]" : ""}`} />
              <EarbudPair className="absolute inset-0 m-auto w-[78%]" />
              <div className="absolute left-[6%] top-[8%] h-20 w-20 overflow-hidden rounded-full border-[3px] border-ink bg-haldi shadow-lift">
                <BirbalAvatar state={step === 2 ? "speaking" : "listening"} wave={false} />
              </div>
              <div key={step} className="pinned lp-pop absolute bottom-[2%] right-0 w-[240px] rotate-2 p-4 !text-ink shadow-lift">
                <p className="label !text-[10px]">{["The lender says", "Fixed-code maths", "Birbal, in your ear"][step]}</p>
                {step === 1 ? (
                  <p className="poster mt-1 text-[37px] leading-none text-sindoor">3 × 12 = 36%</p>
                ) : (
                  <p className="mt-1 font-serif text-[20px] italic leading-tight text-ink">{step === 0 ? "“teen rupaye sainkda.”" : "“Yeh saal ka 36% hai.”"}</p>
                )}
                <div className="mt-3 flex h-6 items-end gap-[3px]" aria-hidden="true">
                  {Array.from({ length: 22 }, (_, i) => (
                    <span key={i} className={`lp-eq w-[4px] rounded-full ${step === 2 ? "bg-sindoor" : "bg-ink/25"}`} style={{ height: `${8 + ((i * 7) % 16)}px`, animationDelay: `${-(i * 83) % 1100}ms` }} />
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* scrolling copy */}
        <div>
          <Reveal>
            <Eyebrow n="01" light>The earbuds</Eyebrow>
            <h2 className="poster !leading-[1.1] text-[clamp(40px,6.3vw,81px)]">A <span className="bar !text-ink">whisper</span><br />only you hear.</h2>
            <p className="mt-5 max-w-[34rem] text-[17px] leading-relaxed text-paper/80">
              No screen to stare at while the other person waits. Put in your earbuds, press start once, and keep your phone in your pocket. It plays through whatever earbuds your phone is connected to, wired or Bluetooth.
            </p>
          </Reveal>
          <ol className="mt-8 space-y-4 lg:mt-12 lg:space-y-0">
            {STEPS.map(([n, title, line, text], i) => (
              <li key={n} ref={(el) => { refs.current[i] = el; }} data-i={i} className="lg:flex lg:min-h-[46vh] lg:items-center">
                <SpotCard dark className={`w-full rounded-2xl border p-6 transition-all duration-500 ${i === step ? "border-haldi/60 bg-paper/[0.09] lg:scale-100 lg:opacity-100" : "border-paper/15 bg-paper/[0.04] lg:scale-[.97] lg:opacity-40"}`}>
                  <span className="poster text-[37px] leading-none text-haldi" aria-hidden="true">{n}</span>
                  <p className="mt-3 text-[19px] font-semibold">{title}</p>
                  <p className={`mt-2 font-serif text-[23px] italic leading-snug ${i === 2 ? "text-haldi" : "text-paper"}`}>{line}</p>
                  <p className="mt-3 text-[14px] leading-relaxed text-paper/70">{text}</p>
                </SpotCard>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

// --- auto language detection ---------------------------------------------------------------------

const SAMPLES = [
  { id: "hi", lang: "Hindi", native: "हिन्दी", script: "Devanagari", voice: "hi-IN",
    heard: "बीस हज़ार रुपये, महीने का तीन रुपये सैकड़ा।", whisper: "यह साल का 36% है। 12 महीने में 7,200 रुपये ब्याज।", say: "बोलो: 2 रुपये सैकड़ा", unit: "साल" },
  { id: "hl", lang: "Hinglish", native: "Hinglish", script: "Latin", voice: "hi-IN",
    heard: "Bees hazaar, mahine ka teen rupaye sainkda.", whisper: "Yeh saal ka 36% hai. 12 mahine mein 7,200 byaaj.", say: "Bolo: 2 rupaye sainkda", unit: "saal" },
  { id: "bn", lang: "Bengali", native: "বাংলা", script: "Bengali", voice: "bn-IN",
    heard: "বিশ হাজার টাকা, মাসে দুই টাকা সুদ।", whisper: "এটা বছরে ২৪%। ১২ মাসে সুদ ৪,৮০০ টাকা।", say: "বলুন: মাসে দেড় টাকা", unit: "বছর" },
  { id: "en", lang: "English", native: "English", script: "Latin", voice: "en-IN",
    heard: "Twenty thousand rupees, three percent a month.", whisper: "That’s 36% a year. ₹7,200 interest over 12 months.", say: "Say: 2% a month", unit: "year" },
];
const FIGURES = { hi: "36%", hl: "36%", bn: "২৪%", en: "36%" };

function Typed({ text }) {
  const [n, setN] = useState(reducedMotion() ? text.length : 0);
  useEffect(() => {
    if (reducedMotion()) { setN(text.length); return undefined; }
    setN(0);
    const id = setInterval(() => setN((v) => (v >= text.length ? (clearInterval(id), v) : v + 1)), 26);
    return () => clearInterval(id);
  }, [text]);
  return <>{text.slice(0, n)}<span className="lp-caret ml-0.5 inline-block h-[1em] w-[2px] translate-y-[3px] bg-sindoor" aria-hidden="true" /></>;
}

function LanguageDetect() {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(!reducedMotion());
  useEffect(() => {
    if (!auto) return undefined;
    const id = setInterval(() => setI((v) => (v + 1) % SAMPLES.length), 6200);
    return () => clearInterval(id);
  }, [auto]);
  const s = SAMPLES[i];
  return (
    <section id="language" className="mx-auto max-w-[1360px] px-5 lg:px-10 py-9 lg:py-12">
      <Reveal className="max-w-[46rem]">
        <Eyebrow n="02">Auto language detection</Eyebrow>
        <h2 className="poster !leading-[1.08] text-[clamp(37px,5.7vw,72px)] text-ink">Just <span className="bar">speak.</span></h2>
        <p className="mt-5 font-serif text-[clamp(18px,2.4vw,27px)] italic leading-[1.1] text-sindoor">Birbal works out the language from every phrase.</p>
        <p className="mt-5 max-w-[36rem] text-[16px] leading-relaxed text-ink-soft">
          There is no menu to fiddle with mid-deal. The picker starts on <strong className="font-semibold text-ink">Auto</strong>: Birbal reads the script and the words of each phrase, then replies, and speaks, in that same language. Switch from Hindi to English halfway and it follows.
        </p>
      </Reveal>

      <Reveal className="mt-8 grid gap-5 lg:grid-cols-[280px_1fr]">
        <div role="tablist" aria-label="Try a language" className="flex gap-3 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {SAMPLES.map((x, k) => (
            <button key={x.id} role="tab" aria-selected={k === i} type="button"
              onClick={() => { setI(k); setAuto(false); }}
              className={`group min-h-[62px] min-w-[180px] shrink-0 rounded-2xl border px-5 py-3 text-left transition-all duration-200 lg:min-w-0 ${k === i ? "border-ink bg-ink text-paper shadow-lift" : "border-rule bg-card text-ink shadow-soft hover:border-ink/40 hover:shadow-float"}`}>
              <span className="block text-[18px] font-semibold leading-tight">{x.native}</span>
              <span className={`label mt-1 block !text-[10px] ${k === i ? "!text-haldi" : ""}`}>{x.script} script</span>
            </button>
          ))}
          <button type="button" onClick={() => setAuto((a) => !a)} className="btn-quiet !min-h-[44px] shrink-0 text-[14px] hover:bg-ink hover:text-paper lg:mt-1">
            {auto ? "Pause the demo" : "Play the demo"}
          </button>
        </div>

        <div className="surface relative overflow-hidden p-5 shadow-lift lg:p-8" aria-live="polite">
          <div aria-hidden="true" className="absolute right-0 top-0 h-40 w-40 rounded-bl-full bg-haldi/25" />
          <div key={s.id} className="lp-pop relative">
            <p className="label flex items-center gap-2"><Mic size={14} aria-hidden="true" /> Heard</p>
            <p className="mt-2 min-h-[2.6em] font-serif text-[clamp(18px,2.4vw,25px)] italic leading-[1.15] text-ink" lang={s.id === "hi" ? "hi" : s.id === "bn" ? "bn" : "en"}>
              “<Typed text={s.heard} />”
            </p>

            <div className="mt-6 grid gap-3 min-[600px]:grid-cols-3">
              {[["Script", s.script], ["Language", s.lang], ["Replying in", `${s.native} · ${s.voice}`]].map(([k, v], j) => (
                <div key={k} className="lp-pop rounded-xl border border-rule bg-paper p-3" style={{ animationDelay: `${200 + j * 140}ms` }}>
                  <p className="label !text-[10px]">{k}</p>
                  <p className="mt-1 flex items-center gap-2 text-[16px] font-semibold text-ink">
                    {j === 1 && <Check size={16} className="text-bank" strokeWidth={3} aria-hidden="true" />}{v}
                  </p>
                </div>
              ))}
            </div>

            <div className="lp-pop mt-6 rounded-2xl bg-ink p-5 text-paper" style={{ animationDelay: "600ms" }}>
              <p className="label !text-haldi">Whisper</p>
              <div className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-1">
                <span className="poster text-[clamp(45px,6.3vw,63px)] leading-[.85]">{FIGURES[s.id]}</span>
                <span className="pb-1 font-serif text-[21px] italic text-haldi">{s.unit}</span>
              </div>
              <p className="mt-3 text-[16px] leading-snug text-paper/90">{s.whisper}</p>
              <p className="mt-4 inline-block rounded-full bg-haldi px-4 py-2 text-[15px] font-semibold text-ink">{s.say}</p>
            </div>
          </div>
        </div>
      </Reveal>
      <p className="mt-5 text-[14px] text-ink-soft">Picking a language yourself fixes the replies to it. Very short phrases and Urdu script never switch the language, because speech engines sometimes write short Hindi in Urdu script.</p>
    </section>
  );
}

// --- multilingual -------------------------------------------------------------------------------------

const TIER1 = [
  ["हिन्दी", "Hindi", "Devanagari"], ["Hinglish", "Hindi in Latin letters", "the way people text"],
  ["বাংলা", "Bengali", "Bengali script"], ["English", "Indian English", "Latin"],
];
const TIER2 = [["தமிழ்", "Tamil"], ["తెలుగు", "Telugu"], ["मराठी", "Marathi"], ["ગુજરાતી", "Gujarati"], ["ಕನ್ನಡ", "Kannada"], ["മലയാളം", "Malayalam"], ["ਪੰਜਾਬੀ", "Punjabi"], ["اردو", "Urdu"]];

function Languages_() {
  return (
    <section id="languages" className="relative border-y border-rule bg-card/60">
      <div className="mx-auto max-w-[1360px] px-5 lg:px-10 py-9 lg:py-12">
        <Reveal className="grid items-end gap-5 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div>
            <Eyebrow n="03">Multilingual</Eyebrow>
            <h2 className="poster !leading-[1.22] text-[clamp(37px,5.7vw,72px)] text-ink">One voice,<br /><span className="text-sindoor">every</span> <span className="bar">language.</span></h2>
          </div>
          <p className="max-w-[28rem] text-[16px] leading-relaxed text-ink-soft">
            Loans in India are spoken in dozens of languages, often mixed in one sentence. Birbal handles number words like <em className="font-serif text-[17px]">dedh, dhai, saade teen</em> and the Hindi, Bengali and Latin-script spellings of each.
          </p>
        </Reveal>

        <div className="mt-7 grid gap-4 min-[600px]:grid-cols-2 lg:grid-cols-4">
          {TIER1.map(([native, name, note], i) => (
            <Reveal key={name} delay={i * 90}>
              <SpotCard className="surface h-full p-5 transition-transform duration-300 hover:-translate-y-1">
                <p className="label flex items-center gap-1.5 !text-bank"><WifiOff size={13} aria-hidden="true" /> Works with no key</p>
                <p className="mt-6 text-[clamp(29px,3.6vw,37px)] font-semibold leading-none text-ink" style={{ fontFamily: '"Baloo 2","Baloo Da 2","Bricolage Grotesque",sans-serif' }}>{native}</p>
                <p className="mt-3 text-[16px] font-semibold text-ink">{name}</p>
                <p className="text-[14px] text-ink-soft">{note}</p>
              </SpotCard>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-5" delay={120}>
          <SpotCard className="relative overflow-hidden rounded-3xl bg-ink p-5 text-paper shadow-lift" dark>
            <div aria-hidden="true" className="lp-dots absolute inset-0 opacity-70" />
            <div className="relative grid items-center gap-5 lg:grid-cols-[280px_1fr]">
              <div>
                <p className="label flex items-center gap-2 !text-haldi"><Globe size={14} aria-hidden="true" /> And eight more</p>
                <p className="mt-3 text-[18px] font-semibold leading-snug">Tamil to Urdu, when an AI key is set.</p>
                <p className="mt-2 text-[14px] leading-relaxed text-paper/70">Without a key these show “AI key not set” with a one-tap switch back to a supported language. Never a wrong number.</p>
              </div>
              <ul className="flex flex-wrap gap-3">
                {TIER2.map(([native, name]) => (
                  <li key={name} className="rounded-full border border-paper/20 bg-paper/[0.07] py-2 pl-5 pr-4 transition-colors hover:border-haldi hover:bg-paper/10">
                    <span className="text-[18px] font-semibold leading-none" lang={name === "Urdu" ? "ur" : undefined}>{native}</span>
                    <span className="label ml-2 !text-[10px] !text-paper/60">{name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </SpotCard>
        </Reveal>
      </div>
    </section>
  );
}

// --- how it works / bento ------------------------------------------------------------------------------

function Bento() {
  const card = "surface h-full w-full p-5 transition-transform duration-300 hover:-translate-y-1";
  return (
    <section id="how" className="mx-auto max-w-[1360px] px-5 lg:px-10 py-9 lg:py-12">
      <Reveal>
        <Eyebrow n="04">What it does</Eyebrow>
        <h2 className="poster !leading-[1.08] text-[clamp(37px,5.7vw,72px)] text-ink">A whisper <span className="bar">during.</span></h2>
        <p className="mt-4 font-serif text-[clamp(18px,2.4vw,27px)] italic leading-[1.1] text-sindoor">A record after.</p>
      </Reveal>

      <div className="mt-7 grid gap-4 lg:grid-cols-6">
        <Reveal className="flex lg:col-span-4">
          <SpotCard className={`${card} keep-light !bg-[#FBF1D9] !p-5`}>
            <p className="label"><Calculator size={13} className="mr-1.5 inline" aria-hidden="true" />Whisper the real cost</p>
            <p className="mt-3 max-w-[30rem] font-serif text-[clamp(18px,2.1vw,24px)] italic leading-[1.1]">“Teen rupaye sainkda” becomes 36% a year, said in your language.</p>
            <div className="mt-5 space-y-4">
              {[["Moneylender", "36%", "₹7,200", 100, "bg-sindoor", "text-sindoor"], ["Bank (KCC)", "7%", "₹1,400", 19.5, "bg-bank", "text-bank"]].map(([who, r, amt, w, bg, tx]) => (
                <div key={who} className="flex items-center gap-4">
                  <div className="w-[110px] shrink-0"><p className="font-semibold">{who}</p><p className="text-[13px] text-ink-soft">{r} a year</p></div>
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="h-9 min-w-0 flex-1"><span className={`block h-full rounded-lg ${bg} origin-left motion-safe:animate-bar-grow`} style={{ width: `${w}%` }} /></div>
                    <span className={`poster w-[96px] shrink-0 text-[23px] ${tx}`}>{amt}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-[12px] text-ink-soft">Interest on ₹20,000 for one year, simple interest. Reference rates: 36% is the common small-farmer rate (RBI-funded NSSO study, 2012–13); KCC 7% (RBI).</p>
          </SpotCard>
        </Reveal>

        <Reveal className="flex lg:col-span-2" delay={80}>
          <SpotCard className={`${card} keep-light !bg-haldi`}>
            <p className="label !text-ink"><CircleHelp size={13} className="mr-1.5 inline" aria-hidden="true" />Ask when unsure</p>
            <p className="poster mt-5 text-[clamp(27px,3.1vw,37px)] text-ink">Mahine ka ya saal ka?</p>
            <p className="mt-4 text-[14px] leading-snug text-ink">If a term is missing or unclear, Birbal gives you a question to ask the lender. It never guesses a number.</p>
          </SpotCard>
        </Reveal>

        <Reveal className="flex lg:col-span-2" delay={60}>
          <SpotCard className={`${card} keep-light !bg-[#F8E7E3]`}>
            <p className="label"><Scale size={13} className="mr-1.5 inline" aria-hidden="true" />Facts, not advice</p>
            <p className="mt-4 font-serif text-[21px] italic leading-tight">“Bolo: 2 rupaye sainkda.”</p>
            <p className="mt-3 text-[14px] leading-snug text-ink-soft">A fair line to say back, and cheaper options to ask about. Birbal never says accept or reject.</p>
          </SpotCard>
        </Reveal>

        <Reveal className="flex lg:col-span-2" delay={120}>
          <SpotCard className={`${card} keep-light !bg-[#E6F0E8]`}>
            <p className="label"><ReceiptText size={13} className="mr-1.5 inline" aria-hidden="true" />Spoken receipt</p>
            <p className="mt-4 font-serif text-[18px] italic leading-snug">“Tay hua: 20,000, 2 rupaye sainkda mahina, 10 mahine.”</p>
            <span className="stamp mt-4 text-[18px]">Aap: haan</span>
            <p className="mt-3 text-[13px] text-ink-soft">Read back aloud, confirmed by your “haan”. Not a legal contract.</p>
          </SpotCard>
        </Reveal>

        <Reveal className="flex lg:col-span-2" delay={180}>
          <SpotCard className={card}>
            <p className="label"><Check size={13} className="mr-1.5 inline" aria-hidden="true" />Your repayment record</p>
            <table className="mt-4 w-full border-collapse text-[14px]">
              <thead>
                <tr className="border-b-2 border-ink/80 text-left">
                  <th scope="col" className="label pb-2 pr-3 font-semibold">Date</th>
                  <th scope="col" className="label pb-2 pr-6 text-left font-semibold">Paid</th>
                  <th scope="col" className="label pb-2 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {[["12 Nov", "₹600", true], ["29 Oct", "₹600", true], ["15 Oct", "₹600", false]].map(([d, a, ok]) => (
                  <tr key={d} className="border-b border-dashed border-rule">
                    <td className="py-2.5 pr-3 font-mono text-[13px] text-ink-soft">{d}</td>
                    <td className="py-2.5 pr-6 text-left font-semibold tabular-nums">{a}</td>
                    <td className="py-2.5 text-left">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${ok ? "bg-bank/10 text-bank" : "bg-ink/[0.06] text-ink-soft"}`}>
                        {ok && <Check size={11} strokeWidth={3} aria-hidden="true" />}{ok ? "Lender confirmed" : "You logged"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="pt-3 text-left font-semibold">Total repaid</th>
                  <td className="pt-3 text-left font-semibold tabular-nums">₹1,800</td>
                  <td />
                </tr>
              </tfoot>
            </table>
            <p className="mt-4 text-[14px] text-ink-soft">Ask <em className="font-serif text-[16px]">“Kitna baaki hai?”</em> and hear the balance.</p>
          </SpotCard>
        </Reveal>
      </div>
    </section>
  );
}

// --- trust ----------------------------------------------------------------------------------------------------

function Trust() {
  const items = [
    [Calculator, "Maths is fixed code", "An AI model may read the terms. It never works out or says a number; every figure comes from tested code."],
    [Lock, "Never saves audio", "Birbal keeps terms and payments only. Speech goes to the speech service just to be turned into text."],
    [Scale, "Facts, not advice", "Real cost, comparisons and questions to ask. It does not tell you to take or refuse a deal, bar one plain warning at 180% a year or more."],
    [WifiOff, "Works with no key", "Browser speech and built-in rules run out of the box. Keys only add better accuracy and AI help."],
  ];
  return (
    <section id="trust" className="mx-auto max-w-[1360px] px-5 lg:px-10 pb-4">
      <div className="relative overflow-hidden rounded-[32px] bg-ink p-5 text-paper shadow-lift lg:p-7">
        <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-haldi/30 blur-3xl" />
        <Reveal className="relative max-w-[40rem]">
          <Eyebrow n="05" light>Safe by design</Eyebrow>
          <h2 className="font-serif text-[clamp(24px,3.3vw,39px)] italic leading-[1.04]">Nobody protects the borrower at the moment of the deal. <span className="text-haldi">Birbal does.</span></h2>
        </Reveal>
        <div className="relative mt-8 grid gap-4 min-[600px]:grid-cols-2 lg:grid-cols-4">
          {items.map(([I, t, d], i) => (
            <Reveal key={t} delay={i * 80}>
              <SpotCard dark className="h-full rounded-2xl border border-paper/15 bg-paper/[0.05] p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-haldi text-ink"><I size={20} aria-hidden="true" /></span>
                <p className="mt-4 text-[16px] font-semibold">{t}</p>
                <p className="mt-1.5 text-[14px] leading-relaxed text-paper/75">{d}</p>
              </SpotCard>
            </Reveal>
          ))}
        </div>
        <p className="relative mt-6 flex items-start gap-2 text-[13px] text-paper/60">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          Deals and receipts are saved on our server, tied to your browser by a cookie. With an AI key set, the text of what Birbal hears (never audio) goes to the AI provider.
        </p>
      </div>
    </section>
  );
}

// --- who ---------------------------------------------------------------------------------------------

const PEOPLE = [
  { id: "kisan", icon: Wheat, name: "Kisan", line: "Seed and fertiliser on credit", quote: "“Fasal se pehle paise chahiye the.”",
    heard: "Bees hazaar, teen rupaye sainkda.", figure: "36%", unit: "saal ka", say: "Bolo: 2 rupaye sainkda",
    facts: ["₹7,200 interest over 12 months", "Bank (KCC) at 7%: ₹1,400", "A question first if the period is missing"], tint: "from-[#E3F4EA] to-[#F4FAF6]" },
  { id: "silai", icon: Scissors, name: "Silai-wali", line: "A sewing machine for her business", quote: "“Machine ke bina kaam nahi chalta.”",
    heard: "Hafte ka 500, 40 hafte tak.", figure: "115%", unit: "saal ka", say: "Bolo: hafte ka 450",
    facts: ["She asks for 450 a week: 61% a year", "The deal is read back before she agrees", "A receipt the lender signs on their own phone"], tint: "from-[#FDEBE9] to-[#FFF7F6]" },
  { id: "school", icon: GraduationCap, name: "School fees", line: "A gold loan before the term starts", quote: "“Fees kal tak bharni hai.”",
    heard: "Dedh percent mahina.", figure: "18%", unit: "saal ka", say: "Poochho: kitne gram?",
    facts: ["Birbal asks for the grams first", "She asks for less: 1.25% a month is 15%", "No “accept” or “reject”, only the facts"], tint: "from-[#EAF0FF] to-[#F6F8FF]" },
];

function Who() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || reducedMotion()) return undefined;
    const t = setTimeout(() => setActive((n) => (n + 1) % PEOPLE.length), 7000);
    return () => clearTimeout(t);
  }, [active, paused]);
  const P = PEOPLE[active];
  return (
    <section className="mx-auto max-w-[1360px] px-5 py-12 lg:px-10 lg:py-20">
      <Reveal>
        <Eyebrow n="06">Aapki kahani</Eyebrow>
        <h2 className="poster max-w-[18ch] text-[clamp(34px,5vw,68px)] text-ink">Yeh <span className="text-sindoor">aap</span> ho sakte ho.</h2>
        <p className="mt-4 max-w-[40rem] text-[clamp(17px,1.6vw,20px)] leading-relaxed text-ink-soft">Kisan, silai-wali, ya school-fees ka karz. Jo bhi haath milaakar udhaar leta hai.</p>
      </Reveal>
      <Reveal delay={100} className="mt-9">
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
          <div role="tablist" aria-label="Who Birbal helps" className="flex gap-3 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {PEOPLE.map((x, i) => {
              const on = i === active, Icon = x.icon;
              return (
                <button key={x.id} type="button" role="tab" aria-selected={on} onClick={() => setActive(i)}
                  className={cn("relative min-w-[230px] flex-1 overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 lg:min-w-0", on ? "border-ink/15 bg-white shadow-float" : "border-transparent bg-transparent hover:bg-white/70")}>
                  <span className="flex items-center gap-3">
                    <span className={cn("grid h-11 w-11 flex-none place-items-center rounded-xl transition-colors", on ? "bg-ink text-white" : "bg-mist text-ink")}><Icon size={21} strokeWidth={2} aria-hidden="true" /></span>
                    <span><span className="block text-[17px] font-semibold leading-tight">{x.name}</span><span className="mt-0.5 block text-[14px] leading-snug text-ink-soft">{x.line}</span></span>
                  </span>
                  {on && !reducedMotion() && <span aria-hidden="true" key={`${active}-${paused}`} className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-azure" style={{ animation: paused ? "none" : "lp-fill 7s linear both", transform: paused ? "scaleX(.35)" : undefined }} />}
                </button>
              );
            })}
          </div>

          <Card key={P.id} role="tabpanel" className={cn("lp-pop keep-light relative overflow-hidden bg-gradient-to-br p-6 lg:p-10", P.tint)}>
            <div className="grid items-center gap-8 lg:grid-cols-[1fr_300px]">
              <div>
                <Badge variant="default" className="!text-[12px]">What you might say</Badge>
                <p className="poster mt-4 text-[clamp(26px,3.2vw,42px)] !font-semibold !leading-[1.1] !tracking-[-0.025em]">{P.quote}</p>
                <p className="mt-4 inline-block rounded-2xl rounded-tl-md bg-white px-4 py-2.5 text-[16px] shadow-soft"><span className="mr-2 text-[12px] font-semibold text-ink-soft">Lender</span>{P.heard}</p>
                <ul className="mt-6 space-y-2.5">
                  {P.facts.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-[15px] leading-snug"><span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-bank/15 text-bank"><Check size={12} strokeWidth={3.2} aria-hidden="true" /></span>{f}</li>
                  ))}
                </ul>
                <ButtonLink href={APP} className="mt-7">Try this deal <ArrowRight size={17} strokeWidth={2.4} className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></ButtonLink>
              </div>
              <div className="mx-auto w-full max-w-[300px] rounded-[28px] border border-rule bg-white p-5 shadow-device">
                <p className="m-0 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em] text-azure"><span className="h-2 w-2 rounded-full bg-azure" />Whisper</p>
                <p className="m-0 mt-3 flex items-baseline gap-2"><span className="poster text-[68px] leading-none text-sindoor">{P.figure}</span><span className="text-[16px] font-semibold text-ink-soft">{P.unit}</span></p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-mist"><div className="h-full rounded-full bg-sindoor" style={{ width: `${Math.min(100, parseInt(P.figure, 10) / 1.2)}%` }} /></div>
                <p className="m-0 mt-5 rounded-xl bg-haldi px-3.5 py-2.5 text-[15px] font-semibold">{P.say}</p>
                <div className="mt-4 flex h-6 items-end gap-[3px]" aria-hidden="true">
                  {Array.from({ length: 28 }, (_, i) => <span key={i} className="lp-eq w-[4px] rounded-full bg-ink/20" style={{ height: `${8 + ((i * 7) % 16)}px`, animationDelay: `${-(i * 83) % 1100}ms` }} />)}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </Reveal>
    </section>
  );
}

// --- closing banner and footer --------------------------------------------------------------------

function FinalCta() {
  return (
    <section className="mx-auto max-w-[1360px] px-5 pb-14 lg:px-10">
      <Reveal>
        <div className="relative overflow-hidden rounded-[36px] border border-rule bg-white p-8 text-center shadow-float lg:p-16">
          <GridBackground />
          <Spotlight className="inset-0" />
          <div className="relative mx-auto max-w-[44rem]">
            <Badge variant="accent" className="mb-5"><Headphones size={14} strokeWidth={2.4} aria-hidden="true" />Birbal sunta hai</Badge>
            <h2 className="poster text-[clamp(32px,5vw,64px)]">Every spoken deal should leave with a <span className="bg-gradient-to-r from-azure to-sindoor bg-clip-text text-transparent">receipt</span>.</h2>
            <p className="mx-auto mt-4 max-w-[34rem] text-[17px] leading-relaxed text-ink-soft">Akbar had Birbal. Now you have one in your ear. No account, no keys, nothing to install to try it.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4"><MovingButton large>Test Birbal now</MovingButton></div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  const link = "text-white/65 transition-colors hover:text-white";
  const col = "flex min-w-[150px] flex-col gap-3 text-[14px]";
  const head = "mb-1 text-[13px] font-semibold text-white";
  return (
    <footer id="footer" className="relative overflow-hidden bg-[#0B0E1D] text-white py-2 lg:py-6">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-0 h-[360px] w-[360px] rounded-full bg-azure/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-10 h-[320px] w-[320px] rounded-full bg-sindoor/15 blur-3xl" />
      <div className="relative mx-auto max-w-[1360px] px-5 pt-16 lg:px-10 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="flex max-w-[28rem] flex-col gap-4">
            <Wordmark className="text-[40px]" />
            <p className="text-[22px] font-semibold leading-tight text-white">Kaan mein salah, deal ke waqt.</p>
            <p className="text-[15px] leading-relaxed text-white/65">A voice coach that whispers the real cost of an informal loan, before you say haan. Hindi, Hinglish, English and Bengali, with eight more on an AI key.</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {["हिन्दी", "Hinglish", "বাংলা", "English"].map((l) => <span key={l} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[13px] font-semibold text-white/80">{l}</span>)}
            </div>
            <ButtonLink href={APP} variant="light" className="mt-2 self-start">Test Birbal <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" /></ButtonLink>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-3">
            <nav aria-label="Product" className={col}>
              <span className={head}>Product</span>
              {NAV.map(([h, l]) => <a key={h} href={h} className={link}>{l}</a>)}
              <a href={APP} className={link}>Open the app</a>
            </nav>
            <nav aria-label="Cheaper credit" className={col}>
              <span className={head}>Sasta karz, poochiye</span>
              {[["NABARD", "https://www.nabard.org"], ["PM SVANidhi", "https://pmsvanidhi.mohua.gov.in"], ["Reserve Bank of India", "https://www.rbi.org.in"]].map(([l, h]) => (
                <a key={l} href={h} target="_blank" rel="noopener noreferrer" className={link}>{l}</a>
              ))}
            </nav>
            <nav aria-label="Built for" className={`${col} col-span-2 lg:col-span-1`}>
              <span className={head}>Built for</span>
              <a href="https://www.scaler.com" target="_blank" rel="noopener noreferrer" className={link}>Scaler</a>
              <a href="https://wisprflow.ai" target="_blank" rel="noopener noreferrer" className={link}>Wispr Flow</a>
              <span className="text-white/65">India Runs on Voice</span>
            </nav>
          </div>
        </div>

        <ul className="mt-12 grid gap-3 lg:grid-cols-3" aria-label="Promises">
          {[[Lock, "Audio is never saved", "Speech goes to a speech service only to become text."], [ShieldCheck, "Facts, not advice", "The real cost and questions to ask. Never “accept” or “reject”."], [WifiOff, "Works without keys", "The built-in rules run with no account and no setup."]].map(([Icon, t, d]) => (
            <li key={t} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-white/10 text-haldi"><Icon size={18} strokeWidth={2.2} aria-hidden="true" /></span>
              <span><span className="block text-[15px] font-semibold">{t}</span><span className="mt-0.5 block text-[13px] leading-snug text-white/60">{d}</span></span>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-white/10 pt-5 text-[13px] leading-relaxed text-white/50">
          <span>© 2026 Birbal</span>
          <span className="max-w-[44rem]">Sources: RBI-funded NSSO 2012–13 study, RBI (13 Jan 2026), NAFIS 2021–22. Birbal gives information, not financial advice.</span>
        </div>
        {/* A giant wordmark that fades into the page's last edge. */}
        <p aria-hidden="true" className="poster pointer-events-none mt-4 select-none overflow-hidden whitespace-nowrap bg-gradient-to-b from-white/25 to-transparent bg-clip-text text-center text-[clamp(110px,24vw,340px)] leading-[0.8] text-transparent">Birbal</p>
      </div>
    </footer>
  );
}

const GREET = ["Sun raha hoon…", "শুনছি…", "Listening…", "सुन रहा हूँ…"];

/** The opening screen: one earbud, rings spreading from it, a count to 100, then a circle wipe opens the page. */
/** A glossy earbud drawn in SVG: pearl shell, silicone tip with a speaker grille, a stem, a soft contact shadow. */
function LoaderBud({ className = "" }) {
  return (
    <svg viewBox="0 0 160 230" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="lbShell" cx="38%" cy="26%" r="80%"><stop offset="0" stopColor="#E3E6EE" /><stop offset=".25" stopColor="#A4AAB8" /><stop offset=".62" stopColor="#6B7180" /><stop offset="1" stopColor="#3E424E" /></radialGradient>
        <linearGradient id="lbStem" x1="0" x2="1"><stop offset="0" stopColor="#5A5F6C" /><stop offset=".3" stopColor="#D2D6E0" /><stop offset=".5" stopColor="#8A909E" /><stop offset=".78" stopColor="#BCC1CD" /><stop offset="1" stopColor="#4A4E5A" /></linearGradient>
        <radialGradient id="lbTip" cx="40%" cy="35%" r="75%"><stop offset="0" stopColor="#9097A6" /><stop offset="1" stopColor="#3A3E49" /></radialGradient>
        <radialGradient id="lbGlow"><stop offset="0" stopColor="#3DDC97" /><stop offset="1" stopColor="#3DDC97" stopOpacity="0" /></radialGradient>
        <linearGradient id="lbShade" x1=".15" y1=".1" x2=".9" y2="1"><stop offset=".35" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#2A2F42" stopOpacity=".32" /></linearGradient>
        <filter id="lbBlur"><feGaussianBlur stdDeviation="4" /></filter>
      </defs>
      <ellipse cx="86" cy="218" rx="30" ry="6" fill="#14182B" opacity=".28" filter="url(#lbBlur)" />
      <rect x="72" y="96" width="30" height="116" rx="15" fill="url(#lbStem)" />
      <rect x="82" y="120" width="4" height="46" rx="2" fill="#AEB6CC" opacity=".55" />
      <path d="M44 72 C42 38 70 20 100 26 C130 32 140 66 124 96 C112 118 88 124 68 116 C52 109 45 92 44 72 Z" fill="url(#lbShell)" />
      <ellipse cx="88" cy="120" rx="24" ry="7" fill="#2A2F42" opacity=".4" filter="url(#lbBlur)" />
      <path d="M44 72 C42 38 70 20 100 26 C130 32 140 66 124 96 C112 118 88 124 68 116 C52 109 45 92 44 72 Z" fill="url(#lbShade)" />
      <path d="M44 72 C42 38 70 20 100 26 C130 32 140 66 124 96 C112 118 88 124 68 116 C52 109 45 92 44 72 Z" fill="none" stroke="#C5CCE0" strokeOpacity=".5" strokeWidth="1.1" />
      <path d="M120 40 C136 62 130 90 112 108" fill="none" stroke="#9FB0E8" strokeOpacity=".5" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M58 52 C60 40 72 31 86 29 C80 40 74 56 76 72 C70 74 60 70 58 52 Z" fill="#fff" opacity=".16" />
      <path d="M50 100 C62 118 90 124 112 108" fill="none" stroke="#7E8AB8" strokeOpacity=".45" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M72 112 C84 118 98 114 102 108" fill="none" stroke="#000" strokeOpacity=".55" strokeWidth="1.2" />
      <circle cx="87" cy="134" r="1.3" fill="#3A3E49" /><circle cx="87" cy="141" r="1.3" fill="#3A3E49" /><circle cx="87" cy="148" r="1.3" fill="#3A3E49" />
      <path d="M62 44 C74 32 98 30 112 40" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
      <ellipse cx="108" cy="58" rx="7" ry="4" fill="#fff" opacity=".5" transform="rotate(-28 108 58)" />
      <ellipse cx="36" cy="78" rx="18" ry="23" fill="url(#lbTip)" /><ellipse cx="36" cy="78" rx="17.4" ry="22.4" fill="none" stroke="#C5CCE0" strokeOpacity=".55" strokeWidth="1.2" />
      <ellipse cx="33" cy="78" rx="10" ry="15" fill="#262A35" />
      {[[30, 70], [35, 76], [30, 82], [36, 88], [31, 63], [36, 69], [31, 76], [36, 82]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.5" fill="#8B93AE" />)}
      <circle cx="112" cy="92" r="9" fill="url(#lbGlow)" /><circle cx="112" cy="92" r="3.2" fill="#16825A" />
      {[0, 1, 2].map((i) => <path key={i} className="lp-ring" d={`M${14 - i * 9} ${60 - i * 5} q-8 ${18 + i * 5} 0 ${36 + i * 10}`} fill="none" stroke="#3358F4" strokeWidth="3.5" strokeLinecap="round" style={{ animationDelay: `${i * 0.4}s` }} />)}
    </svg>
  );
}

function Loader({ dark, onDone }) {
  const [pct, setPct] = useState(0);
  const [out, setOut] = useState(false);
  const cardEls = useRef([]);
  // The cards circle the earbuds: ahead of the canvas (z 20) on the near side, behind it (z 5) on the far side.
  useEffect(() => {
    const still = reducedMotion();
    const t0 = performance.now();
    const place = () => {
      const w = window.innerWidth;
      const rx = Math.min(w * 0.4, 470), ry = Math.min(window.innerHeight * 0.07, 60);
      const base = still ? 0.4 : ((performance.now() - t0) / 1000) * (Math.PI * 2 / 24);
      cardEls.current.forEach((el, i) => {
        if (!el) return;
        const th = base + (i * Math.PI * 2) / cardEls.current.length;
        const front = (Math.cos(th) + 1) / 2; // 1 = nearest
        const x = Math.sin(th) * rx, y = Math.cos(th) * ry;
        const sc = 0.72 + 0.34 * front;
        el.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${sc.toFixed(3)})`;
        el.style.opacity = String((0.35 + 0.65 * front).toFixed(2));
        el.style.zIndex = Math.cos(th) > 0 ? "20" : "5";
        el.style.filter = front < 0.5 ? `blur(${((0.5 - front) * 2.4).toFixed(1)}px)` : "none";
      });
    };
    place();
    if (still) return undefined;
    const iv = setInterval(place, 24);
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    const quick = reducedMotion();
    const dur = quick ? 500 : 4200;
    let ready = false, iv = 0, timer = 0;
    const fonts = document.fonts?.ready ?? Promise.resolve();
    const loaded = document.readyState === "complete" ? Promise.resolve() : new Promise((res) => window.addEventListener("load", res, { once: true }));
    Promise.all([fonts, loaded]).then(() => { ready = true; });
    const cap = setTimeout(() => { ready = true; }, 4000);
    const t0 = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / dur);
      let p = 1 - Math.pow(1 - k, 2.2);
      if (!ready) p = Math.min(p, 0.92);
      setPct(Math.round(p * 100));
      if (p >= 1) { clearInterval(iv); setOut(true); timer = setTimeout(onDone, quick ? 150 : 1050); }
    };
    iv = setInterval(tick, 33); // a timer, not rAF: the 3D scene under the loader can starve animation frames
    return () => { clearInterval(iv); clearTimeout(timer); clearTimeout(cap); };
  }, [onDone]);
  const CARDS = [
    [Calculator, "Try the maths", "36% a year"],
    [Languages, "Auto language", "Hindi · বাংলা · English"],
    [Smartphone, "No app", "just open the page"],
    [Headphones, "Only you hear", "a whisper in your ear"],
    [Lock, "No audio saved", "on our server"],
  ];
  return (
    <div role="status" aria-label="Loading Birbal" className={cn("lp-loader fixed inset-0 z-[100] overflow-hidden", dark ? "dark bg-[#15161A] text-[#EDEEF2]" : "bg-[#E8EAEF] text-ink", out && "is-out")}>
      <div aria-hidden="true" className="absolute inset-0 dark:hidden [background-image:radial-gradient(60%_55%_at_50%_46%,#F7F8FB,transparent_75%)]" />
      <div aria-hidden="true" className="absolute inset-0 hidden dark:block [background-image:radial-gradient(60%_55%_at_50%_46%,#2A2C33,transparent_75%)]" />
      <div className="lp-load-core absolute inset-0">
        {/* the stage: real 3D earbuds in the middle, cards orbiting them (behind, then in front) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bottom-[20vh] z-10">
          <div className="lp-world absolute left-1/2 top-1/2 h-0 w-0">
            <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 opacity-30">
              {[0, 1.1, 2.2].map((d) => <span key={d} className="lp-load-ring absolute left-1/2 top-1/2 -ml-[130px] -mt-[130px] block h-[260px] w-[260px] rounded-full border border-azure/60" style={{ animationDelay: `${d}s` }} />)}
            </div>
            <div className="lp-bigbuds absolute left-1/2 top-0 flex items-center justify-center">
              <LoaderBud className="lp-turn-a relative -mr-[2%] h-full w-auto [scale:-1_1]" />
              <LoaderBud className="lp-turn-b relative -ml-[2%] h-full w-auto" />
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bottom-[20vh]">
          {CARDS.map(([Icon, title, sub], i) => (
            <div key={title} ref={(el) => { cardEls.current[i] = el; }} className="absolute left-1/2 top-1/2 will-change-transform" style={{ opacity: 0 }}>
              <div className="flex w-[184px] items-center gap-3 rounded-[20px] border border-white/70 bg-white/85 px-3.5 py-3 text-ink shadow-[0_24px_50px_-24px_rgba(20,24,43,.45)] backdrop-blur dark:border-white/10 dark:bg-[#23252C]/85 dark:text-[#EDEEF2]">
                <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-ink text-white dark:bg-[#EDEEF2] dark:text-[#15161A]"><Icon className="h-[17px] w-[17px]" strokeWidth={1.8} /></span>
                <span className="grid min-w-0 text-left leading-tight"><b className="text-[13px] font-semibold">{title}</b><small className="truncate text-[11px] text-ink-soft dark:text-white/60">{sub}</small></span>
              </div>
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-[6vh] flex flex-col items-center px-6">
          <div className="leading-none"><Wordmark className="text-[34px]" /></div>
          <p className="mb-4 mt-2 text-[12px] font-semibold uppercase tracking-[0.2em] text-ink-soft dark:text-white/55" key={Math.floor(pct / 26)}><span className="lp-pop inline-block">{GREET[Math.min(3, Math.floor(pct / 26))]}</span></p>
          {/* a pill slider that fills as the page loads */}
          <div className="relative h-[52px] w-[min(82vw,330px)] rounded-full bg-black/[0.07] p-1.5 shadow-[inset_0_2px_6px_rgba(20,24,43,.12)] dark:bg-white/[0.08]">
            <div className="absolute inset-y-1.5 left-1.5 rounded-full bg-white shadow-[0_6px_16px_-6px_rgba(20,24,43,.4)] dark:bg-[#EDEEF2]" style={{ width: `calc(52px + (100% - 64px) * ${pct / 100})` }}>
              <span className="absolute inset-y-0 left-0 grid w-10 place-items-center text-ink dark:text-[#15161A]"><Ear className="h-[18px] w-[18px]" strokeWidth={1.8} /></span>
            </div>
            <span className="absolute inset-0 grid place-items-center text-[12px] font-semibold uppercase tracking-[0.16em] text-ink-soft dark:text-white/60">
              <span className={pct > 60 ? "opacity-0" : ""}>Opening ear</span>
            </span>
            <span className="absolute inset-y-0 right-5 grid place-items-center text-[13px] font-semibold tabular-nums text-ink dark:text-white">{pct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const root = useRef(null);
  const [dark, setDark] = useState(() => { try { return localStorage.getItem("birbal.theme") === "dark"; } catch { return false; } });
  const [loading, setLoading] = useState(true);
  const doneLoading = useCallback(() => setLoading(false), []);
  useEffect(() => {
    document.documentElement.classList.toggle("lp-loading", loading);
    return () => document.documentElement.classList.remove("lp-loading");
  }, [loading]);
  const toggleTheme = useCallback(() => setDark((d) => { const n = !d; try { localStorage.setItem("birbal.theme", n ? "dark" : "light"); } catch { /* private mode */ } return n; }), []);
  useEffect(() => {
    document.documentElement.classList.toggle("lp-dark-html", dark);
    return () => document.documentElement.classList.remove("lp-dark-html");
  }, [dark]);
  useEffect(() => {
    document.title = "Birbal – a whisper in your ear before you say haan";
    document.documentElement.classList.add("is-landing"); // larger graph-paper squares on this page only
    return () => document.documentElement.classList.remove("is-landing");
  }, []);
  // One scroll listener feeds the progress bar and the parallax drift (--sy).
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const bar = document.getElementById("lp-progress");
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
        root.current?.style.setProperty("--sy", String(Math.round(y)));
        if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      });
    };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); };
  }, []);
  return (
    <div id="top" ref={root} className={cn("relative isolate overflow-x-clip", dark && "dark lp-dark", loading && "lp-paused")}>
      {loading && <Loader dark={dark} onDone={doneLoading} />}
      <a href="#earbuds" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Skip to content</a>
      <ScrollBar />
      <Nav dark={dark} onToggle={toggleTheme} />
      <main>
        <Hero ready={!loading} />
        <Manifesto />
        <Stats />
        <Idea />
        <EarbudsSection />
        <LanguageDetect />
        <Languages_ />
        <Bento />
        <Trust />
        <Who />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
