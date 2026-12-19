// A few shadcn-style primitives (variants as plain class maps) so the home page reads the same
// everywhere. No new dependency: this is the pattern, not the package.

export const cn = (...parts) => parts.filter(Boolean).join(" ");

const BADGE = {
  default: "border-rule bg-white text-ink-soft shadow-soft",
  accent: "border-azure/20 bg-azure/10 text-azure",
  dark: "border-white/15 bg-white/10 text-white",
  success: "border-bank/20 bg-bank/10 text-bank",
};

export function Badge({ variant = "default", className = "", children }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-semibold", BADGE[variant], className)}>
      {children}
    </span>
  );
}

const BTN = {
  default: "bg-ink text-white shadow-edge-ink hover:bg-azure",
  secondary: "bg-mist text-ink hover:bg-rule",
  outline: "border border-rule bg-white text-ink shadow-soft hover:border-ink/30",
  ghost: "text-ink hover:bg-mist",
  light: "bg-white text-ink hover:bg-haldi",
};
const SIZE = { md: "min-h-tap px-6 text-[15px]", lg: "min-h-[52px] px-8 text-[16px]", sm: "min-h-[40px] px-4 text-[14px]" };

export function ButtonLink({ variant = "default", size = "md", className = "", children, ...rest }) {
  return (
    <a {...rest} className={cn("group inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-200", BTN[variant], SIZE[size], className)}>
      {children}
    </a>
  );
}

/** A white card with a hairline border; `hover` lifts it. */
export function Card({ className = "", hover = false, children, ...rest }) {
  return (
    <div {...rest} className={cn("rounded-3xl border border-rule bg-white shadow-float", hover && "transition-all duration-300 hover:-translate-y-1 hover:shadow-lift", className)}>
      {children}
    </div>
  );
}
