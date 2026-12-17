import type { OnceResult, Protocol } from "../../types";
import { getPath } from "./jsonpath";

/** Rich comparison for one value. Any mix of keys; all must hold. */
export interface Matcher {
  exists?: boolean;
  equals?: unknown;
  contains?: unknown;
  matches?: string;
  oneOf?: unknown[];
  type?: "string" | "number" | "boolean" | "object" | "array" | "null";
  length?: number;
  gt?: number; gte?: number; lt?: number; lte?: number;
}

/** The `expect` block of a `.ohy` request. Every key is optional. */
export interface Expect {
  /** 200, "2xx", or a list of either. Default when absent: any 2xx. */
  status?: number | string | (number | string)[];
  /** Fail if the response took longer than this. */
  maxMs?: number;
  /** Header name (any case) → substring, or a Matcher. */
  headers?: Record<string, string | Matcher>;
  /** Raw body must contain each string. */
  bodyContains?: string | string[];
  /** JSON path ("$.data.user.id", "$.items[0].name", "$.items.length") → exact value or Matcher. */
  json?: Record<string, unknown>;
}

export interface Check { name: string; pass: boolean; expected: string; actual: string; }

const MATCHER_KEYS = new Set(["exists", "equals", "contains", "matches", "oneOf", "type", "length", "gt", "gte", "lt", "lte"]);

const show = (v: unknown) => v === undefined ? "(missing)" : typeof v === "string" ? JSON.stringify(v) : JSON.stringify(v) ?? String(v);

export function isMatcher(v: unknown): v is Matcher {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const keys = Object.keys(v);
  return keys.length > 0 && keys.every((k) => MATCHER_KEYS.has(k));
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function typeOf(v: unknown): string {
  return v === null ? "null" : Array.isArray(v) ? "array" : typeof v;
}

/** Why `actual` fails `m`, or null if it passes. */
export function failMatcher(actual: unknown, m: Matcher): string | null {
  const present = actual !== undefined;
  if (m.exists !== undefined && m.exists !== present) return m.exists ? "missing" : "present";
  if (!present && m.exists === undefined) return "missing";
  if ("equals" in m && !deepEqual(actual, m.equals)) return `not equal to ${show(m.equals)}`;
  if (m.contains !== undefined) {
    const ok = typeof actual === "string" ? actual.includes(String(m.contains))
      : Array.isArray(actual) ? actual.some((x) => deepEqual(x, m.contains)) : false;
    if (!ok) return `doesn't contain ${show(m.contains)}`;
  }
  if (m.matches !== undefined && !new RegExp(m.matches).test(String(actual))) return `doesn't match /${m.matches}/`;
  if (m.oneOf && !m.oneOf.some((x) => deepEqual(actual, x))) return `not one of ${show(m.oneOf)}`;
  if (m.type && typeOf(actual) !== m.type) return `is ${typeOf(actual)}, not ${m.type}`;
  if (m.length !== undefined && (actual as { length?: number })?.length !== m.length) return `length isn't ${m.length}`;
  const n = Number(actual);
  if (m.gt !== undefined && !(n > m.gt)) return `not > ${m.gt}`;
  if (m.gte !== undefined && !(n >= m.gte)) return `not ≥ ${m.gte}`;
  if (m.lt !== undefined && !(n < m.lt)) return `not < ${m.lt}`;
  if (m.lte !== undefined && !(n <= m.lte)) return `not ≤ ${m.lte}`;
  return null;
}

function statusOk(status: number, rule: number | string): boolean {
  if (typeof rule === "number") return status === rule;
  const m = /^([1-5])xx$/i.exec(rule.trim());
  return m ? Math.floor(status / 100) === Number(m[1]) : status === Number(rule);
}

/** Run every expectation against one result. An absent `expect` means "status is 2xx". */
export function evaluate(expect: Expect | undefined, res: OnceResult, protocol: Protocol): Check[] {
  if (res.kind === "error") {
    return [{ name: "response received", pass: false, expected: "a response", actual: res.error }];
  }
  const e = expect ?? {};
  const checks: Check[] = [];
  const add = (name: string, pass: boolean, expected: string, actual: string) => checks.push({ name, pass, expected, actual });

  const rules = e.status === undefined ? ["2xx"] : Array.isArray(e.status) ? e.status : [e.status];
  add("status", rules.some((r) => statusOk(res.status, r)), rules.join(" or "), String(res.status));

  if (e.maxMs !== undefined) {
    add("response time", res.elapsedMs <= e.maxMs, `≤ ${e.maxMs} ms`, `${Math.round(res.elapsedMs)} ms`);
  }

  const lower: Record<string, string> = {};
  for (const [k, v] of Object.entries(res.headers ?? {})) lower[k.toLowerCase()] = v;
  for (const [name, rule] of Object.entries(e.headers ?? {})) {
    const actual = lower[name.toLowerCase()];
    if (isMatcher(rule)) {
      const why = failMatcher(actual, rule);
      add(`header ${name}`, !why, show(rule), why ? `${show(actual)}, ${why}` : show(actual));
    } else {
      add(`header ${name}`, actual !== undefined && actual.toLowerCase().includes(String(rule).toLowerCase()), `contains ${show(rule)}`, show(actual));
    }
  }

  const needles = e.bodyContains === undefined ? [] : Array.isArray(e.bodyContains) ? e.bodyContains : [e.bodyContains];
  for (const n of needles) add("body contains", res.body.includes(n), show(n), res.body.includes(n) ? "found" : "not found");

  const paths = Object.entries(e.json ?? {});
  let parsed: unknown;
  let jsonOk = true;
  if (paths.length || protocol === "graphql") {
    try { parsed = JSON.parse(res.body); } catch { jsonOk = false; }
  }
  if (paths.length && !jsonOk) add("body is JSON", false, "JSON", res.body.slice(0, 80) || "(empty)");
  if (jsonOk) {
    for (const [path, rule] of paths) {
      const actual = getPath(parsed, path);
      const why = isMatcher(rule) ? failMatcher(actual, rule) : deepEqual(actual, rule) ? null : "not equal";
      add(path, !why, show(rule), why && why !== "not equal" ? `${show(actual)}, ${why}` : show(actual));
    }
    // GraphQL answers 200 even when it fails; treat `errors` as a failure unless the test talks about it.
    const errs = getPath(parsed, "$.errors");
    if (protocol === "graphql" && !paths.some(([p]) => p.startsWith("$.errors")) && Array.isArray(errs) && errs.length) {
      add("no GraphQL errors", false, "no errors", show((errs[0] as { message?: string })?.message ?? errs[0]));
    }
  }
  return checks;
}
