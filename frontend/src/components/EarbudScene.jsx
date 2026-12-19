// The home page's 3D hero: a pair of white, glossy earbuds floating in front of quiet concentric
// rings, built from plain geometry (no model file, nothing downloaded). Move the pointer and they
// turn toward it; drag to spin them; every few seconds a "whisper" leaves the speakers and the
// rings light up outward, then fade.
//
// Loaded lazily (Landing.jsx), so three.js never reaches the app screen. It pauses when offscreen
// or when the tab is hidden, stays still under reduced motion, and the caller shows a flat
// picture if WebGL isn't available. Purely decorative: it changes nothing in the app.

import {
  AdditiveBlending, AmbientLight, ACESFilmicToneMapping, CapsuleGeometry, Clock, Color, CylinderGeometry, DirectionalLight,
  DoubleSide, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera,
  PMREMGenerator, PointLight, RingGeometry, Scene, SphereGeometry, TorusGeometry, Vector2, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useEffect, useRef } from "react";

const AMBER = new Color("#F7C65B");
const IDLE = new Color("#6F8BFF");

/** A smooth tapered stem: a lathe profile that narrows toward a rounded end. */
function stemGeometry() {
  const pts = [];
  const top = 0.15, bottom = -1.12, rTop = 0.165, rBot = 0.105;
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    pts.push(new Vector2(rTop + (rBot - rTop) * (t * t * (3 - 2 * t)), top + (bottom - top) * t));
  }
  for (let i = 1; i <= 10; i += 1) {
    const a = (i / 10) * (Math.PI / 2);
    pts.push(new Vector2(rBot * Math.cos(a), bottom - rBot * Math.sin(a)));
  }
  return new LatheGeometry(pts, 64);
}

/** One earbud, built for the right ear: speaker pointing toward -x, stem down. */
function makeBud(m) {
  const bud = new Group();
  const head = new Mesh(new SphereGeometry(0.5, 72, 56), m.body);
  head.scale.set(1.02, 1, 0.9); head.position.set(0, 0.28, 0); bud.add(head);

  const stem = new Mesh(stemGeometry(), m.body);
  stem.scale.set(1, 1, 0.8); stem.position.set(0.2, 0.02, 0); stem.rotation.z = 0.1; bud.add(stem);

  // Silicone tip, the speaker opening and a thin chrome ring around it.
  const tip = new Mesh(new SphereGeometry(0.3, 56, 40), m.tip);
  tip.scale.set(0.78, 1, 1); tip.position.set(-0.47, 0.24, 0.02); bud.add(tip);
  const hole = new Mesh(new CylinderGeometry(0.135, 0.135, 0.04, 48), m.dark);
  hole.rotation.z = Math.PI / 2; hole.position.set(-0.69, 0.24, 0.02); bud.add(hole);
  const rim = new Mesh(new TorusGeometry(0.15, 0.012, 16, 72), m.chrome);
  rim.rotation.y = Math.PI / 2; rim.position.set(-0.7, 0.24, 0.02); bud.add(rim);
  const glow = new Mesh(new TorusGeometry(0.19, 0.006, 8, 72), m.glow);
  glow.rotation.y = Math.PI / 2; glow.position.set(-0.7, 0.24, 0.02); bud.add(glow);

  // A chrome sensor on the head and a slim force strip down the stem.
  const sensor = new Mesh(new SphereGeometry(0.03, 20, 14), m.dark);
  sensor.position.set(0.2, 0.62, 0.34); bud.add(sensor);
  const strip = new Mesh(new CapsuleGeometry(0.012, 0.42, 8, 16), m.dark);
  strip.position.set(0.3, -0.45, 0.085); strip.rotation.z = 0.1; strip.scale.set(1, 1, 0.5); bud.add(strip);
  return bud;
}

export default function EarbudScene({ className = "", onFail }) {
  const host = useRef(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch { onFail?.(); return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    const canvas = renderer.domElement;
    canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab";
    canvas.setAttribute("aria-hidden", "true");
    el.appendChild(canvas);

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 1.15;
    const camera = new PerspectiveCamera(28, 1, 0.1, 60);
    camera.position.set(0, 0, 12);

    scene.add(new AmbientLight(0xffffff, 0.25));
    const key = new DirectionalLight(0xffffff, 2.4); key.position.set(3, 5, 6); scene.add(key);
    const rimA = new PointLight("#4A6BFF", 45, 16, 2); rimA.position.set(-5, 1.5, 2); scene.add(rimA);
    const rimC = new PointLight("#FF7A5C", 22, 16, 2); rimC.position.set(5, -2, 2.5); scene.add(rimC);

    const mats = {
      body: new MeshPhysicalMaterial({ color: "#F7F8FB", roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: new Color("#DCE3F5") }),
      tip: new MeshPhysicalMaterial({ color: "#ECEEF4", roughness: 0.85, metalness: 0 }),
      dark: new MeshPhysicalMaterial({ color: "#2B3042", roughness: 0.7, metalness: 0.2 }),
      chrome: new MeshPhysicalMaterial({ color: "#C9CFDC", roughness: 0.2, metalness: 1 }),
      glow: new MeshBasicMaterial({ color: IDLE, toneMapped: false }),
    };

    const pair = new Group(); pair.scale.setScalar(2); scene.add(pair);
    const right = makeBud(mats);
    right.position.set(1.05, 0.05, 0); right.rotation.set(0, -0.4, -0.14);
    const left = makeBud(mats);
    left.scale.x = -1; left.position.set(-1.05, -0.12, 0); left.rotation.set(0, 0.4, 0.14);
    pair.add(right, left);

    // Sound rings leaving each speaker.
    const ringMat = () => new MeshBasicMaterial({ color: "#6F8BFF", transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false });
    const puffs = [];
    [right, left].forEach((bud) => {
      for (let i = 0; i < 3; i += 1) {
        const m = new Mesh(new TorusGeometry(0.2, 0.01, 8, 72), ringMat());
        m.rotation.y = Math.PI / 2; m.position.set(-0.7, 0.24, 0.02); bud.add(m); puffs.push({ m, i });
      }
    });

    // Quiet concentric rings behind the pair; a whisper lights them up from the middle outward.
    const halos = [];
    [2.1, 2.6, 3.1].forEach((r, i) => {
      const m = new Mesh(new RingGeometry(r - 0.008, r + 0.008, 160), new MeshBasicMaterial({ color: "#3358F4", transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }));
      m.position.z = -1.5; scene.add(m); halos.push({ m, i });
    });

    const size = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      pair.scale.setScalar(MathUtils.clamp(2 * Math.min(1, (w / h) / 1.55), 1.15, 2));
      camera.position.z = w / h < 0.9 ? (12 / Math.max(0.62, w / h)) * 0.95 : 12;
    };
    size();
    const ro = new ResizeObserver(() => { size(); if (still) renderer.render(scene, camera); });
    ro.observe(el);

    // Pointer: follow while hovering, spin while dragging, spring back on release.
    const want = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
    let drag = false, lastX = 0, spin = 0, spinV = 0;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      want.x = MathUtils.clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      want.y = MathUtils.clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      if (drag) { spinV = (e.clientX - lastX) * 0.012; spin += spinV; lastX = e.clientX; }
    };
    const down = (e) => { drag = true; lastX = e.clientX; canvas.style.cursor = "grabbing"; canvas.setPointerCapture?.(e.pointerId); };
    const up = () => { drag = false; canvas.style.cursor = "grab"; };
    const leave = () => { want.x = 0; want.y = 0; };
    if (!still) {
      el.addEventListener("pointermove", move); canvas.addEventListener("pointerdown", down);
      window.addEventListener("pointerup", up); el.addEventListener("pointerleave", leave);
    }

    let running = !still, visible = true, raf = 0;
    let introT0 = 0;
    const clock = new Clock();
    const frame = () => {
      raf = 0;
      if (!running || !visible || document.hidden) return;
      const t = clock.getElapsedTime();
      cur.x += (want.x - cur.x) * 0.06; cur.y += (want.y - cur.y) * 0.06;
      if (!drag) { spin += spinV; spinV *= 0.92; spin *= 0.985; }
      // Intro: the buds rise from below, turning, and settle (ease-out with a small overshoot).
      // The intro clock waits while the opening screen is up.
      if (document.documentElement.classList.contains("lp-loading")) introT0 = t;
      const k = Math.min(1, (t - introT0) / 1.9), e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
      // Scroll: as the page moves on, the pair lifts and turns away.
      const sc = MathUtils.clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1);
      pair.rotation.y = cur.x * 0.5 + Math.sin(t * 0.5) * 0.12 + spin + (1 - e) * 1.9 + sc * 0.9;
      pair.rotation.x = cur.y * 0.22 - sc * 0.25;
      pair.position.y = -0.35 + Math.sin(t * 1.1) * 0.08 - (1 - e) * 4 + sc * 0.9;
      right.position.y = 0.05 + Math.sin(t * 1.4 + 1) * 0.05; left.position.y = -0.12 + Math.sin(t * 1.3 + 2) * 0.05;
      // A whisper every ~4.6 s: rings leave the speakers, the halos light up from the middle out.
      const phase = (t % 4.6) / 4.6, pulse = phase < 0.5 ? Math.sin((phase / 0.5) * Math.PI) : 0;
      puffs.forEach(({ m, i }) => {
        const k = phase < 0.62 ? MathUtils.clamp((phase - i * 0.07) / 0.5, 0, 1) : 1;
        m.scale.setScalar(1 + k * 1.7); m.material.opacity = k >= 1 || k <= 0 ? 0 : (1 - k) * 0.45;
      });
      halos.forEach(({ m, i }) => {
        const k = MathUtils.clamp(1 - Math.abs(phase * 1.4 - 0.1 - i * 0.14) * 4, 0, 1);
        m.material.opacity = 0.12 + k * 0.5; m.scale.setScalar(1 + k * 0.025);
      });
      mats.glow.color.copy(IDLE).lerp(AMBER, pulse * 0.7);
      rimA.intensity = 45 + pulse * 40;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && running && visible && !document.hidden) { clock.getDelta(); raf = requestAnimationFrame(frame); } };

    if (still) renderer.render(scene, camera); else kick();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { threshold: 0.02 });
    io.observe(el);
    document.addEventListener("visibilitychange", kick);

    return () => {
      running = false; cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", kick);
      el.removeEventListener("pointermove", move); canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up); el.removeEventListener("pointerleave", leave);
      scene.traverse((o) => { o.geometry?.dispose?.(); const mt = o.material; (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => x.dispose()); });
      envRT.dispose(); pmrem.dispose(); renderer.dispose();
      canvas.remove();
    };
  }, [onFail]);
  return <div ref={host} className={className} />;
}
