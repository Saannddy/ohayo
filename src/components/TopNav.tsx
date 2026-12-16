import { useState } from "react";
import { Save, Send, ScrollText, Layers3, FlaskConical } from "lucide-react";
import { useAppStore } from "../store/appStore";
import { useCollections } from "../hooks/useCollections";
import { EnvSelector } from "./EnvSelector";
import { Modal } from "./Modal";
import { FolderSelect } from "./FolderSelect";
import { findNode } from "../lib/folders";
import { MOD, useHotkey } from "../lib/shortcuts";
import type { Page } from "../types";

const TABS: { id: Page; label: string; icon: typeof Send }[] = [
  { id: "request", label: "Request", icon: Send },
  { id: "logs", label: "Logs", icon: ScrollText },
  { id: "tests", label: "Tests", icon: FlaskConical },
  { id: "environments", label: "Environments", icon: Layers3 },
];

export function TopNav() {
  const { page, setPage, collectionRoot, activeRequestPath, tree } = useAppStore();
  const { saveRequest, saveActive } = useCollections();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [dir, setDir] = useState("");
  const [flash, setFlash] = useState(false);

  useHotkey("s", () => { handleSave(); }, !!collectionRoot && !saving);

  // Would this name replace a request already in the chosen folder?
  const clash = !!name.trim() && !!tree &&
    !!findNode(tree, dir)?.children.some((c) => !c.isDir && c.name.toLowerCase() === name.trim().toLowerCase());

  const handleSave = async () => {
    if (!collectionRoot) return;
    // Open request → save in place. Otherwise prompt for a name.
    if (activeRequestPath) {
      await saveActive();
      setFlash(true);
      window.setTimeout(() => setFlash(false), 1400);
      return;
    }
    setName("");
    setDir(collectionRoot);
    setSaving(true);
  };

  const confirmSave = async () => {
    const n = name.trim();
    if (!n) return;
    await saveRequest(n, dir || undefined);
    setSaving(false);
    setName("");
  };

  return (
    <div className="flex items-center justify-between gap-3 flex-shrink-0">
      {/* Page tabs */}
      <nav className="seg" aria-label="Pages">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setPage(id)}
            data-active={page === id}
            aria-current={page === id ? "page" : undefined}
            className="seg-item text-[13px] px-3.5"
          >
            <Icon size={14} className={page === id ? "text-accent" : ""} />
            {label}
          </button>
        ))}
      </nav>

      {/* Right cluster */}
      <div className="flex items-center gap-2">
        <EnvSelector />
        <button
          onClick={handleSave}
          disabled={!collectionRoot}
          title={collectionRoot ? `Save current request (${MOD}S)` : "Open a collection first"}
          className="btn-secondary h-9 text-[13px] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Save size={14} className="text-accent" />
          {flash ? "Saved" : "Save current"}
        </button>
      </div>

      <Modal
        open={saving}
        title="Save request"
        onClose={() => setSaving(false)}
        footer={
          <>
            <button onClick={() => setSaving(false)} className="btn-secondary">Cancel</button>
            <button onClick={confirmSave} className="btn-primary">Save</button>
          </>
        }
      >
        <p className="mb-2.5 text-text-muted text-xs">Saved as a <code className="font-mono">.ohy</code> file in the folder you pick.</p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && confirmSave()}
          placeholder="Request name…"
          className="input-base w-full py-2 text-sm"
        />
        <span className="eyebrow block mt-3 mb-1.5">Folder</span>
        <FolderSelect value={dir} onChange={setDir} className="w-full h-9" />
        {clash && <p className="mt-2 text-xs text-warning">A request with this name is already in that folder. Saving replaces it.</p>}
      </Modal>
    </div>
  );
}
