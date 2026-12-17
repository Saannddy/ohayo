import { useAppStore } from "../store/appStore";
import type { RequestFile, RequestSpec } from "../types";
import { parseExpect, toSpec } from "./requestFile";

/** The request currently in the editor, shaped like a saved `.ohy` file. */
export function editorRequest(name = ""): RequestFile {
  const s = useAppStore.getState();
  const { protocol, variables, grpcMethod, grpcProto, expect } = s.proto;
  return {
    kind: "request", name, protocol,
    url: s.url, method: s.method, headers: s.getHeadersMap(), body: s.body,
    variables, grpcMethod, grpcProto,
    mode: s.mode, interval: s.interval, count: s.count,
    startTime: s.startTime, stopTime: s.stopTime,
    expect: parseExpect(expect),
  };
}

/** The editor's request, ready to send (environment variables filled in). */
export function editorSpec(): RequestSpec {
  const s = useAppStore.getState();
  return toSpec(editorRequest(), s.activeVars(), s.collectionRoot);
}
