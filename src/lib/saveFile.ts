import { invoke } from "@tauri-apps/api/core";
import { save } from "@tauri-apps/plugin-dialog";

export interface SaveFormat { name: string; ext: string; render: () => string; }

/** Ask where to save; the extension the user ends up with picks the format (first one by default). */
export async function saveAs(title: string, baseName: string, formats: SaveFormat[]): Promise<string | null> {
  const dest = await save({
    title,
    defaultPath: `${baseName}.${formats[0].ext}`,
    filters: formats.map((f) => ({ name: f.name, extensions: [f.ext] })),
  });
  if (typeof dest !== "string") return null;
  const ext = dest.split(".").pop()?.toLowerCase();
  const fmt = formats.find((f) => f.ext === ext) ?? formats[0];
  await invoke("write_text_file", { path: dest, contents: fmt.render() });
  return dest;
}

export const stamp = () => new Date().toISOString().slice(0, 16).replace("T", "-").replace(":", "");
