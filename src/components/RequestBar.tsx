import { BellRing, Square } from "lucide-react";
import { Dropdown } from "./Dropdown";
import { useAppStore } from "../store/appStore";
import { useScheduler } from "../hooks/useScheduler";
import { StatusDot } from "./StatusDot";
import { METHOD_COLORS, METHOD_BG } from "../theme/tokens";
import type { HttpMethod, Protocol } from "../types";
import { DEFAULT_METHOD, PROTOCOLS } from "../lib/requestFile";
import { MOD, useHotkey } from "../lib/shortcuts";
import { cadence } from "../lib/cadence";

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];
const TRPC_KINDS = ["QUERY", "MUTATION"];

const PLACEHOLDER: Record<Protocol, string> = {
  http:    "https://my-app.onrender.com/health",
  graphql: "https://my-app.com/graphql",
  trpc:    "https://my-app.com/api/trpc/user.byId",
  grpc:    "localhost:50051 or https://api.my-app.com",
};

export function RequestBar() {
  const { url, method, isRunning, setUrl, setMethod, mode, interval, count, stopTime, proto, setProto } = useAppStore();
  const protocol = proto.protocol;
  const methods: string[] = protocol === "http" ? METHODS : protocol === "trpc" ? TRPC_KINDS : [];

  const switchProtocol = (p: Protocol) => {
    setProto({ protocol: p });
    const valid = p === "http" ? (METHODS as string[]) : p === "trpc" ? TRPC_KINDS : [];
    if (!valid.includes(method)) setMethod(DEFAULT_METHOD[p]);
  };
  const { startScheduler, stopScheduler } = useScheduler();

  const validate = (): string | null => {
    if (!url.trim()) return protocol === "grpc" ? "Please enter the server address." : "Please enter a URL.";
    if (protocol === "grpc" && !proto.grpcMethod.trim()) return "Pick a gRPC method in the Message tab.";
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
        {/* Protocol chip */}
        <Dropdown
          value={protocol}
          onChange={switchProtocol}
          disabled={isRunning}
          ariaLabel="Protocol"
          title="Protocol"
          menuWidth={150}
          options={PROTOCOLS.map((p) => ({ value: p.value, label: p.label }))}
          renderValue={(o) => o?.label}
          className="flex-shrink-0 h-10 pl-3 pr-2.5 rounded-xl text-[13px] font-semibold text-text-secondary bg-surface hover:text-text-primary"
        />

        {/* Method chip (HTTP verbs, or tRPC query / mutation) */}
        {methods.length > 0 && (
          <Dropdown
            value={method}
            onChange={(m) => setMethod(m)}
            disabled={isRunning}
            ariaLabel={protocol === "trpc" ? "tRPC procedure type" : "HTTP method"}
            menuWidth={168}
            options={methods.map((m) => ({ value: m, label: <MethodPill method={m} /> }))}
            renderValue={() => method}
            className={`flex-shrink-0 h-10 ${protocol === "trpc" ? "w-[124px]" : "w-[104px]"} pl-3.5 pr-3 rounded-xl font-semibold text-sm tracking-wide
              ${METHOD_COLORS[method] ?? "text-text-primary"} ${METHOD_BG[method] ?? "bg-surface"}`}
            chevronClassName="opacity-70"
          />
        )}

        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !isRunning && handleSend()}
          placeholder={PLACEHOLDER[protocol]}
          disabled={isRunning}
          spellCheck={false}
          aria-label={protocol === "grpc" ? "Server address" : "Request URL"}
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

function MethodPill({ method }: { method: string }) {
  return (
    <span className={`inline-flex items-center h-6 px-2 rounded-lg text-xs font-semibold tracking-wide ${METHOD_COLORS[method]} ${METHOD_BG[method]}`}>
      {method}
    </span>
  );
}
