/** Shared bits for anything we export for people or AI to read. */

const SECRET = /authorization|cookie|token|secret|password|passwd|api[-_]?key|session|signature/i;

/** Hide credential-looking header values so a report is safe to paste anywhere. */
export function redactHeaders(h: Record<string, string> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(h ?? {})) out[k] = SECRET.test(k) ? "‹redacted›" : v;
  return out;
}

export function truncate(s: string, max = 4000): string {
  return s.length > max ? `${s.slice(0, max)}\n… [${s.length - max} more characters cut]` : s;
}

/** Pretty JSON when it parses, else the raw text. */
export function pretty(body: string): string {
  try { return JSON.stringify(JSON.parse(body), null, 2); } catch { return body; }
}

/** A fenced code block that can't be broken by backticks inside. */
export function fence(text: string, lang = ""): string {
  const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((m) => m.length));
  const f = "`".repeat(longest + 1);
  return `${f}${lang}\n${text}\n${f}`;
}

export function guessLang(body: string): string {
  const t = body.trim();
  return t.startsWith("{") || t.startsWith("[") ? "json" : t.startsWith("<") ? "html" : "";
}

/** Escape a value for a Markdown table cell. */
export const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

export function headerBlock(h: Record<string, string> | undefined): string {
  const lines = Object.entries(redactHeaders(h)).map(([k, v]) => `${k}: ${v}`);
  return lines.length ? fence(lines.join("\n"), "http") : "_none_";
}

export function xmlEscape(s: string): string {
  return s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
}
