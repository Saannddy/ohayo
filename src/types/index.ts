export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
export type ScheduleMode = "single" | "count" | "continuous";
export type LogFilter = "ALL" | "2xx" | "3xx" | "4xx" | "5xx" | "ERR";
export type LogTag = "2xx" | "3xx" | "4xx" | "5xx" | "error";
export type Page = "request" | "logs" | "tests" | "environments";
export type Protocol = "http" | "graphql" | "trpc" | "grpc";

export interface ScheduleConfig {
  url: string;
  method: HttpMethod;
  headers: Record<string, string>;
  body: string;
  mode: ScheduleMode;
  interval: number;
  count: number;
  stopTime: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  count: number;
  method: string;
  status?: number;
  elapsedMs: number;
  error?: string;
  tag: LogTag;
  url?: string;
  body?: string;
  headers?: Record<string, string>;
}

export interface Stats {
  total: number;
  success: number;
  successPct: number;
  avgMs: number;
  lastStatus: number | null;
}

/** A saved request, persisted as one `.ohy` file. See docs/OHY_FORMAT.md. */
export interface RequestFile {
  kind?: string;
  name: string;
  protocol?: Protocol;
  url: string;
  /** HTTP verb; for tRPC "QUERY" or "MUTATION". */
  method: string;
  headers: Record<string, string>;
  /** HTTP body · GraphQL query · tRPC input JSON · gRPC message JSON. */
  body: string;
  /** GraphQL variables (JSON). */
  variables?: string;
  /** gRPC "package.Service/Method". */
  grpcMethod?: string;
  /** gRPC .proto path, relative to the collection root; empty = server reflection. */
  grpcProto?: string;
  mode: string;
  interval: string;
  count: string;
  startTime?: string;
  stopTime: string;
  /** Test expectations, see lib/testing/expect.ts. */
  expect?: unknown;
}

/** What Rust needs to send one request (variables already resolved). */
export interface RequestSpec {
  protocol: Protocol;
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
  variables: string;
  grpcMethod: string;
  grpcProto: string;
}

export type OnceResult =
  | ({ kind: "response" } & ResponsePayload)
  | ({ kind: "error" } & ErrorPayload);

export interface GrpcMethodInfo {
  name: string;
  input: string;
  output: string;
  clientStreaming: boolean;
  serverStreaming: boolean;
}

/** A node in the collection tree (folder or request). */
export interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  method?: string | null;
  children: TreeNode[];
}

export interface Environment {
  name: string;
  vars: Record<string, string>;
}

export interface BundleNode {
  name: string;
  isDir: boolean;
  request?: RequestFile | null;
  children: BundleNode[];
}

export interface Bundle {
  name: string;
  root: BundleNode;
  environments: Environment[];
}

export interface ResponsePayload {
  timestamp: string;
  count: number;
  method: string;
  status: number;
  elapsedMs: number;
  url: string;
  body: string;
  headers: Record<string, string>;
}

export interface ErrorPayload {
  timestamp: string;
  count: number;
  error: string;
  elapsedMs: number;
}

export interface CountdownPayload {
  remaining: number;
  total: number;
}

export interface StatsPayload {
  total: number;
  success: number;
  successPct: number;
  avgMs: number;
  lastStatus: number | null;
}

export function getLogTag(status: number): LogTag {
  if (status < 300) return "2xx";
  if (status < 400) return "3xx";
  if (status < 500) return "4xx";
  return "5xx";
}
