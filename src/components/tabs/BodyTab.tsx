import { useAppStore } from "../../store/appStore";

/** Raw HTTP body, or the tRPC input (JSON). */
export function BodyTab() {
  const { body, method, setBody, proto } = useAppStore();
  const trpc = proto.protocol === "trpc";
  const usesBody = trpc || ["POST", "PUT", "PATCH"].includes(method);

  const note = trpc
    ? method === "MUTATION"
      ? "Input is sent as the JSON body of a POST."
      : "Input is sent as ?input=<json> on a GET. Leave empty for procedures without input."
    : usesBody
      ? `Body will be sent with ${method} requests.`
      : `Body is not sent with ${method}. Switch to POST, PUT, or PATCH.`;

  return (
    <div className="flex flex-col gap-2 py-3">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={trpc ? `{\n  "id": 1\n}` : `{\n  "key": "value"\n}`}
        spellCheck={false}
        aria-label={trpc ? "tRPC input" : "Request body"}
        className="input-base font-mono text-xs resize-none h-28 leading-relaxed select-text"
      />
      <p className={`text-[11px] ${usesBody ? "text-text-muted" : "text-warning"}`}>{note}</p>
    </div>
  );
}
