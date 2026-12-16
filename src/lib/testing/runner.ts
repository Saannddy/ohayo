import { invoke } from "@tauri-apps/api/core";
import type { OnceResult, Protocol, RequestFile, TreeNode } from "../../types";
import { toSpec } from "../requestFile";
import { evaluate, type Check, type Expect } from "./expect";

export interface CaseResult {
  name: string;
  /** Path relative to the collection root, e.g. "users/Get user.ohy". */
  file: string;
  protocol: Protocol;
  method: string;
  url: string;
  status?: number;
  elapsedMs: number;
  error?: string;
  checks: Check[];
  pass: boolean;
  /** True when the file has no `expect` block, so only "status is 2xx" was checked. */
  defaultCheck: boolean;
  requestHeaders: Record<string, string>;
  requestBody: string;
  responseHeaders?: Record<string, string>;
  responseBody?: string;
}

export interface TestReport {
  collection: string;
  folder: string;
  environment: string | null;
  startedAt: string;
  durationMs: number;
  cases: CaseResult[];
  passed: number;
  failed: number;
  cancelled: boolean;
}

/** Every request file under `node`, in sidebar order. */
export function requestPaths(node: TreeNode): string[] {
  return node.isDir ? node.children.flatMap(requestPaths) : [node.path];
}

const rel = (path: string, root: string) => path.startsWith(root) ? path.slice(root.length).replace(/^[\\/]/, "") : path;

/** Send one saved (or in-editor) request and check it. */
export async function runCase(req: RequestFile, file: string, vars: Record<string, string>, root: string | null): Promise<CaseResult> {
  const spec = toSpec(req, vars, root);
  const res = await invoke<OnceResult>("send_once", { spec });
  const expect = req.expect && typeof req.expect === "object" ? (req.expect as Expect) : undefined;
  const checks = typeof req.expect === "string"
    ? [{ name: "expect block", pass: false, expected: "valid JSON", actual: "couldn't parse the expect block" }]
    : evaluate(expect, res, spec.protocol);
  const base = {
    name: req.name, file, protocol: spec.protocol,
    method: spec.protocol === "grpc" ? spec.grpcMethod : spec.method,
    url: spec.url, checks, pass: checks.every((c) => c.pass), defaultCheck: req.expect === undefined,
    requestHeaders: spec.headers, requestBody: spec.protocol === "graphql" ? `${spec.body}\n\nvariables: ${spec.variables || "{}"}` : spec.body,
  };
  return res.kind === "error"
    ? { ...base, elapsedMs: res.elapsedMs, error: res.error }
    : { ...base, status: res.status, elapsedMs: res.elapsedMs, responseHeaders: res.headers, responseBody: res.body };
}

export interface RunOptions {
  root: string;
  collection: string;
  folder: TreeNode;
  vars: Record<string, string>;
  environment: string | null;
  isCancelled: () => boolean;
  onCase: (c: CaseResult, done: number, total: number) => void;
}

/** Run every request under a folder, one after another. */
export async function runFolder(o: RunOptions): Promise<TestReport> {
  const started = performance.now();
  const startedAt = new Date().toISOString();
  const paths = requestPaths(o.folder);
  const cases: CaseResult[] = [];
  for (const path of paths) {
    if (o.isCancelled()) break;
    let result: CaseResult;
    try {
      const req = await invoke<RequestFile>("read_request", { path });
      result = await runCase(req, rel(path, o.root), o.vars, o.root);
    } catch (e) {
      const name = (path.split(/[\\/]/).pop() || path).replace(/\.ohy$/, "");
      result = {
        name, file: rel(path, o.root), protocol: "http", method: "", url: "", elapsedMs: 0, error: String(e),
        checks: [{ name: "file readable", pass: false, expected: "a valid .ohy file", actual: String(e) }],
        pass: false, defaultCheck: false, requestHeaders: {}, requestBody: "",
      };
    }
    cases.push(result);
    o.onCase(result, cases.length, paths.length);
  }
  const passed = cases.filter((c) => c.pass).length;
  return {
    collection: o.collection, folder: rel(o.folder.path, o.root) || "/", environment: o.environment,
    startedAt, durationMs: performance.now() - started, cases, passed, failed: cases.length - passed,
    cancelled: cases.length < paths.length,
  };
}
