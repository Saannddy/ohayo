import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

export interface DropdownOption<T extends string> {
  value: T;
  /** What the row shows in the menu. */
  label: ReactNode;
  /** Extra left indent steps (nested folders). */
  indent?: number;
}

interface Props<T extends string> {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  /** What the closed button shows; defaults to the selected option's label. */
  renderValue?: (opt: DropdownOption<T> | undefined) => ReactNode;
  disabled?: boolean;
  ariaLabel: string;
  title?: string;
  align?: "left" | "right";
  /** Classes for the trigger button (size, colors). */
  className?: string;
  chevronClassName?: string;
  menuWidth?: number;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Themed replacement for <select>: a sticker-card menu, keyboard friendly. */
export function Dropdown<T extends string>({
  value, options, onChange, renderValue, disabled, ariaLabel, title,
  align = "left", className = "", chevronClassName = "text-text-muted", menuWidth,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const selectedIdx = Math.max(0, options.findIndex((o) => o.value === value));

  const show = () => {
    if (disabled || !btnRef.current) return;
    setRect(btnRef.current.getBoundingClientRect());
    setActive(selectedIdx);
    setOpen(true);
  };
  const choose = (i: number) => {
    const opt = options[i];
    if (opt && opt.value !== value) onChange(opt.value);
    setOpen(false);
    btnRef.current?.focus();
  };

  // Close on outside click, window resize or scroll; arrow keys / Enter / Esc while open.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !btnRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); setOpen(false); btnRef.current?.focus(); return; }
      if (e.key === "Tab") { setOpen(false); return; }
      if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); }
      if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
      if (e.key === "Home") { e.preventDefault(); setActive(0); }
      if (e.key === "End") { e.preventDefault(); setActive(options.length - 1); }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); choose(active); }
    };
    const close = () => setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  });

  // Keep the highlighted row in view for long lists.
  useLayoutEffect(() => {
    if (open) menuRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const selected = options[selectedIdx];
  const width = menuWidth ?? Math.max(rect?.width ?? 0, 160);
  const left = rect ? (align === "right" ? rect.right - width : rect.left) : 0;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        title={title}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); show(); }
        }}
        className={`press relative inline-flex items-center gap-2 text-left disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      >
        <span className="min-w-0 flex-1 truncate">{renderValue ? renderValue(selected) : selected?.label}</span>
        <ChevronDown size={13} className={`flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""} ${chevronClassName}`} />
      </button>

      {createPortal(
        <AnimatePresence>
          {open && rect && (
            <motion.div
              ref={menuRef}
              id={id}
              role="listbox"
              aria-label={ariaLabel}
              className="fixed z-[60] p-1.5 rounded-2xl bg-card border border-border/80 shadow-pop max-h-72 overflow-y-auto"
              style={{ top: rect.bottom + 6, left, width, transformOrigin: align === "right" ? "top right" : "top left" }}
              initial={{ opacity: 0, scale: 0.97, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.1, ease: EASE_OUT } }}
            >
              {options.map((o, i) => {
                const isSel = o.value === value;
                return (
                  <div
                    key={o.value}
                    data-idx={i}
                    role="option"
                    aria-selected={isSel}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(i)}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl cursor-pointer text-[13px] ${
                      i === active ? "bg-surface" : ""
                    } ${isSel ? "text-text-primary font-medium" : "text-text-secondary"}`}
                    style={o.indent ? { paddingLeft: `${10 + o.indent * 14}px` } : undefined}
                  >
                    <span className="min-w-0 flex-1 truncate">{o.label}</span>
                    <Check size={14} className={`flex-shrink-0 text-accent ${isSel ? "" : "invisible"}`} />
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
