// Aceternity-style effects (container scroll, spotlight, flip words, grid background), written
// in plain React + CSS so the home page needs no animation library. Each one is switched off
// under reduced motion and is purely decorative.

import { useEffect, useRef, useState } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The picture starts tipped back and a little small, and settles flat as it scrolls into the
 *  middle of the screen (Aceternity's "container scroll animation"). */
export function ContainerScroll({ children, className = "" }) {
  const ref = useRef(null);
  const tilt = useRef(null);
  const glow = useRef(null);
  useEffect(() => {
    const el = ref.current, inner = tilt.current, halo = glow.current;
    if (!el || !inner) return undefined;
    // Written straight to the element (no CSS variables), so a frame never restyles the whole mock-up.
    const paint = (p) => {
      const e = p * p * (3 - 2 * p); // smoothstep: eases in and out at both ends
      inner.style.transform = `translate3d(0, ${((1 - e) * 36).toFixed(1)}px, 0) rotateX(${((1 - e) * 22).toFixed(2)}deg) scale(${(0.94 + 0.06 * e).toFixed(4)})`;
      if (halo) halo.style.opacity = (0.25 + 0.75 * e).toFixed(3);
    };
    if (reduced()) { paint(1); return undefined; }
    let target = 0, current = null, raf = 0;
    const measure = () => {
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      target = Math.max(0, Math.min(1, (vh * 0.98 - r.top) / (vh * 0.85)));
      if (current === null) current = target;
    };
    // Follow the scroll with a little inertia instead of jumping to it.
    const frame = () => {
      raf = 0;
      current += (target - current) * 0.14;
      if (Math.abs(target - current) < 0.0008) current = target;
      paint(current);
      if (current !== target) raf = requestAnimationFrame(frame);
    };
    const on = () => { measure(); if (!raf) raf = requestAnimationFrame(frame); };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  return (
    <div ref={ref} className={`relative ${className}`} style={{ perspective: "1600px" }}>
      <div ref={glow} aria-hidden="true" className="pointer-events-none absolute inset-x-[8%] bottom-0 h-[40%] rounded-[50%] bg-azure/25 blur-3xl" style={{ opacity: 0.25 }} />
      <div ref={tilt} className="will-change-transform [backface-visibility:hidden]" style={{ transformOrigin: "50% 0%", transform: "translate3d(0, 36px, 0) rotateX(22deg) scale(.94)" }}>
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
