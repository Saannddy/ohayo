import { useEffect, useState } from "react";
import { FolderOpen, Download, Upload, FolderPlus, FilePlus, Sun, Moon, FlaskConical } from "lucide-react";
import { useTestStore } from "../store/testStore";
import { useCollections } from "../hooks/useCollections";
import { useTheme } from "../hooks/useTheme";
import { useAppStore } from "../store/appStore";
import { CollectionTree } from "./CollectionTree";
import { Modal } from "./Modal";
import type { TreeNode } from "../types";
import { Brand } from "./Brand";
import { baseName } from "../lib/folders";
import { MOD, useHotkey } from "../lib/shortcuts";

export function Sidebar() {
  const {
    restoreLast, pickAndOpenCollection, importCollection, exportCollection,
    loadRequest, createRequest, duplicateRequest, renameEntry, deleteEntry, createFolder, moveEntry,
  } = useCollections();
  const { isDark, switchTheme } = useTheme();
  const { tree, collectionRoot } = useAppStore();
  const [rootDragOver, setRootDragOver] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<TreeNode | null>(null);
  // Folder a new subfolder goes into; null when not creating one.
  const [folderParent, setFolderParent] = useState<string | null>(null);
  const [folderName, setFolderName] = useState("");

  useHotkey("n", () => { createRequest(); }, !!collectionRoot);

  useEffect(() => { restoreLast(); }, [restoreLast]);

  const collectionName = collectionRoot ? collectionRoot.split(/[\\/]/).filter(Boolean).pop() : null;

  const confirmDelete = async () => {
    if (pendingDelete) await deleteEntry(pendingDelete.path);
    setPendingDelete(null);
  };

  const confirmFolder = async () => {
    const n = folderName.trim();
    if (n && folderParent) await createFolder(folderParent, n);
    setFolderParent(null);
    setFolderName("");
  };

  return (
    <aside className="relative z-10 w-64 flex-shrink-0 flex flex-col bg-sidebar/60 backdrop-blur-xl border-r border-border/70 overflow-hidden">
      <Brand />

      {/* Collection toolbar */}
      <div className="px-3 pb-3 flex-shrink-0 flex flex-col gap-2">
        {collectionRoot ? (
          <button onClick={() => createRequest()} title={`New request (${MOD}N)`} className="btn-secondary w-full h-9 justify-center text-[13px]">
            <FilePlus size={14} className="text-accent" />
            New request
          </button>
        ) : (
          <button onClick={pickAndOpenCollection} className="btn-primary w-full h-9 text-[13px]">
            <FolderOpen size={14} />
            Open collection
          </button>
        )}
        <div className="flex gap-1.5">
          <IconBtn title="Run all tests" onClick={() => useTestStore.getState().run()} disabled={!collectionRoot}><FlaskConical size={14} /></IconBtn>
          <IconBtn title="New folder" onClick={() => collectionRoot && setFolderParent(collectionRoot)} disabled={!collectionRoot}><FolderPlus size={14} /></IconBtn>
          <IconBtn title="Switch collection" onClick={pickAndOpenCollection}><FolderOpen size={14} /></IconBtn>
          <IconBtn title="Import collection" onClick={importCollection}><Upload size={14} /></IconBtn>
          <IconBtn title="Export collection" onClick={exportCollection} disabled={!collectionRoot}><Download size={14} /></IconBtn>
        </div>
      </div>

      {collectionName && (
        <div className="px-5 pb-1.5 flex items-center gap-2 flex-shrink-0">
          <span className="eyebrow truncate" title={collectionRoot ?? undefined}>{collectionName}</span>
          <span className="flex-1 h-px bg-border/80" />
        </div>
      )}

      {/* Tree */}
      <div
        className={`flex-1 overflow-y-auto px-2 pb-2 min-h-0 mx-1 rounded-xl transition-colors ${rootDragOver ? "bg-accent-soft/60 ring-1 ring-accent/30" : ""}`}
        onDragOver={(e) => { if (collectionRoot) { e.preventDefault(); setRootDragOver(true); } }}
        onDragLeave={() => setRootDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setRootDragOver(false);
          const s = useAppStore.getState();
          const from = s.draggingPath || e.dataTransfer.getData("text/plain");
          s.setDraggingPath(null);
          if (from && collectionRoot) moveEntry(from, collectionRoot);
        }}
      >
        {folderParent && (
          <div className="flex gap-1.5 px-1 py-1.5 animate-float-in">
            <input
              autoFocus value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") confirmFolder(); if (e.key === "Escape") setFolderParent(null); }}
              placeholder={folderParent === collectionRoot ? "Folder name…" : `New folder in ${baseName(folderParent)}…`}
              className="input-base py-1 text-xs flex-1"
            />
            <button onClick={confirmFolder} className="btn-primary px-2.5 py-0">✓</button>
          </div>
        )}
        {!tree ? (
          <EmptyNote title="No collection open" text="Open a folder to keep your requests as .ohy files." />
        ) : tree.children.length === 0 ? (
          <EmptyNote title="Nothing here yet" text="Save a request and it lands here." />
        ) : (
          <CollectionTree
            node={tree}
            onOpenRequest={(n) => loadRequest(n.path)}
            onDelete={setPendingDelete}
            onMove={moveEntry}
            onRename={(path, name) => renameEntry(path, name)}
            onNewRequest={(dir) => createRequest(dir)}
            onNewFolder={(dir) => { setFolderName(""); setFolderParent(dir); }}
            onDuplicate={duplicateRequest}
            onRunTests={(dir) => useTestStore.getState().run(dir)}
          />
        )}
      </div>

      {/* Theme toggle */}
      <div className="px-3 py-3 border-t border-border/70 flex-shrink-0">
        <div className="seg w-full" role="radiogroup" aria-label="Theme">
          <button
            role="radio" aria-checked={!isDark} data-active={!isDark}
            onClick={(e) => isDark && switchTheme({ x: e.clientX, y: e.clientY })}
            className="seg-item flex-1 justify-center"
          >
            <Sun size={13} className={!isDark ? "text-warning" : ""} /> Morning
          </button>
          <button
            role="radio" aria-checked={isDark} data-active={isDark}
            onClick={(e) => !isDark && switchTheme({ x: e.clientX, y: e.clientY })}
            className="seg-item flex-1 justify-center"
          >
            <Moon size={13} className={isDark ? "text-accent" : ""} /> Night
          </button>
        </div>
      </div>

      {/* Delete confirmation */}
      <Modal
        open={!!pendingDelete}
        title={pendingDelete?.isDir ? "Delete folder?" : "Delete request?"}
        onClose={() => setPendingDelete(null)}
        footer={
          <>
            <button onClick={() => setPendingDelete(null)} className="btn-secondary">Cancel</button>
            <button onClick={confirmDelete} className="btn-danger">Delete</button>
          </>
        }
      >
        {pendingDelete && (
          <div className="flex flex-col gap-2">
            <p>
              {pendingDelete.isDir
                ? <>This permanently deletes the folder <b className="text-text-primary font-semibold">{pendingDelete.name}</b> and everything inside it.</>
                : <>This permanently deletes the request <b className="text-text-primary font-semibold">{pendingDelete.name}</b>{pendingDelete.method ? <> (<span className="font-mono">{pendingDelete.method}</span>)</> : null}.</>}
            </p>
            <code className="text-[10px] text-text-muted break-all bg-surface rounded-lg px-2 py-1.5 font-mono">{pendingDelete.path}</code>
          </div>
        )}
      </Modal>
    </aside>
  );
}

function EmptyNote({ title, text }: { title: string; text: string }) {
  return (
    <div className="mt-6 px-4 flex flex-col items-center text-center gap-1">
      <span className="text-[13px] font-medium text-text-secondary">{title}</span>
      <span className="text-xs text-text-muted leading-relaxed">{text}</span>
    </div>
  );
}

function IconBtn({ children, title, onClick, disabled }: { children: React.ReactNode; title: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      title={title} aria-label={title} onClick={onClick} disabled={disabled}
      className="press flex-1 h-8 flex items-center justify-center rounded-xl bg-card/80 border border-border
                 text-text-muted hover:text-accent hover:border-lav/60
                 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  );
}
