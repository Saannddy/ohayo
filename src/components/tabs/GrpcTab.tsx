import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { FileCode2, RefreshCw, Wand2, X } from "lucide-react";
import { useAppStore } from "../../store/appStore";
import { Dropdown } from "../Dropdown";
import { resolveVars } from "../../lib/vars";
import { resolveProtoPath } from "../../lib/requestFile";
import type { GrpcMethodInfo } from "../../types";

/** gRPC: where the schema comes from, which method, and the request message as JSON. */
export function GrpcTab() {
  const { url, body, setBody, proto, setProto, collectionRoot } = useAppStore();
  const [methods, setMethods] = useState<GrpcMethodInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const target = () => {
    const s = useAppStore.getState();
    return {
      url: resolveVars(s.url, s.activeVars()),
      proto: resolveProtoPath(resolveVars(s.proto.grpcProto, s.activeVars()), s.collectionRoot),
    };
  };

  const load = useCallback(async (refresh: boolean) => {
    const t = target();
    if (!t.url.trim() && !t.proto) { setMethods([]); setError(""); return; }
    setLoading(true);
    try {
      setMethods(await invoke<GrpcMethodInfo[]>("grpc_list_methods", { ...t, refresh }));
      setError("");
    } catch (e) {
      setMethods([]);
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload the method list once typing settles.
  useEffect(() => {
    const id = window.setTimeout(() => load(false), 600);
    return () => window.clearTimeout(id);
  }, [url, proto.grpcProto, load]);

  const pickProto = async () => {
    const file = await open({ multiple: false, title: "Choose a .proto file", filters: [{ name: "Protocol Buffers", extensions: ["proto"] }] });
    if (typeof file !== "string") return;
    const root = collectionRoot?.replace(/[\\/]$/, "");
    // Inside the collection → store it relative, so the collection stays portable.
    setProto({ grpcProto: root && file.startsWith(root + "/") ? file.slice(root.length + 1) : file });
  };

  const fillExample = async () => {
    try {
      setBody(await invoke<string>("grpc_example_message", { ...target(), method: proto.grpcMethod }));
      setError("");
    } catch (e) { setError(String(e)); }
  };

  const selected = methods.find((m) => m.name === proto.grpcMethod);
  const options = methods.map((m) => ({ value: m.name, label: <MethodRow m={m} /> }));
  if (proto.grpcMethod && !selected) options.unshift({ value: proto.grpcMethod, label: <span className="font-mono">{proto.grpcMethod}</span> });

  return (
    <div className="flex flex-col gap-2 py-3">
      <div className="flex items-center gap-2 min-w-0">
        <span className="eyebrow flex-shrink-0">Schema</span>
        {proto.grpcProto ? (
          <span className="inline-flex items-center gap-1.5 h-8 pl-2.5 pr-1 rounded-xl bg-surface border border-border text-xs font-mono text-text-secondary min-w-0" title={proto.grpcProto}>
            <FileCode2 size={13} className="text-lav flex-shrink-0" />
            <span className="truncate max-w-[220px]">{proto.grpcProto}</span>
            <button onClick={() => setProto({ grpcProto: "" })} title="Use server reflection instead" aria-label="Clear proto file"
              className="press w-6 h-6 flex items-center justify-center rounded-lg text-text-muted hover:text-danger hover:bg-danger/10"><X size={12} /></button>
          </span>
        ) : (
          <span className="text-xs text-text-muted">Server reflection</span>
        )}
        <button onClick={pickProto} className="btn-ghost h-8 text-xs flex-shrink-0">
          <FileCode2 size={13} /> {proto.grpcProto ? "Change" : "Use .proto file"}
        </button>

        <span className="eyebrow flex-shrink-0 ml-2">Method</span>
        <Dropdown
          value={proto.grpcMethod}
          onChange={(m) => setProto({ grpcMethod: m })}
          ariaLabel="gRPC method"
          menuWidth={360}
          options={options}
          renderValue={() => proto.grpcMethod
            ? <span className="font-mono truncate">{proto.grpcMethod}</span>
            : <span className="text-text-muted">{loading ? "Loading…" : methods.length ? "Pick a method" : "No methods"}</span>}
          className="flex-1 min-w-0 h-8 px-2.5 rounded-xl bg-input-bg border border-input-border text-xs"
        />
        <button onClick={() => load(true)} title="Reload methods" aria-label="Reload methods"
          className="press w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-xl text-text-muted hover:text-accent hover:bg-accent-soft">
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="relative">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={`{\n  "name": "ohayo"\n}`}
          spellCheck={false}
          aria-label="Request message (JSON)"
          className="input-base w-full font-mono text-xs resize-none h-[72px] leading-relaxed select-text"
        />
        <button onClick={fillExample} disabled={!proto.grpcMethod} title="Fill with every field of the input message"
          className="btn-secondary absolute right-2 top-2 h-7 text-[11px] disabled:opacity-40 disabled:cursor-not-allowed">
          <Wand2 size={12} className="text-accent" /> Example
        </button>
      </div>

      <p className={`text-[11px] ${error ? "text-danger" : "text-text-muted"}`}>
        {error || (selected
          ? `${selected.input} → ${selected.output}${selected.serverStreaming ? " (server stream: replies are collected into a list)" : ""}`
          : "Message is JSON in protobuf's JSON mapping. Headers are sent as gRPC metadata.")}
      </p>
    </div>
  );
}

function MethodRow({ m }: { m: GrpcMethodInfo }) {
  const [svc, name] = m.name.split("/");
  return (
    <span className="flex items-center gap-2 min-w-0">
      <span className="font-mono text-text-primary">{name}</span>
      <span className="text-[11px] text-text-muted truncate">{svc}</span>
      {m.serverStreaming && <span className="ml-auto text-[10px] font-semibold text-m-put">stream</span>}
      {m.clientStreaming && <span className="ml-auto text-[10px] font-semibold text-text-muted">unsupported</span>}
    </span>
  );
}
