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
