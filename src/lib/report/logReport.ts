import type { LogEntry, RequestSpec } from "../../types";
import { cell, fence, guessLang, headerBlock, pretty, redactHeaders, truncate } from "./format";

export interface LogContext {
  requestName: string | null;
  spec: RequestSpec;
  environment: string | null;
  schedule: string;
}

const ok = (e: LogEntry) => !e.error && e.status !== undefined && e.status < 300;
const key = (e: LogEntry) => e.error ? `No response: ${e.error}` : `HTTP ${e.status}`;

function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

function requestLine(s: RequestSpec): string {
  if (s.protocol === "grpc") return `gRPC ${s.grpcMethod} @ ${s.url}`;
  if (s.protocol === "graphql") return `GraphQL POST ${s.url}`;
  if (s.protocol === "trpc") return `tRPC ${s.method} ${s.url}`;
  return `${s.method} ${s.url}`;
}

/** Markdown built for diagnosis: what was sent, the numbers, then each distinct problem once, in full. */
export function logToMarkdown(entries: LogEntry[], ctx: LogContext): string {
  const out: string[] = [];
  const first = entries[0];
  const last = entries[entries.length - 1];
  const times = entries.map((e) => e.elapsedMs).sort((a, b) => a - b);
  const avg = times.reduce((a, b) => a + b, 0) / (times.length || 1);
  const okCount = entries.filter(ok).length;

  out.push(`# Ohayo response log: ${ctx.requestName ?? ctx.spec.url}`, "");
  out.push("> Exported from Ohayo, a scheduled API pinger. Credential-looking headers are redacted. Problems are grouped: each distinct status or error is shown once with its first full response.", "");

  out.push("## Request", "", `- **Target:** \`${requestLine(ctx.spec)}\``, `- **Environment:** ${ctx.environment ?? "none"}`, `- **Schedule:** ${ctx.schedule}`);
  if (Object.keys(ctx.spec.headers).length) out.push("", "**Request headers**", "", headerBlock(ctx.spec.headers));
  if (ctx.spec.body.trim()) out.push("", "**Request body**", "", fence(truncate(pretty(ctx.spec.body), 2000), guessLang(ctx.spec.body)));
  if (ctx.spec.variables.trim()) out.push("", "**GraphQL variables**", "", fence(truncate(ctx.spec.variables, 2000), "json"));

  out.push("", "## Summary", "");
  out.push(`- **Requests:** ${entries.length} (#${first?.count} at ${first?.timestamp} to #${last?.count} at ${last?.timestamp})`);
  out.push(`- **Succeeded (2xx):** ${okCount} of ${entries.length} (${entries.length ? Math.round((okCount / entries.length) * 100) : 0}%)`);
  out.push(`- **Latency:** avg ${Math.round(avg)} ms, p50 ${Math.round(percentile(times, 50))} ms, p95 ${Math.round(percentile(times, 95))} ms, max ${Math.round(times[times.length - 1] ?? 0)} ms`);
  const counts = new Map<string, number>();
  for (const e of entries) counts.set(key(e), (counts.get(key(e)) ?? 0) + 1);
  out.push(`- **Outcomes:** ${[...counts].map(([k, n]) => `${k} ×${n}`).join(", ")}`);

  const problems = new Map<string, LogEntry[]>();
  for (const e of entries) if (!ok(e)) problems.set(key(e), [...(problems.get(key(e)) ?? []), e]);
  if (problems.size) {
    out.push("", "## Problems");
    for (const [k, list] of problems) {
      const e = list[0];
      out.push("", `### ${k} ×${list.length}`, "", `First at #${e.count} (${e.timestamp}), last at #${list[list.length - 1].count} (${list[list.length - 1].timestamp}). ${Math.round(e.elapsedMs)} ms.`);
      if (e.url) out.push("", `URL: \`${e.url}\``);
      if (!e.error) {
        out.push("", "**Response headers**", "", headerBlock(e.headers));
        out.push("", "**Response body**", "", e.body ? fence(truncate(pretty(e.body)), guessLang(e.body)) : "_empty_");
      }
    }
  } else {
    out.push("", "No failed requests.");
  }

  out.push("", "## Timeline", "", "| # | Time | Result | ms |", "|---|---|---|---|");
  for (const e of entries.slice(-500)) out.push(`| ${e.count} | ${e.timestamp} | ${cell(e.error ? `ERROR ${e.error}` : String(e.status))} | ${Math.round(e.elapsedMs)} |`);
  if (entries.length > 500) out.push("", `_Only the last 500 of ${entries.length} rows are listed._`);
  return out.join("\n") + "\n";
}

export function logToJson(entries: LogEntry[], ctx: LogContext): string {
  return JSON.stringify({
    tool: "ohayo",
    exportedAt: new Date().toISOString(),
    request: { name: ctx.requestName, ...ctx.spec, headers: redactHeaders(ctx.spec.headers) },
    environment: ctx.environment,
    schedule: ctx.schedule,
    entries: entries.map(({ id: _id, ...e }) => ({ ...e, headers: e.headers && redactHeaders(e.headers) })),
  }, null, 2) + "\n";
}
