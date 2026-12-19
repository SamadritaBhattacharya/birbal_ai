/** Birbal: a clean, light interface (19 Dec 2026). Cool off-white page, white cards with soft
 * layered shadows, one near-black navy for type and primary buttons, an azure accent, coral for
 * "the real cost", green for "saved", amber for "ask". Token names are kept from the poster
 * look so every screen follows when a value changes.
 * Contrast (WCAG AA, paper / card): ink 16.6 / 17.6, ink-soft 5.6 / 6.0, sindoor 4.9 / 5.2,
 * bank 4.6 / 5.0, azure 5.4 / 5.8; ink on haldi 10.4; paper on ink 16.6. */
export default {
  darkMode: "class", // the home page has a dark theme (a .dark class on its root); the app screens stay light for now
  content: ["./index.html", "./sign.html", "./agreement.html", "./src/**/*.{js,jsx}"],
  theme: {
    // From 900px the column is centred and Try a demo sits beside it; from 1280px the
    // deck's poster sits on the left, so a laptop recording looks like the pitch.
    screens: { lg: "900px", xl: "1280px" },
    colors: {
      transparent: "transparent",
      inherit: "inherit",
      current: "currentColor",
      white: "#fff",
      ink: "#14182B",        // near-black navy: type, primary buttons, the listening pill
      paper: "#F5F7FB",      // the page: a cool off-white
      grid: "#E9ECF5",       // faint decorative lines
      haldi: "#F7C65B",      // amber: the "say this" bar, money words, the ask card
      sindoor: "#C93C37",    // coral: the real cost, their figure
      bank: "#16825A",       // green: the cheaper option, your balance, saved
      ledger: "#A92F2A",     // deep coral, used sparingly
      azure: "#3358F4",      // the one accent: links, focus, the live dot
      mist: "#EEF1FA",       // quiet fills behind icons and chips
      "ink-soft": "#5B6280", // secondary text
      rule: "#E3E7F1",       // borders and dividers
      card: "#FFFFFF",       // a card resting on the page
    },
    fontFamily: {
      // Latin faces first; Devanagari and Bengali fall through to Baloo and Hind.
      poster: ['"Bricolage Grotesque"', '"Baloo 2"', '"Baloo Da 2"', "system-ui", "sans-serif"],
      display: ['"Bricolage Grotesque"', '"Baloo 2"', '"Baloo Da 2"', "system-ui", "sans-serif"],
      serif: ["Figtree", "Hind", '"Hind Siliguri"', "system-ui", "sans-serif"],
      mono: ["Figtree", "Hind", '"Hind Siliguri"', "system-ui", "sans-serif"],
      body: ["Figtree", "Hind", '"Hind Siliguri"', "system-ui", "sans-serif"],
    },
    fontSize: {
      xs: ["12px", "1.4"],
      sm: ["14px", "1.4"],
      base: ["16px", "1.5"],
      lg: ["20px", "1.25"],
      xl: ["28px", "1.1"],
      "2xl": ["44px", "1"],
      "3xl": ["72px", "0.95"],
      "4xl": ["96px", "0.88"],
    },
    extend: {
      minHeight: { tap: "48px" },
      height: { tap: "48px" },
      width: { tap: "48px" },
      maxWidth: { column: "480px" },
      borderRadius: { DEFAULT: "12px" },
      boxShadow: {
        // One soft, layered elevation scale; no hard offsets.
        edge: "0 1px 2px rgba(20, 24, 43, 0.04), 0 6px 18px -8px rgba(20, 24, 43, 0.10)",
        "edge-ink": "0 8px 20px -8px rgba(20, 24, 43, 0.55)",
        "edge-rust": "0 8px 20px -8px rgba(201, 60, 55, 0.55)",
        pin: "0 1px 2px rgba(20, 24, 43, 0.05), 0 12px 28px -12px rgba(20, 24, 43, 0.18)",
        float: "0 1px 2px rgba(20, 24, 43, 0.05), 0 14px 32px -14px rgba(20, 24, 43, 0.22)",
        soft: "0 1px 2px rgba(20, 24, 43, 0.05)",
        lift: "0 24px 48px -20px rgba(20, 24, 43, 0.35)",
        device: "0 2px 4px rgba(20, 24, 43, 0.06), 0 30px 60px -24px rgba(20, 24, 43, 0.35), 0 60px 90px -40px rgba(51, 88, 244, 0.25)",
      },
      letterSpacing: { label: "0.08em" },
      keyframes: {
        "heard-in": { from: { opacity: "0", filter: "blur(6px)" }, to: { opacity: "1", filter: "blur(0)" } },
        "figure-in": {
          from: { opacity: "0", transform: "translateY(14px) scale(.96)" },
          to: { opacity: "1", transform: "none" },
        },
        "card-in": {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "none" },
        },
        "bar-grow": { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        "stamp-in": {
          from: { opacity: "0", transform: "scale(1.25)" },
          to: { opacity: "1", transform: "none" },
        },
        "speak-glow": {
          "0%,100%": { boxShadow: "0 0 0 3px rgba(230,176,75,.55), 0 0 18px 3px rgba(230,176,75,.30)" },
          "50%": { boxShadow: "0 0 0 4px rgba(230,176,75,.85), 0 0 32px 10px rgba(230,176,75,.55)" },
        },
        rise: { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "none" } },
        breathe: { "0%,100%": { transform: "scale(1)" }, "50%": { transform: "scale(1.035)" } },
        glow: { "0%,100%": { opacity: ".5", transform: "scale(1)" }, "50%": { opacity: ".9", transform: "scale(1.08)" } },
        sheen: { from: { backgroundPosition: "200% 0" }, to: { backgroundPosition: "-200% 0" } },
        ripple: {
          from: { opacity: ".55", transform: "scale(.6)" },
          to: { opacity: "0", transform: "scale(1.5)" },
        },
      },
      animation: {
        "heard-in": "heard-in 420ms ease-out both",
        "figure-in": "figure-in 520ms 180ms cubic-bezier(.2,.8,.2,1) both",
        "card-in": "card-in 460ms cubic-bezier(.2,.8,.2,1) both",
        "bar-grow": "bar-grow 620ms 420ms ease-out both",
        "stamp-in": "stamp-in 260ms ease-out",
        ripple: "ripple 1.8s ease-out infinite",
        "speak-glow": "speak-glow 1.4s ease-in-out infinite",
        rise: "rise 480ms cubic-bezier(.2,.8,.2,1) both",
        breathe: "breathe 4s ease-in-out infinite",
        glow: "glow 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
