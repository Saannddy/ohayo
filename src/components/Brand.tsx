import logoUrl from "../assets/logo.png";

/** おはよう in the cover's sticker letters: lavender, pink, coral, butter. */
const WORDMARK: { ch: string; color: string }[] = [
  { ch: "お", color: "rgb(var(--lav))" },
  { ch: "は", color: "rgb(var(--pnk))" },
  { ch: "よ", color: "rgb(var(--crl))" },
  { ch: "う", color: "rgb(var(--btr))" },
];

export function Brand() {
  return (
    <div className="px-4 pt-5 pb-4 flex items-center gap-3 flex-shrink-0">
      <img
        src={logoUrl}
        alt=""
        draggable={false}
        className="w-11 h-11 rounded-[14px] shadow-sticker flex-shrink-0"
      />
      <div className="min-w-0">
        <div className="brand-jp text-[26px]" aria-label="Ohayo">
          {WORDMARK.map(({ ch, color }) => (
            <span key={ch} style={{ color }}>{ch}</span>
          ))}
        </div>
        <div className="mt-1.5 text-[9.5px] font-semibold uppercase tracking-[0.28em] text-m-put/90">
          The API Waker
        </div>
      </div>
    </div>
  );
}
