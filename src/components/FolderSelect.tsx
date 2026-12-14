import { useMemo } from "react";
import { Folder, FolderRoot } from "lucide-react";
import { useAppStore } from "../store/appStore";
import { listFolders } from "../lib/folders";
import { Dropdown } from "./Dropdown";

interface Props {
  value: string;
  onChange: (dir: string) => void;
  className?: string;
  title?: string;
}

/** Pick a folder in the open collection (root first, nested ones indented). */
export function FolderSelect({ value, onChange, className = "", title }: Props) {
  const tree = useAppStore((s) => s.tree);
  const folders = useMemo(() => (tree ? listFolders(tree) : []), [tree]);
  if (!tree) return null;

  const options = folders.map((f) => ({
    value: f.path,
    indent: f.depth,
    label: (
      <span className="flex items-center gap-2 min-w-0">
        {f.depth === 0
          ? <FolderRoot size={14} className="text-lav flex-shrink-0" />
          : <Folder size={14} className="text-lav flex-shrink-0" />}
        <span className="truncate">{f.depth === 0 ? `${f.label} (top level)` : f.label}</span>
      </span>
    ),
  }));

  return (
    <Dropdown
      value={value}
      onChange={onChange}
      options={options}
      ariaLabel="Folder"
      title={title}
      menuWidth={240}
      renderValue={(opt) => {
        const f = folders.find((x) => x.path === opt?.value);
        return (
          <span className="flex items-center gap-2 min-w-0">
            <Folder size={13} className="text-lav flex-shrink-0" />
            <span className="truncate">{f ? (f.depth === 0 ? "Top level" : f.label) : "Choose folder"}</span>
          </span>
        );
      }}
      className={`h-8 pl-2.5 pr-2.5 rounded-xl bg-card border border-border text-[13px] text-text-secondary hover:border-lav/60 ${className}`}
    />
  );
}
