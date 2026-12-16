import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "./appStore";
import { findNode } from "../lib/folders";
import { runFolder, type CaseResult, type TestReport } from "../lib/testing/runner";
import type { TreeNode } from "../types";

interface TestStore {
  report: TestReport | null;
  /** Results so far while a run is going. */
  live: CaseResult[];
  running: boolean;
  total: number;
  /** Folder of the last run, for "Run again". */
  lastFolder: string | null;
  selected: number | null;
  run: (folderPath?: string) => Promise<void>;
  cancel: () => void;
  select: (i: number | null) => void;
}

let cancelled = false;

export const useTestStore = create<TestStore>((set, get) => ({
  report: null,
  live: [],
  running: false,
  total: 0,
  lastFolder: null,
  selected: null,

  run: async (folderPath) => {
    const app = useAppStore.getState();
    if (get().running || !app.collectionRoot) return;
    cancelled = false;
    set({ running: true, live: [], report: null, total: 0, selected: null });
    app.setPage("tests");
    try {
      // Re-read the folder so files written outside the app (by hand or by an AI) are included.
      const tree = await invoke<TreeNode>("read_collection_tree", { root: app.collectionRoot });
      app.setTree(tree);
      const folder = (folderPath && findNode(tree, folderPath)) || tree;
      set({ lastFolder: folder.path });
      const report = await runFolder({
        root: app.collectionRoot,
        collection: tree.name,
        folder,
        vars: app.activeVars(),
        environment: app.activeEnvName,
        isCancelled: () => cancelled,
        onCase: (c, _done, total) => set((s) => ({ live: [...s.live, c], total })),
      });
      const firstFail = report.cases.findIndex((c) => !c.pass);
      set({ report, selected: firstFail >= 0 ? firstFail : null });
    } finally {
      set({ running: false });
    }
  },

  cancel: () => { cancelled = true; },
  select: (i) => set({ selected: i }),
}));
