// Aceternity-style effects (container scroll, spotlight, flip words, grid background), written
// in plain React + CSS so the home page needs no animation library. Each one is switched off
// under reduced motion and is purely decorative.

import { useEffect, useRef, useState } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The picture starts tipped back and a little small, and settles flat as it scrolls into the
 *  middle of the screen (Aceternity's "container scroll animation"). */
export function ContainerScroll({ children, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const set = (p) => {
      el.style.setProperty("--rot", `${((1 - p) * 24).toFixed(2)}deg`);
      el.style.setProperty("--sc", (0.93 + 0.07 * p).toFixed(3));
      el.style.setProperty("--ty", `${((1 - p) * 36).toFixed(1)}px`);
      el.style.setProperty("--glow", (0.25 + 0.75 * p).toFixed(2));
    };
    if (reduced()) { set(1); return undefined; }
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect(), vh = window.innerHeight;
        set(Math.max(0, Math.min(1, (vh * 0.95 - r.top) / (vh * 0.7))));
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  return (
    <div ref={ref} className={`relative ${className}`} style={{ perspective: "1400px" }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[8%] bottom-0 h-[40%] rounded-[50%] bg-azure/25 blur-3xl" style={{ opacity: "var(--glow, 1)" }} />
      <div className="will-change-transform" style={{ transform: "translateY(var(--ty, 0)) rotateX(var(--rot, 0deg)) scale(var(--sc, 1))", transformOrigin: "50% 0%" }}>
        {children}
      </div>
    </div>
  );
}

/** A soft beam of light from the top corner, easing in once. */
export function Spotlight({ className = "" }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute overflow-hidden ${className}`}>
      <div className="lp-beam absolute -left-[10%] -top-[40%] h-[130%] w-[60%] origin-top-left rounded-[50%] bg-gradient-to-b from-azure/25 via-azure/10 to-transparent blur-3xl" />
      <div className="lp-beam absolute -right-[12%] -top-[44%] h-[120%] w-[50%] origin-top-right rounded-[50%] bg-gradient-to-b from-sindoor/20 via-sindoor/8 to-transparent blur-3xl [--flip:1]" style={{ animationDelay: ".5s" }} />
    </div>
  );
}

/** A faint grid that fades out toward the edges. */
export function GridBackground({ className = "" }) {
  return <div aria-hidden="true" className={`lp-grid-bg pointer-events-none absolute inset-0 ${className}`} />;
}

/** Cycles through words with a soft blur-in (Aceternity's "flip words"). Screen readers get the first word. */
export function FlipWords({ words, interval = 2600, className = "" }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [words.length, interval]);
  return (
    <span className="inline-block">
      <span className="sr-only">{words[0]}</span>
      <span key={i} aria-hidden="true" className={`lp-flip inline-block ${className}`}>{words[i]}</span>
    </span>
  );
}
