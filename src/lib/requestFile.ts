import type { Protocol, RequestFile, RequestSpec } from "../types";
import { resolveHeaders, resolveVars } from "./vars";

/** Per-protocol extras saved alongside the request. `expect` is JSON text. */
export interface ProtoFields {
  protocol: Protocol;
  variables: string;
  grpcMethod: string;
  grpcProto: string;
  expect: string;
}

export const EMPTY_PROTO: ProtoFields = { protocol: "http", variables: "", grpcMethod: "", grpcProto: "", expect: "" };

export const PROTOCOLS: { value: Protocol; label: string; short: string }[] = [
  { value: "http",    label: "HTTP",    short: "HTTP" },
  { value: "graphql", label: "GraphQL", short: "GQL" },
  { value: "trpc",    label: "tRPC",    short: "TRPC" },
  { value: "grpc",    label: "gRPC",    short: "GRPC" },
];

/** Default method when switching into a protocol. */
export const DEFAULT_METHOD: Record<Protocol, string> = { http: "GET", graphql: "POST", trpc: "QUERY", grpc: "" };

/** The expect block from a file, as editable JSON text. */
export function expectText(expect: unknown): string {
  if (expect === undefined || expect === null) return "";
  return typeof expect === "string" ? expect : JSON.stringify(expect, null, 2);
}

/** Editor text → what gets saved: an object when it parses, the raw text otherwise. */
export function parseExpect(text: string): unknown {
  if (!text.trim()) return undefined;
  try { return JSON.parse(text); } catch { return text; }
}

/** Absolute proto path: relative paths are resolved against the collection root. */
export function resolveProtoPath(proto: string, root: string | null): string {
  if (!proto || !root || /^([\\/]|[A-Za-z]:[\\/])/.test(proto)) return proto;
  return `${root.replace(/[\\/]$/, "")}/${proto}`;
}

/** A saved request (or the editor state) → what Rust sends, with {{vars}} filled in. */
export function toSpec(req: RequestFile, vars: Record<string, string>, root: string | null): RequestSpec {
  const v = (s: string | undefined) => resolveVars(s ?? "", vars);
  return {
    protocol: req.protocol || "http",
    url: v(req.url),
    method: req.method || "GET",
    headers: resolveHeaders(req.headers ?? {}, vars),
    body: v(req.body),
    variables: v(req.variables),
    grpcMethod: v(req.grpcMethod),
    grpcProto: resolveProtoPath(v(req.grpcProto), root),
  };
}
