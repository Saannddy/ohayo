import { useEffect, useState } from "react";
import { Check, Copy, FileText, Terminal } from "lucide-react";
import { useAppStore } from "../store/appStore";
import { useCollections } from "../hooks/useCollections";
import { FolderSelect } from "./FolderSelect";
import { baseName as fileBase, parentDir } from "../lib/folders";
import { copyText, toCurl } from "../lib/curl";
import { resolveHeaders, resolveVars } from "../lib/vars";

/** Name + folder of the open request, plus quick actions (copy as cURL, duplicate). */
export function RequestTitle() {
  const path = useAppStore((s) => s.activeRequestPath);
  const { renameEntry, moveEntry, duplicateRequest } = useCollections();
  const baseName = path ? fileBase(path) : "";
  const [name, setName] = useState(baseName);

  useEffect(() => { setName(baseName); }, [baseName]);

  const commit = async () => {
    if (!path) return;
    const n = name.trim();
    if (n && n !== baseName) await renameEntry(path, n);
    else setName(baseName);
  };

  return (
    <div className="flex items-center gap-2 px-1 min-h-[36px]">
      {!path ? (
        <div className="flex items-center gap-2 text-xs text-text-muted py-1 flex-1 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full bg-pink flex-shrink-0" />
          Unsaved request. Use <span className="text-text-secondary font-medium">Save current</span> to keep it.
        </div>
      ) : (
        <>
          <FileText size={16} className="text-lav flex-shrink-0" />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
            onBlur={commit}
            placeholder="Request name"
            title="Rename this request"
            className="bg-transparent text-lg font-semibold text-text-primary px-2 py-0.5 rounded-lg
                       border border-transparent hover:border-border focus:outline-none
                       focus:bg-card/80 focus:border-accent/40 transition-colors max-w-xs min-w-0"
            style={{ width: `calc(${Math.max(name.length, 8)}ch + 1.5rem)` }}
          />
          <span className="text-xs text-text-muted flex-shrink-0">in</span>
          <FolderSelect
            value={parentDir(path)}
            onChange={(dir) => moveEntry(path, dir)}
            title="Move this request to another folder"
            className="w-44 flex-shrink-0"
          />
          <span className="flex-1" />
        </>
      )}
      <CopyCurlButton />
      {path && (
        <button onClick={() => duplicateRequest(path)} className="btn-ghost h-8" title="Duplicate this request">
          <Copy size={13} /> Duplicate
        </button>
      )}
    </div>
  );
}

function CopyCurlButton() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const s = useAppStore.getState();
    const vars = s.activeVars();
    const ok = await copyText(toCurl({
      method: s.method,
      url: resolveVars(s.url, vars),
      headers: resolveHeaders(s.getHeadersMap(), vars),
      body: resolveVars(s.body, vars),
    }));
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <button onClick={copy} className="btn-ghost h-8 flex-shrink-0" title="Copy as cURL (with environment variables filled in)">
      {copied ? <Check size={13} className="text-success" /> : <Terminal size={13} />}
      {copied ? "Copied" : "Copy cURL"}
    </button>
  );
}
