import { useMemo } from "react";
import { useAppStore } from "../store/appStore";
import { TAG_COLORS } from "../theme/tokens";
import type { LogEntry } from "../types";

interface ChipProps {
  label: string;
  value: string;
  unit?: string;
  /** Pastel for the little marker dot. */
  tint: string;
  /** Optional ink for the value. */
  valueColor?: string;
  viz?: React.ReactNode;
}

function StatChip({ label, value, unit, tint, valueColor, viz }: ChipProps) {
  return (
    <div className="flex-1 min-w-0 flex items-end gap-2 bg-surface/70 border border-border/70 rounded-xl px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: `rgb(var(${tint}))` }} />
          <span className="eyebrow truncate">{label}</span>
        </div>
        <div className="text-[22px] font-semibold tabular truncate leading-tight" style={{ color: valueColor ?? "rgb(var(--tp))" }}>
          {value}
          {unit && <span className="ml-0.5 text-[13px] font-medium text-text-muted">{unit}</span>}
        </div>
      </div>
      {viz && <div className="ml-auto flex-shrink-0 pb-1 hidden min-[1180px]:block">{viz}</div>}
    </div>
  );
}

/** Last N results as little pills, oldest → newest: a tiny status page. */
function UptimeStrip({ entries }: { entries: LogEntry[] }) {
  return (
    <div className="flex items-end gap-[3px] h-5" aria-label="Recent results">
      {entries.map((e) => (
        <span
          key={e.id}
          title={e.error ? `#${e.count} error` : `#${e.count} → ${e.status}`}
          className="w-[5px] h-full rounded-full"
          style={{ background: TAG_COLORS[e.tag], opacity: e.tag === "2xx" ? 0.75 : 1 }}
        />
      ))}
    </div>
  );
}

/** Response-time trend for recent successful replies. */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const W = 72, H = 24, max = Math.max(...values), min = Math.min(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 2 - ((v - min) / span) * (H - 4)]);
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-label="Response time trend" className="overflow-visible">
      <polygon points={`0,${H} ${line} ${W},${H}`} fill="rgb(var(--btr) / 0.25)" />
      <polyline points={line} fill="none" stroke="rgb(var(--m-patch))" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="2.4" fill="rgb(var(--m-patch))" />
    </svg>
  );
}

function statusTag(status: number | null): string | undefined {
  if (status == null) return undefined;
  if (status >= 500) return TAG_COLORS["5xx"];
  if (status >= 400) return TAG_COLORS["4xx"];
  if (status >= 300) return TAG_COLORS["3xx"];
  if (status >= 200) return TAG_COLORS["2xx"];
  return undefined;
}

export function StatsRow() {
  const { stats, logEntries } = useAppStore();
  const empty = stats.total === 0;
  const recent = useMemo(() => logEntries.slice(-12), [logEntries]);
  const latencies = useMemo(
    () => logEntries.filter((e) => !e.error).slice(-24).map((e) => e.elapsedMs),
    [logEntries],
  );

  const chips: ChipProps[] = [
    { label: "Total", value: empty ? "—" : String(stats.total), tint: "--lav" },
    {
      label: "Success",
      value: empty ? "—" : stats.successPct.toFixed(1),
      unit: empty ? undefined : "%",
      tint: "--mnt",
      valueColor: empty ? undefined : "rgb(var(--suc))",
      viz: recent.length > 0 ? <UptimeStrip entries={recent} /> : undefined,
    },
    {
      label: "Avg time",
      value: empty ? "—" : stats.avgMs.toFixed(0),
      unit: empty ? undefined : "ms",
      tint: "--btr",
      viz: <Sparkline values={latencies} />,
    },
    {
      label: "Last status",
      value: stats.lastStatus != null ? String(stats.lastStatus) : "—",
      tint: "--pnk",
      valueColor: statusTag(stats.lastStatus),
    },
  ];

  return (
    <div className="flex gap-2">
      {chips.map((c) => <StatChip key={c.label} {...c} />)}
    </div>
  );
}
