import { CheckCircle2, Download, FlaskConical, RotateCcw, Square, XCircle } from "lucide-react";
import { useAppStore } from "../store/appStore";
import { useTestStore } from "../store/testStore";
import { reportToJUnit, reportToJson, reportToMarkdown } from "../lib/report/testReport";
import { saveAs, stamp } from "../lib/saveFile";
import { CopyForAI } from "./CopyForAI";
import { TestCaseDetail } from "./TestCaseDetail";
import type { CaseResult } from "../lib/testing/runner";

/** Results of the last test run: summary, per-request list, and the selected case in full. */
export function TestsPage() {
  const { report, live, running, total, selected, select, run, cancel, lastFolder } = useTestStore();
  const collectionRoot = useAppStore((s) => s.collectionRoot);
  const cases = report?.cases ?? live;
  const passed = cases.filter((c) => c.pass).length;
  const failed = cases.length - passed;
  const current = selected !== null ? cases[selected] : null;

  const exportReport = async () => {
    if (!report) return;
    await saveAs("Export test report", `ohayo-tests-${stamp()}`, [
      { name: "Markdown (best for AI)", ext: "md", render: () => reportToMarkdown(report) },
      { name: "JSON", ext: "json", render: () => reportToJson(report) },
      { name: "JUnit XML (CI)", ext: "xml", render: () => reportToJUnit(report) },
    ]);
  };

  if (!running && !report) return <EmptyState canRun={!!collectionRoot} onRun={() => run()} />;

  return (
    <div className="flex-1 flex flex-col gap-3 min-h-0">
      {/* Summary bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-base font-semibold text-text-primary">Test run</span>
        <span className="eyebrow truncate max-w-[200px]" title={report?.folder}>{!report ? "running…" : report.folder === "/" ? "whole collection" : report.folder}</span>
        <Chip tone="success">{passed} passed</Chip>
        <Chip tone={failed ? "danger" : "muted"}>{failed} failed</Chip>
        {report && <Chip tone="muted">{(report.durationMs / 1000).toFixed(1)} s</Chip>}
        {report?.cancelled && <Chip tone="warning">stopped early</Chip>}
        <div className="ml-auto flex items-center gap-2">
          {running ? (
            <button onClick={cancel} className="btn-secondary text-danger"><Square size={11} fill="currentColor" /> Stop</button>
          ) : (
            <button onClick={() => run(lastFolder ?? undefined)} className="btn-secondary"><RotateCcw size={13} className="text-accent" /> Run again</button>
          )}
          <CopyForAI disabled={!report} text={() => (report ? reportToMarkdown(report) : "")} />
          <button onClick={exportReport} disabled={!report} title="Save as Markdown, JSON or JUnit XML" className="btn-secondary disabled:opacity-30 disabled:cursor-not-allowed">
            <Download size={13} /> Export
          </button>
        </div>
      </div>

      {running && (
        <div className="h-1 rounded-full bg-border/60 overflow-hidden" role="progressbar" aria-valuenow={cases.length} aria-valuemax={total || undefined}>
          <div className="h-full bg-accent rounded-full transition-transform duration-300 ease-out origin-left"
            style={{ transform: `scaleX(${total ? cases.length / total : 0.05})` }} />
        </div>
      )}

      <div className="glass-card flex-1 flex min-h-0 overflow-hidden">
        <div className="w-72 flex-shrink-0 border-r border-border/70 flex flex-col bg-surface/40">
          <div className="px-4 h-12 flex items-center border-b border-border/70">
            <span className="eyebrow">Requests · <span className="tabular">{cases.length}{running && total ? ` / ${total}` : ""}</span></span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
            {cases.map((c, i) => <Row key={`${c.file}-${i}`} c={c} active={i === selected} onClick={() => select(i)} />)}
          </div>
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          {current ? <TestCaseDetail c={current} /> : (
            <div className="flex-1 flex flex-col items-center justify-center gap-1">
              <span className="text-sm font-medium text-text-secondary">{failed ? "Pick a request" : running ? "Running…" : "Everything passed"}</span>
              <span className="text-xs text-text-muted">Its checks, request and response show up here.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ c, active, onClick }: { c: CaseResult; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`press flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs border ${
        active ? "bg-card border-border shadow-sticker" : "border-transparent hover:bg-card/70"
      }`}
    >
      {c.pass ? <CheckCircle2 size={14} className="text-success flex-shrink-0" /> : <XCircle size={14} className="text-danger flex-shrink-0" />}
      <span className="truncate flex-1 text-text-secondary font-medium" title={c.file}>{c.name}</span>
      <span className="text-text-muted font-mono tabular">{c.status ?? "ERR"}</span>
      <span className="text-text-muted font-mono tabular w-16 text-right whitespace-nowrap">{Math.round(c.elapsedMs)} ms</span>
    </button>
  );
}

function Chip({ tone, children }: { tone: "success" | "danger" | "warning" | "muted"; children: React.ReactNode }) {
  const ink = { success: "text-success", danger: "text-danger", warning: "text-warning", muted: "text-text-muted" }[tone];
  return <span className={`h-7 px-2.5 inline-flex items-center rounded-full bg-surface border border-border/70 text-xs font-semibold tabular ${ink}`}>{children}</span>;
}

function EmptyState({ canRun, onRun }: { canRun: boolean; onRun: () => void }) {
  return (
    <div className="glass-card flex-1 flex flex-col items-center justify-center gap-3 px-8 text-center">
      <span className="w-12 h-12 rounded-2xl flex items-center justify-center bg-accent-soft text-accent"><FlaskConical size={22} /></span>
      <span className="text-base font-semibold text-text-primary">Test your API</span>
      <p className="text-xs text-text-muted leading-relaxed max-w-md">
        Each request is sent once and checked against its <code className="font-mono text-text-secondary">expect</code> block
        (status, time, headers, JSON values). Requests without one pass on any 2xx.
        Add checks in a request's Tests tab, or have an AI write <code className="font-mono text-text-secondary">.ohy</code> files from <code className="font-mono text-text-secondary">docs/OHY_FORMAT.md</code>.
      </p>
      <button onClick={onRun} disabled={!canRun} className="btn-primary h-9 px-4 text-[13px] disabled:opacity-40 disabled:cursor-not-allowed">
        <FlaskConical size={14} /> Run all tests
      </button>
      {!canRun && <span className="text-[11px] text-text-muted">Open a collection first.</span>}
    </div>
  );
}
