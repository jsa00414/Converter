import path from "node:path";
import { mkdir } from "node:fs/promises";

export const DATA_ROOT = path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
export const UPLOADS_DIR = path.join(/*turbopackIgnore: true*/ DATA_ROOT, "uploads");
export const OUTPUTS_DIR = path.join(/*turbopackIgnore: true*/ DATA_ROOT, "outputs");

export async function ensureDataDirs() {
  await mkdir(UPLOADS_DIR, { recursive: true });
  await mkdir(OUTPUTS_DIR, { recursive: true });
}

export function safeBasename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 180) || "file";
}
