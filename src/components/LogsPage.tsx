import { useMemo } from "react";
import { Trash2 } from "lucide-react";
import { useAppStore } from "../store/appStore";
import { TAG_COLORS, METHOD_COLORS } from "../theme/tokens";
import type { LogEntry } from "../types";

function pretty(body: string): string {
  try { return JSON.stringify(JSON.parse(body), null, 2); }
  catch { return body; }
}

export function LogsPage() {
  const { logEntries, selectedLogId, setSelectedLogId, clearLog } = useAppStore();

  const selected = useMemo(
    () => logEntries.find((e) => e.id === selectedLogId) ?? null,
    [logEntries, selectedLogId],
  );

  return (
    <div className="glass-card flex-1 flex min-h-0 overflow-hidden">
      {/* List */}
      <div className="w-72 flex-shrink-0 border-r border-border/70 flex flex-col bg-surface/40">
        <div className="px-4 h-12 flex items-center justify-between border-b border-border/70">
          <span className="eyebrow">
            Responses · <span className="tabular">{logEntries.length}</span>
          </span>
          <button onClick={clearLog} title="Clear log" aria-label="Clear log" className="press w-7 h-7 flex items-center justify-center rounded-lg text-text-muted hover:text-danger hover:bg-danger/10"><Trash2 size={14} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
          {logEntries.length === 0 && <p className="text-xs text-text-muted px-2 mt-3 text-center">No responses yet.</p>}
          {[...logEntries].reverse().map((e) => (
            <Row key={e.id} entry={e} active={e.id === selectedLogId} onClick={() => setSelectedLogId(e.id)} />
          ))}
        </div>
      </div>

      {/* Detail */}
      <div className="flex-1 flex flex-col min-w-0">
        {!selected ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-1">
            <span className="text-sm font-medium text-text-secondary">Pick a response</span>
            <span className="text-xs text-text-muted">Its headers and body show up here.</span>
          </div>
        ) : (
          <Detail entry={selected} />
        )}
      </div>
    </div>
  );
}

function Row({ entry, active, onClick }: { entry: LogEntry; active: boolean; onClick: () => void }) {
  const color = TAG_COLORS[entry.tag];
  return (
    <button
      onClick={onClick}
      className={`press flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs border ${
        active ? "bg-card border-border shadow-sticker" : "border-transparent hover:bg-card/70"
      }`}
    >
      <span className="text-text-muted font-mono tabular w-9">#{entry.count}</span>
      <span
        className="font-semibold font-mono text-[11px] px-1.5 py-0.5 rounded-md"
        style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
      >
        {entry.error ? "ERR" : entry.status}
      </span>
      {entry.error ? (
        <span className="truncate flex-1 text-text-muted" title={entry.error}>{entry.error}</span>
      ) : (
        <span className={`font-medium truncate flex-1 ${METHOD_COLORS[entry.method] ?? "text-text-secondary"}`}>{entry.method}</span>
      )}
      <span className="text-text-muted font-mono tabular">{Math.round(entry.elapsedMs)} ms</span>
    </button>
  );
}

function Detail({ entry }: { entry: LogEntry }) {
  const color = TAG_COLORS[entry.tag];
  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
      {/* Summary */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span
          className="font-semibold text-base font-mono px-2.5 py-0.5 rounded-lg"
          style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
        >
          {entry.error ? "ERROR" : entry.status}
        </span>
        <span className={`font-semibold ${METHOD_COLORS[entry.method] ?? "text-text-secondary"}`}>{entry.method}</span>
        <span className="text-text-muted tabular">{Math.round(entry.elapsedMs)} ms</span>
        <span className="text-text-muted tabular">{entry.timestamp}</span>
        <span className="text-text-muted tabular">#{entry.count}</span>
      </div>
      {entry.url && <div className="text-xs text-text-secondary break-all font-mono select-text">{entry.url}</div>}

      {entry.error && (
        <Section title="Error">
          <pre className="text-xs text-danger whitespace-pre-wrap break-all font-mono select-text bg-danger/5 rounded-xl p-3">{entry.error}</pre>
        </Section>
      )}

      {entry.headers && Object.keys(entry.headers).length > 0 && (
        <Section title="Response headers">
          <div className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-[11px] font-mono bg-log-bg border border-border/70 rounded-xl p-3 select-text">
            {Object.entries(entry.headers).map(([k, v]) => (
              <div key={k} className="contents">
                <span className="text-accent">{k}</span>
                <span className="text-text-secondary break-all">{v}</span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {entry.body !== undefined && (
        <Section title="Response body">
          {entry.body ? (
            <pre className="text-[11px] font-mono text-text-secondary whitespace-pre-wrap break-all bg-log-bg border border-border/70 rounded-xl p-3 max-h-[50vh] overflow-auto select-text">
              {pretty(entry.body)}
            </pre>
          ) : (
            <p className="text-xs text-text-muted italic">Empty body.</p>
          )}
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="eyebrow">{title}</span>
      {children}
    </div>
  );
}
