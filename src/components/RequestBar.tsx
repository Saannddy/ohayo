import { BellRing, Square } from "lucide-react";
import { Dropdown } from "./Dropdown";
import { useAppStore } from "../store/appStore";
import { useScheduler } from "../hooks/useScheduler";
import { StatusDot } from "./StatusDot";
import { METHOD_COLORS, METHOD_BG } from "../theme/tokens";
import type { HttpMethod } from "../types";
import { MOD, useHotkey } from "../lib/shortcuts";

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

/** "60" → "1 min", "90" → "90 s", "7200" → "2 h". */
function humanSeconds(raw: string): string {
  const n = Number(raw);
  if (!raw || !Number.isFinite(n) || n <= 0) return "? s";
  if (n % 3600 === 0) return `${n / 3600} h`;
  if (n % 60 === 0) return `${n / 60} min`;
  return `${n} s`;
}

/** "every 10 min", "5× every 2 s", "once" — the little cadence note from the cover. */
function cadence(mode: string, interval: string, count: string, stopTime: string): string {
  const every = `every ${humanSeconds(interval)}`;
  if (mode === "single") return "once";
  if (mode === "count") return `${count || "?"}× ${every}`;
  return stopTime ? `${every} until ${stopTime}` : every;
}

export function RequestBar() {
  const { url, method, isRunning, setUrl, setMethod, mode, interval, count, stopTime } = useAppStore();
  const { startScheduler, stopScheduler } = useScheduler();

  const validate = (): string | null => {
    if (!url.trim()) return "Please enter a URL.";
    return null;
  };

  const handleSend = async () => {
    if (isRunning) {
      await stopScheduler();
      return;
    }
    const err = validate();
    if (err) { alert(err); return; }
    try { await startScheduler(); }
    catch (e) { alert(String(e)); }
  };

  useHotkey("Enter", handleSend);

  return (
    <div className="flex items-center gap-2">
      {/* URL pill */}
      <div
        className="flex-1 min-w-0 flex items-center gap-2 h-14 pl-2 pr-4 rounded-2xl bg-card border border-border/80 shadow-card
                   focus-within:border-accent/40 focus-within:ring-4 focus-within:ring-accent/10 transition-[border-color,box-shadow]"
      >
        {/* Method chip */}
        <Dropdown
          value={method}
          onChange={(m) => setMethod(m)}
          disabled={isRunning}
          ariaLabel="HTTP method"
          menuWidth={168}
          options={METHODS.map((m) => ({ value: m, label: <MethodPill method={m} /> }))}
          renderValue={() => method}
          className={`flex-shrink-0 h-10 w-[104px] pl-3.5 pr-3 rounded-xl font-semibold text-sm tracking-wide
            ${METHOD_COLORS[method] ?? "text-text-primary"} ${METHOD_BG[method] ?? "bg-surface"}`}
          chevronClassName="opacity-70"
        />

        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !isRunning && handleSend()}
          placeholder="https://my-app.onrender.com/health"
          disabled={isRunning}
          spellCheck={false}
          aria-label="Request URL"
          className="flex-1 min-w-0 h-10 bg-transparent font-mono text-[13.5px] text-text-primary
                     placeholder:text-text-muted/70 focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed"
        />

        <div className="flex items-center gap-2 flex-shrink-0 pl-1">
          <StatusDot />
          <span className="text-[13px] font-medium text-text-muted whitespace-nowrap tabular">
            {cadence(mode, interval, count, stopTime)}
          </span>
        </div>
      </div>

      {/* Send / Stop */}
      <button
        onClick={handleSend}
        title={`${isRunning ? "Stop" : "Send"} (${MOD}↵)`}
        className={`press flex-shrink-0 h-14 px-6 rounded-2xl inline-flex items-center gap-2 font-semibold text-[15px] ${
          isRunning
            ? "bg-card border border-danger/40 text-danger shadow-card hover:bg-danger/5"
            : "bg-accent text-accent-ink shadow-glow-acc hover:bg-accent-hover"
        }`}
      >
        {isRunning ? <Square size={14} fill="currentColor" /> : <BellRing size={17} />}
        {isRunning ? "Stop" : "Send"}
        <kbd className={`ml-0.5 font-sans text-[11px] font-medium px-1.5 py-0.5 rounded-md ${
          isRunning ? "bg-danger/10 text-danger/80" : "bg-white/20 text-accent-ink/85"
        }`}>{MOD}↵</kbd>
      </button>
    </div>
  );
}

function MethodPill({ method }: { method: HttpMethod }) {
  return (
    <span className={`inline-flex items-center h-6 px-2 rounded-lg text-xs font-semibold tracking-wide ${METHOD_COLORS[method]} ${METHOD_BG[method]}`}>
      {method}
    </span>
  );
}
