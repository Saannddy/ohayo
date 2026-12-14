import { memo } from "react";
import { useAppStore } from "../store/appStore";

/** Four-point sparkle from the cover art. */
function Sparkle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path
        d="M12 0c.9 6.4 5.6 11.1 12 12-6.4.9-11.1 5.6-12 12-.9-6.4-5.6-11.1-12-12C6.4 11.1 11.1 6.4 12 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

function Plus({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 12 12" className={className} style={style} aria-hidden>
      <path d="M6 1.5v9M1.5 6h9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Deterministic night sky: same stars every launch, no per-frame work.
const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    left: `${r(1) * 100}%`,
    top: `${r(2) * 100}%`,
    size: r(3) < 0.8 ? 2 : 3,
    delay: `${(r(4) * 3.6).toFixed(2)}s`,
    tint: r(5) < 0.6 ? "var(--lav)" : r(5) < 0.85 ? "var(--pnk)" : "var(--btr)",
  };
});

/** Pastel background: gradient sky, dot grid, a few sparkles; stars at night. */
export const Sky = memo(function Sky() {
  const isDark = useAppStore((s) => s.isDark);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 dot-grid" />

      {isDark &&
        STARS.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full animate-twinkle"
            style={{
              left: s.left, top: s.top, width: s.size, height: s.size,
              background: `rgb(${s.tint})`, animationDelay: s.delay,
            }}
          />
        ))}

      {/* Corner sparkles, echoing the cover */}
      <Sparkle className="absolute w-5 h-5 text-butter animate-twinkle" style={{ right: "34%", top: 14 }} />
      <Plus className="absolute w-2.5 h-2.5 text-lav/80" style={{ right: "31.5%", top: 34 }} />
      <Sparkle className="absolute w-3.5 h-3.5 text-lav animate-twinkle" style={{ right: "26%", top: 8, animationDelay: "1.4s" }} />
      <Plus className="absolute w-2 h-2 text-pink/80" style={{ right: "23%", top: 30 }} />
    </div>
  );
});
