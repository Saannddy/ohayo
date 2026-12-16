import { Check, X } from "lucide-react";
import type { CaseResult } from "../lib/testing/runner";
import { pretty, redactHeaders } from "../lib/report/format";
import { METHOD_BG, METHOD_COLORS } from "../theme/tokens";

const BADGE: Record<string, string> = { graphql: "GQL", trpc: "TRPC", grpc: "GRPC" };

/** One test case in full: what was checked, what was sent, what came back. */
export function TestCaseDetail({ c }: { c: CaseResult }) {
  const badge = BADGE[c.protocol] ?? c.method;
  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${c.pass ? "text-success bg-success/10" : "text-danger bg-danger/10"}`}>
            {c.pass ? "PASS" : "FAIL"}
          </span>
          <span className="text-sm font-semibold text-text-primary">{c.name}</span>
          <span className="text-xs text-text-muted font-mono truncate">{c.file}</span>
        </div>
        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className={`font-semibold text-[10px] px-1.5 py-0.5 rounded-md ${METHOD_COLORS[badge] ?? "text-text-secondary"} ${METHOD_BG[badge] ?? "bg-surface"}`}>{badge}</span>
          {c.protocol === "grpc" && <span className="font-mono text-text-secondary">{c.method}</span>}
          <span className="font-mono text-text-secondary break-all select-text">{c.url}</span>
        </div>
      </div>

      <Section title={`Checks · ${c.checks.filter((k) => k.pass).length}/${c.checks.length}`}>
        <div className="flex flex-col rounded-xl border border-border/70 bg-log-bg overflow-hidden">
          {c.checks.map((k, i) => (
            <div key={i} className={`grid grid-cols-[18px_minmax(90px,auto)_1fr] gap-x-2.5 items-start px-3 py-2 text-xs ${i ? "border-t border-border/60" : ""}`}>
              {k.pass ? <Check size={14} className="text-success mt-px" /> : <X size={14} className="text-danger mt-px" />}
              <span className="font-mono text-text-primary break-all">{k.name}</span>
              <span className="text-text-muted break-all select-text">
                {k.pass ? <>got <span className="text-text-secondary font-mono">{k.actual}</span></> : (
                  <>expected <span className="text-text-secondary font-mono">{k.expected}</span>, got <span className="text-danger font-mono">{k.actual}</span></>
                )}
              </span>
            </div>
          ))}
        </div>
        {c.defaultCheck && <p className="text-[11px] text-text-muted">No expect block in this file, so only the status was checked.</p>}
      </Section>

      {c.error && (
        <Section title="Error">
          <pre className="text-xs text-danger whitespace-pre-wrap break-all font-mono select-text bg-danger/5 rounded-xl p-3">{c.error}</pre>
        </Section>
      )}
      {c.responseBody !== undefined && (
        <Section title="Response body">
          <Code text={c.responseBody ? pretty(c.responseBody) : "(empty)"} />
        </Section>
      )}
      {c.responseHeaders && Object.keys(c.responseHeaders).length > 0 && (
        <Section title="Response headers"><Headers h={c.responseHeaders} /></Section>
      )}
      {c.requestBody.trim() && <Section title="Request body"><Code text={pretty(c.requestBody)} /></Section>}
      {Object.keys(c.requestHeaders).length > 0 && <Section title="Request headers"><Headers h={redactHeaders(c.requestHeaders)} /></Section>}
    </div>
  );
}

function Code({ text }: { text: string }) {
  return (
    <pre className="text-[11px] font-mono text-text-secondary whitespace-pre-wrap break-all bg-log-bg border border-border/70 rounded-xl p-3 max-h-[40vh] overflow-auto select-text">
      {text}
    </pre>
  );
}

function Headers({ h }: { h: Record<string, string> }) {
  return (
    <div className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-[11px] font-mono bg-log-bg border border-border/70 rounded-xl p-3 select-text">
      {Object.entries(h).map(([k, v]) => (
        <div key={k} className="contents">
          <span className="text-accent">{k}</span>
          <span className="text-text-secondary break-all">{v}</span>
        </div>
      ))}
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
