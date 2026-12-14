import { Infinity as InfinityIcon, Repeat, Zap } from "lucide-react";
import { useAppStore } from "../../store/appStore";
import type { ScheduleMode } from "../../types";

interface ModeCard { value: ScheduleMode; label: string; icon: typeof Zap; tip: string; tint: string; ink: string; }

const MODES: ModeCard[] = [
  { value: "single",     label: "Once",       icon: Zap,          tip: "Fire a single request",      tint: "--btr", ink: "--m-patch" },
  { value: "count",      label: "Repeat N",   icon: Repeat,       tip: "Send N times with interval", tint: "--pnk", ink: "--m-delete" },
  { value: "continuous", label: "Continuous", icon: InfinityIcon, tip: "Send until stop time",       tint: "--lav", ink: "--m-post" },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow block mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export function SendModeTab() {
  const {
    mode, interval, count, startTime, stopTime,
    setMode, setInterval, setCount, setStartTime, setStopTime,
  } = useAppStore();

  return (
    <div className="flex flex-col gap-3 py-3">
      {/* Mode cards */}
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Send mode">
        {MODES.map(({ value, label, icon: Icon, tip, tint, ink }) => {
          const active = mode === value;
          return (
            <button
              key={value}
              role="radio"
              aria-checked={active}
              onClick={() => setMode(value)}
              className={`press flex items-center gap-3 p-2.5 rounded-xl border text-left ${
                active
                  ? "bg-accent-soft/60 border-accent/50 ring-4 ring-accent/10"
                  : "bg-card border-border hover:border-lav/60"
              }`}
            >
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `rgb(var(${tint}) / 0.3)`, color: `rgb(var(${ink}))` }}
              >
                <Icon size={17} strokeWidth={2.4} />
              </span>
              <span className="min-w-0">
                <span className={`block text-sm font-semibold ${active ? "text-accent" : "text-text-primary"}`}>{label}</span>
                <span className="block text-[11px] text-text-muted leading-tight truncate">{tip}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Dynamic fields */}
      {mode !== "single" && (
        <div className={`grid gap-3 animate-float-in ${mode === "continuous" ? "grid-cols-3" : "grid-cols-2"}`}>
          <Field label="Every (s)">
            <input
              type="number"
              min="1"
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              placeholder="5"
              className="input-base tabular"
            />
          </Field>

          {mode === "count" ? (
            <Field label="Count (N)">
              <input
                type="number"
                min="1"
                value={count}
                onChange={(e) => setCount(e.target.value)}
                placeholder="10"
                className="input-base tabular"
              />
            </Field>
          ) : (
            <>
              <Field label="From">
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="input-base"
                  title="Leave empty to start now"
                />
              </Field>
              <Field label="Until">
                <input
                  type="time"
                  value={stopTime}
                  onChange={(e) => setStopTime(e.target.value)}
                  className="input-base"
                />
              </Field>
            </>
          )}
        </div>
      )}
    </div>
  );
}
