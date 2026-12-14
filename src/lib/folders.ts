import type { TreeNode } from "../types";

export interface FolderOption { path: string; label: string; depth: number; }

/** Every folder in the collection (root first), in tree order. */
export function listFolders(root: TreeNode): FolderOption[] {
  const out: FolderOption[] = [{ path: root.path, label: root.name, depth: 0 }];
  const walk = (node: TreeNode, depth: number) => {
    for (const c of node.children) {
      if (!c.isDir) continue;
      out.push({ path: c.path, label: c.name, depth });
      walk(c, depth + 1);
    }
  };
  walk(root, 1);
  return out;
}

export function findNode(root: TreeNode, path: string): TreeNode | null {
  if (root.path === path) return root;
  for (const c of root.children) {
    const hit = findNode(c, path);
    if (hit) return hit;
  }
  return null;
}

export const parentDir = (p: string) => p.replace(/[\\/][^\\/]+$/, "");
export const baseName = (p: string) => (p.split(/[\\/]/).pop() || "").replace(/\.ohy$/, "");

/** `base`, or `base 2`, `base 3`… whichever isn't taken (case-insensitive, like macOS). */
export function uniqueName(taken: string[], base: string): string {
  const set = new Set(taken.map((t) => t.toLowerCase()));
  if (!set.has(base.toLowerCase())) return base;
  let i = 2;
  while (set.has(`${base} ${i}`.toLowerCase())) i++;
  return `${base} ${i}`;
}
