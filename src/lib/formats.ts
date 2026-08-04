export type FormatCategory = "image" | "audio" | "video" | "document";

export interface FormatDef {
  id: string;
  label: string;
  ext: string;
  mime: string;
  category: FormatCategory;
  /** Input formats that can convert into this format (same category unless noted). */
  acceptsFrom?: string[];
}

export const FORMATS: FormatDef[] = [
  // Images
  { id: "png", label: "PNG", ext: "png", mime: "image/png", category: "image" },
  { id: "jpg", label: "JPG", ext: "jpg", mime: "image/jpeg", category: "image" },
  { id: "webp", label: "WEBP", ext: "webp", mime: "image/webp", category: "image" },
  { id: "avif", label: "AVIF", ext: "avif", mime: "image/avif", category: "image" },
  { id: "gif", label: "GIF", ext: "gif", mime: "image/gif", category: "image" },
  { id: "tiff", label: "TIFF", ext: "tiff", mime: "image/tiff", category: "image" },
  // Audio
  { id: "mp3", label: "MP3", ext: "mp3", mime: "audio/mpeg", category: "audio" },
  { id: "wav", label: "WAV", ext: "wav", mime: "audio/wav", category: "audio" },
  { id: "ogg", label: "OGG", ext: "ogg", mime: "audio/ogg", category: "audio" },
  { id: "flac", label: "FLAC", ext: "flac", mime: "audio/flac", category: "audio" },
  { id: "aac", label: "AAC", ext: "aac", mime: "audio/aac", category: "audio" },
  { id: "m4a", label: "M4A", ext: "m4a", mime: "audio/mp4", category: "audio" },
  // Video
  { id: "mp4", label: "MP4", ext: "mp4", mime: "video/mp4", category: "video" },
  { id: "webm", label: "WEBM", ext: "webm", mime: "video/webm", category: "video" },
  { id: "mkv", label: "MKV", ext: "mkv", mime: "video/x-matroska", category: "video" },
  { id: "avi", label: "AVI", ext: "avi", mime: "video/x-msvideo", category: "video" },
  { id: "mov", label: "MOV", ext: "mov", mime: "video/quicktime", category: "video" },
  // Document / cross
  {
    id: "pdf",
    label: "PDF",
    ext: "pdf",
    mime: "application/pdf",
    category: "document",
    acceptsFrom: ["png", "jpg", "webp", "gif", "tiff", "avif"],
  },
];

const ALIASES: Record<string, string> = {
  jpeg: "jpg",
  jpe: "jpg",
  tif: "tiff",
  wave: "wav",
};

export function normalizeFormatId(raw: string): string {
  const id = raw.toLowerCase().replace(/^\./, "");
  return ALIASES[id] ?? id;
}

export function getFormat(id: string): FormatDef | undefined {
  const normalized = normalizeFormatId(id);
  return FORMATS.find((f) => f.id === normalized || f.ext === normalized);
}

export function detectFormatFromFilename(filename: string): FormatDef | undefined {
  const ext = filename.includes(".")
    ? filename.split(".").pop()!.toLowerCase()
    : "";
  if (!ext) return undefined;
  return getFormat(ext);
}

export function getTargetsForSource(sourceId: string): FormatDef[] {
  const source = getFormat(sourceId);
  if (!source) return [];

  return FORMATS.filter((target) => {
    if (target.id === source.id) return false;
    if (target.acceptsFrom) {
      return target.acceptsFrom.includes(source.id);
    }
    if (source.category === "video" && target.category === "audio") {
      return true;
    }
    return target.category === source.category;
  });
}

export function categoryLabel(category: FormatCategory): string {
  switch (category) {
    case "image":
      return "Images";
    case "audio":
      return "Audio";
    case "video":
      return "Video";
    case "document":
      return "Documents";
  }
}

export const MAX_FILE_BYTES = 80 * 1024 * 1024; // 80 MB
