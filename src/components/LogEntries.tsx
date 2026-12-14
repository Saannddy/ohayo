import { useEffect, useRef } from "react";
import { useAppStore } from "../store/appStore";
import { TAG_COLORS, FILTER_LABELS, METHOD_COLORS } from "../theme/tokens";
import type { LogFilter, LogEntry } from "../types";

function entryMatches(e: LogEntry, filter: LogFilter): boolean {
  if (filter === "ALL") return true;
  if (filter === "ERR") return e.tag === "error";
  return e.tag === filter;
}

function EntryLine({ e }: { e: LogEntry }) {
  const tagColor = TAG_COLORS[e.tag] ?? "rgb(var(--ts))";
  const ms = `${e.elapsedMs.toFixed(1).padStart(8)} ms`;
  return (
    <div className="animate-float-in whitespace-pre">
      <span className="text-text-muted">[{e.timestamp}]  #{String(e.count).padStart(4, " ")}  </span>
      {e.tag === "error" ? (
        <>
          <span className="font-semibold" style={{ color: tagColor }}>{"ERROR  "}</span>
          <span className="text-text-muted">{"  —  "}</span>
          <span className="text-text-secondary">{ms}</span>
          <span style={{ color: tagColor }}>{`  ${e.error ?? ""}`}</span>
        </>
      ) : (
        <>
          <span className={`font-medium ${METHOD_COLORS[e.method] ?? "text-text-secondary"}`}>{(e.method ?? "").padEnd(7)}</span>
          <span className="font-semibold" style={{ color: tagColor }}>{`  ${e.status ?? ""}`}</span>
          <span className="text-text-secondary">{`  ${ms}`}</span>
        </>
      )}
    </div>
  );
}

export function LogEntries() {
  const { logEntries, logFilter, setLogFilter } = useAppStore();
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const visible = logEntries.filter((e) => entryMatches(e, logFilter));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const isBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (isBottom) bottomRef.current?.scrollIntoView({ behavior: "instant" });
  }, [visible.length]);

  return (
    <div className="flex flex-col gap-2 min-h-0 flex-1">
      {/* Filter pills */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {FILTER_LABELS.map((f) => {
          const active = f === logFilter;
          return (
            <button
              key={f}
              onClick={() => setLogFilter(f)}
              aria-pressed={active}
              className={`press h-7 px-3 rounded-full text-xs font-medium border ${
                active
                  ? "bg-accent-soft border-accent/40 text-accent"
                  : "bg-card border-border text-text-muted hover:text-text-secondary hover:border-lav/60"
              }`}
            >
              {f === "ALL" ? "All" : f === "ERR" ? "Errors" : f}
            </button>
          );
        })}
        {visible.length > 0 && (
          <span className="ml-auto text-xs text-text-muted tabular">{visible.length} entries</span>
        )}
      </div>

      {/* Log content */}
      <div
        ref={containerRef}
        className="flex-1 min-h-0 overflow-y-auto bg-log-bg border border-border/70 rounded-xl px-3.5 py-3 font-mono text-[11.5px] leading-[1.7] select-text"
      >
        {visible.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center gap-1 font-sans">
            <span className="text-sm font-medium text-text-secondary">All quiet</span>
            <span className="text-xs text-text-muted">
              {logEntries.length === 0 ? "Hit Send and the replies show up here." : "Nothing matches this filter."}
            </span>
          </div>
        ) : (
          visible.map((e) => <EntryLine key={e.id} e={e} />)
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
