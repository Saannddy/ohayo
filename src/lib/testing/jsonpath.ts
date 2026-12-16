/**
 * Tiny JSON path reader: `$`, `.key`, `[0]`, `["odd key"]`. A leading `$` is optional.
 * `.length` works on arrays and strings. Returns undefined when any step is missing.
 */
export function getPath(root: unknown, path: string): unknown {
  const p = path.trim().replace(/^\$/, "");
  if (!p) return root;
  const steps: string[] = [];
  const re = /\.?([^.[\]]+)|\[(\d+)\]|\["([^"]*)"\]|\['([^']*)'\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(p))) steps.push(m[1] ?? m[2] ?? m[3] ?? m[4]);

  let cur: unknown = root;
  for (const step of steps) {
    if (cur === null || cur === undefined) return undefined;
    if (typeof cur === "string" && step === "length") { cur = cur.length; continue; }
    if (typeof cur !== "object") return undefined;
    if (Array.isArray(cur) && step === "length") { cur = cur.length; continue; }
    if (!Object.prototype.hasOwnProperty.call(cur, step)) return undefined;
    cur = (cur as Record<string, unknown>)[step];
  }
  return cur;
}
