import { useAppStore } from "../../store/appStore";

/** GraphQL document + variables, sent as one JSON POST. */
export function GraphqlTab() {
  const { body, setBody, proto, setProto } = useAppStore();
  let varsError = "";
  if (proto.variables.trim()) {
    try { JSON.parse(proto.variables); } catch (e) { varsError = (e as Error).message; }
  }

  return (
    <div className="grid grid-cols-[1.6fr_1fr] gap-3 py-3">
      <label className="flex flex-col gap-1.5 min-w-0">
        <span className="eyebrow">Query</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={"query Health {\n  status\n}"}
          spellCheck={false}
          className="input-base font-mono text-xs resize-none h-[90px] leading-relaxed select-text"
        />
      </label>
      <label className="flex flex-col gap-1.5 min-w-0">
        <span className="eyebrow">Variables</span>
        <textarea
          value={proto.variables}
          onChange={(e) => setProto({ variables: e.target.value })}
          placeholder={`{\n  "id": "1"\n}`}
          spellCheck={false}
          aria-invalid={!!varsError}
          className={`input-base font-mono text-xs resize-none h-[90px] leading-relaxed select-text ${varsError ? "border-danger/50" : ""}`}
        />
      </label>
      <p className={`col-span-2 -mt-1 text-[11px] ${varsError ? "text-danger" : "text-text-muted"}`}>
        {varsError ? `Variables aren't valid JSON: ${varsError}` : "Sent as a JSON POST: { query, variables }. {{env}} variables work in both boxes."}
      </p>
    </div>
  );
}
