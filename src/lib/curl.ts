import type { RequestSpec } from "../types";

const quote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

/** The request as a copy-pasteable cURL command (POSIX shell quoting). */
export function toCurl(req: { method: string; url: string; headers: Record<string, string>; body: string }): string {
  const parts = ["curl"];
  if (req.method === "HEAD") parts.push("-I");
  else if (req.method !== "GET") parts.push("-X", req.method);
  parts.push(quote(req.url));
  for (const [k, v] of Object.entries(req.headers)) {
    if (k.trim()) parts.push("-H", quote(`${k}: ${v}`));
  }
  if (req.body && ["POST", "PUT", "PATCH"].includes(req.method)) parts.push("--data-raw", quote(req.body));
  return parts.join(" ");
}

/** The request as a shell command: cURL for HTTP, GraphQL and tRPC; grpcurl for gRPC. */
export function toCommand(spec: RequestSpec): string {
  const json = { ...spec.headers };
  const hasCT = Object.keys(json).some((k) => k.toLowerCase() === "content-type");
  if (!hasCT) json["Content-Type"] = "application/json";
  if (spec.protocol === "graphql") {
    let variables: unknown;
    try { variables = spec.variables.trim() ? JSON.parse(spec.variables) : undefined; } catch { variables = spec.variables; }
    return toCurl({ method: "POST", url: spec.url, headers: json, body: JSON.stringify({ query: spec.body, variables }) });
  }
  if (spec.protocol === "trpc") {
    const input = spec.body.trim();
    if (spec.method === "MUTATION") return toCurl({ method: "POST", url: spec.url, headers: json, body: input });
    const url = input ? `${spec.url}${spec.url.includes("?") ? "&" : "?"}input=${encodeURIComponent(input)}` : spec.url;
    return toCurl({ method: "GET", url, headers: spec.headers, body: "" });
  }
  if (spec.protocol === "grpc") {
    const parts = ["grpcurl"];
    const addr = spec.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!spec.url.startsWith("https://")) parts.push("-plaintext");
    if (spec.grpcProto) {
      const dir = spec.grpcProto.replace(/[\\/][^\\/]+$/, "");
      parts.push("-import-path", quote(dir), "-proto", quote(spec.grpcProto.slice(dir.length + 1)));
    }
    for (const [k, v] of Object.entries(spec.headers)) parts.push("-H", quote(`${k}: ${v}`));
    if (spec.body.trim()) parts.push("-d", quote(spec.body));
    parts.push(addr, spec.grpcMethod);
    return parts.join(" ");
  }
  return toCurl(spec);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}
