import { useState } from "react";
import { ChevronRight, Copy, FilePlus, FlaskConical, FolderClosed, FolderOpen, FolderPlus, Trash2 } from "lucide-react";
import type { TreeNode } from "../types";
import { useAppStore } from "../store/appStore";
import { METHOD_COLORS, METHOD_BG } from "../theme/tokens";

export interface TreeHandlers {
  onOpenRequest: (node: TreeNode) => void;
  onDelete: (node: TreeNode) => void;
  onMove: (fromPath: string, destDir: string) => void;
  onRename: (path: string, newName: string) => void;
  onNewRequest: (dir: string) => void;
  onNewFolder: (parent: string) => void;
  onDuplicate: (path: string) => void;
  onRunTests: (dir: string) => void;
}

interface Props extends TreeHandlers { node: TreeNode; }

/** Renders the root's children (the root itself has no row). */
export function CollectionTree({ node, ...h }: Props) {
  return (
    <div className="flex flex-col gap-0.5">
      {node.children.map((child) => <TreeRow key={child.path} node={child} depth={1} h={h} />)}
    </div>
  );
}

function TreeRow({ node, depth, h }: { node: TreeNode; depth: number; h: TreeHandlers }) {
  const [open, setOpen] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(node.name);
  const activePath = useAppStore((s) => s.activeRequestPath);
  const pad = { paddingLeft: `${depth * 12}px` };

  const startDrag = (e: React.DragEvent) => {
    e.stopPropagation();
    // WebKit drops custom MIME types, so the path also rides in the store.
    useAppStore.getState().setDraggingPath(node.path);
    e.dataTransfer.setData("text/plain", node.path);
    e.dataTransfer.effectAllowed = "move";
  };
  const endDrag = () => useAppStore.getState().setDraggingPath(null);

  const beginEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraft(node.name);
    setEditing(true);
  };
  const commitEdit = () => {
    const n = draft.trim();
    if (n && n !== node.name) h.onRename(node.path, n);
    setEditing(false);
  };

  const NameEditor = (
    <input
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") commitEdit();
        if (e.key === "Escape") setEditing(false);
      }}
      onBlur={commitEdit}
      className="input-base py-0.5 text-[13px] flex-1 min-w-0"
    />
  );

  if (node.isDir) {
    // The whole block (header + children) is the drop zone, so dropping onto
    // a request inside this folder lands in this folder, not the root.
    const zone = {
      onDragOver: (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragOver(true); },
      onDragLeave: (e: React.DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false);
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOver(false);
        const from = useAppStore.getState().draggingPath || e.dataTransfer.getData("text/plain");
        useAppStore.getState().setDraggingPath(null);
        if (from && from !== node.path) { h.onMove(from, node.path); setOpen(true); }
      },
    };
    return (
      <div {...zone} className={`rounded-xl border transition-colors ${dragOver ? "bg-accent-soft/70 border-accent/40" : "border-transparent"}`}>
        <div
          draggable={!editing}
          onDragStart={startDrag}
          onDragEnd={endDrag}
          className="group flex items-center gap-1.5 px-2 py-1.5 rounded-xl cursor-pointer select-none hover:bg-card/70"
          style={pad}
          onClick={() => !editing && setOpen((o) => !o)}
          onDoubleClick={beginEdit}
          title="Drop requests here · double-click to rename"
        >
          <ChevronRight size={12} className={`text-text-muted transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
          {open ? <FolderOpen size={14} className="text-lav" /> : <FolderClosed size={14} className="text-lav/80" />}
          {editing ? NameEditor : (
            <span className="text-[13px] font-medium text-text-secondary truncate flex-1">{node.name}</span>
          )}
          {!editing && (
            <>
              <RowBtn label="Run tests in this folder" onClick={() => h.onRunTests(node.path)}><FlaskConical size={12} /></RowBtn>
              <RowBtn label="New request here" onClick={() => { setOpen(true); h.onNewRequest(node.path); }}><FilePlus size={12} /></RowBtn>
              <RowBtn label="New folder here" onClick={() => { setOpen(true); h.onNewFolder(node.path); }}><FolderPlus size={12} /></RowBtn>
              <RowBtn label="Delete folder" danger onClick={() => h.onDelete(node)}><Trash2 size={11} /></RowBtn>
            </>
          )}
        </div>
        {open && node.children.map((c) => <TreeRow key={c.path} node={c} depth={depth + 1} h={h} />)}
        {open && node.children.length === 0 && (
          <div className="text-[11px] text-text-muted/80 py-1" style={{ paddingLeft: `${(depth + 1) * 12 + 8}px` }}>
            Empty · drop requests here
          </div>
        )}
      </div>
    );
  }

  const active = node.path === activePath;
  const method = (node.method || "GET").toUpperCase();
  return (
    <div
      draggable={!editing}
      onDragStart={startDrag}
      onDragEnd={endDrag}
      className={`group flex items-center gap-2 px-2 py-1.5 rounded-xl cursor-pointer select-none border transition-colors ${
        active ? "bg-card border-border shadow-sticker" : "border-transparent hover:bg-card/70"
      }`}
      style={pad}
      onClick={() => !editing && h.onOpenRequest(node)}
      onDoubleClick={beginEdit}
    >
      <span className={`text-[9px] font-semibold tracking-wide w-11 text-center py-0.5 rounded-md flex-shrink-0 ${METHOD_COLORS[method] ?? "text-text-muted"} ${METHOD_BG[method] ?? ""}`}>{method === "OPTIONS" ? "OPT" : method === "DELETE" ? "DEL" : method}</span>
      {editing ? NameEditor : (
        <span className={`text-[13px] truncate flex-1 ${active ? "text-text-primary font-medium" : "text-text-secondary"}`}>{node.name}</span>
      )}
      {!editing && (
        <>
          <RowBtn label="Duplicate" onClick={() => h.onDuplicate(node.path)}><Copy size={11} /></RowBtn>
          <RowBtn label="Delete" danger onClick={() => h.onDelete(node)}><Trash2 size={11} /></RowBtn>
        </>
      )}
    </div>
  );
}

function RowBtn({ children, label, onClick, danger }: { children: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onDoubleClick={(e) => e.stopPropagation()}
      title={label}
      aria-label={label}
      className={`opacity-0 group-hover:opacity-100 focus-visible:opacity-100 w-5 h-5 flex-shrink-0 flex items-center justify-center rounded-md text-text-muted
        transition-[opacity,color,background-color] ${danger ? "hover:text-danger hover:bg-danger/10" : "hover:text-accent hover:bg-accent-soft"}`}
    >
      {children}
    </button>
  );
}
