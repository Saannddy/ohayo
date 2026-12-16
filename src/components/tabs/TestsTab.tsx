import { useState } from "react";
import { Check, FlaskConical, LoaderCircle, Wand2, X } from "lucide-react";
import { useAppStore } from "../../store/appStore";
import { editorRequest } from "../../lib/editor";
import { runCase, type CaseResult } from "../../lib/testing/runner";
import { baseName } from "../../lib/folders";
import type { Protocol } from "../../types";

const TEMPLATES: Record<Protocol, object> = {
  http:    { status: 200, maxMs: 1500, headers: { "content-type": "application/json" }, json: { "$.status": "ok" } },
  graphql: { status: 200, maxMs: 1500, json: { "$.data": { exists: true } } },
  trpc:    { status: 200, maxMs: 1500, json: { "$.result.data": { exists: true } } },
  grpc:    { status: 200, maxMs: 1500, json: { "$": { type: "object" } } },
};

/** The request's `expect` block, and a one-off run to try it. */
export function TestsTab() {
  const { proto, setProto, activeRequestPath } = useAppStore();
  const [result, setResult] = useState<CaseResult | null>(null);
  const [busy, setBusy] = useState(false);

  let parseError = "";
  if (proto.expect.trim()) {
    try { JSON.parse(proto.expect); } catch (e) { parseError = (e as Error).message; }
  }

  const runCheck = async () => {
    const s = useAppStore.getState();
    setBusy(true);
    try {
      const name = activeRequestPath ? baseName(activeRequestPath) : "Unsaved request";
      setResult(await runCase(editorRequest(name), name, s.activeVars(), s.collectionRoot));
    } catch (e) {
      setResult(null);
      alert(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-[1.3fr_1fr] gap-3 py-3">
      <div className="flex flex-col gap-1.5 min-w-0">
        <div className="flex items-center gap-2">
          <span className="eyebrow">Expect</span>
          <button onClick={() => setProto({ expect: JSON.stringify(TEMPLATES[proto.protocol], null, 2) })} className="btn-ghost h-6 text-[11px] ml-auto">
            <Wand2 size={11} /> Template
          </button>
        </div>
        <textarea
          value={proto.expect}
          onChange={(e) => setProto({ expect: e.target.value })}
          placeholder={`{\n  "status": 200,\n  "json": { "$.ok": true }\n}`}
          spellCheck={false}
          aria-label="Test expectations (JSON)"
          aria-invalid={!!parseError}
          className={`input-base font-mono text-xs resize-none h-[84px] leading-relaxed select-text ${parseError ? "border-danger/50" : ""}`}
        />
        <p className={`text-[11px] ${parseError ? "text-danger" : "text-text-muted"}`}>
          {parseError ? `Not valid JSON: ${parseError}` : "status · maxMs · headers · bodyContains · json paths. Empty = any 2xx passes."}
        </p>
      </div>

      <div className="flex flex-col gap-1.5 min-w-0">
        <div className="flex items-center gap-2">
          <span className="eyebrow">Result</span>
          {result && (
            <span className={`text-[11px] font-semibold ${result.pass ? "text-success" : "text-danger"}`}>
              {result.pass ? "PASS" : "FAIL"} · {result.status ?? "no response"} · {Math.round(result.elapsedMs)} ms
            </span>
          )}
          <button onClick={runCheck} disabled={busy || !!parseError} className="btn-secondary h-6 text-[11px] ml-auto disabled:opacity-40 disabled:cursor-not-allowed">
            {busy ? <LoaderCircle size={11} className="animate-spin" /> : <FlaskConical size={11} className="text-accent" />}
            Run check
          </button>
        </div>
        <div className="h-[84px] overflow-y-auto rounded-xl border border-border/70 bg-log-bg px-2.5 py-1.5">
          {!result ? (
            <p className="text-[11px] text-text-muted mt-1">Sends the request once and checks it. Doesn't touch the log.</p>
          ) : (
            result.checks.map((k, i) => (
              <div key={i} className="flex items-start gap-2 py-1 text-[11px] leading-snug">
                {k.pass ? <Check size={12} className="text-success mt-px flex-shrink-0" /> : <X size={12} className="text-danger mt-px flex-shrink-0" />}
                <span className="font-mono text-text-primary flex-shrink-0">{k.name}</span>
                <span className={`truncate ${k.pass ? "text-text-muted" : "text-danger"}`} title={`expected ${k.expected}, got ${k.actual}`}>
                  {k.pass ? k.actual : `expected ${k.expected}, got ${k.actual}`}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
