import path from "node:path";
import { unlink } from "node:fs/promises";
import { v4 as uuid } from "uuid";
import {
  getFormat,
  normalizeFormatId,
  getTargetsForSource,
  MAX_FILE_BYTES,
  type FormatDef,
} from "@/lib/formats";
import { ensureDataDirs, OUTPUTS_DIR, UPLOADS_DIR, safeBasename } from "@/lib/paths";
import {
  convertImage,
  imagesToPdf,
  isImageFormat,
  outputExtFor,
  stemFromFilename,
} from "@/lib/convert/image";
import { convertMedia } from "@/lib/convert/media";

export interface ConversionResult {
  jobId: string;
  filename: string;
  mime: string;
  outputPath: string;
  size: number;
}

export async function runConversion(opts: {
  file: File;
  targetFormat: string;
}): Promise<ConversionResult> {
  const { file, targetFormat: rawTarget } = opts;
  if (!file || file.size === 0) {
    throw new Error("No file uploaded");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`File too large. Max size is ${Math.round(MAX_FILE_BYTES / (1024 * 1024))} MB`);
  }

  const sourceName = file.name || "upload";
  const sourceFormat =
    getFormat(normalizeFormatId(path.extname(sourceName))) ??
    guessFromMime(file.type);

  if (!sourceFormat) {
    throw new Error("Unrecognized source format. Try a supported image, audio, or video file.");
  }

  const targetId = normalizeFormatId(rawTarget);
  const targetFormat = getFormat(targetId);
  if (!targetFormat) {
    throw new Error(`Unsupported target format: ${rawTarget}`);
  }

  const allowed = getTargetsForSource(sourceFormat.id);
  if (!allowed.some((f) => f.id === targetFormat.id)) {
    throw new Error(
      `Cannot convert ${sourceFormat.label} → ${targetFormat.label}`,
    );
  }

  await ensureDataDirs();
  const jobId = uuid();
  const inputPath = path.join(
    UPLOADS_DIR,
    `${jobId}_in_${safeBasename(sourceName)}`,
  );
  const outExt = outputExtFor(targetFormat.id);
  const outName = `${stemFromFilename(sourceName)}.${outExt}`;
  const outputPath = path.join(OUTPUTS_DIR, `${jobId}_${safeBasename(outName)}`);

  const buffer = Buffer.from(await file.arrayBuffer());
  const { writeFile, stat } = await import("node:fs/promises");
  await writeFile(inputPath, buffer);

  try {
    await dispatchConvert({
      inputPath,
      outputPath,
      source: sourceFormat,
      target: targetFormat,
    });
  } finally {
    await unlink(inputPath).catch(() => undefined);
  }

  const st = await stat(outputPath);
  return {
    jobId,
    filename: outName,
    mime: targetFormat.mime,
    outputPath,
    size: st.size,
  };
}

function guessFromMime(mime: string): FormatDef | undefined {
  if (!mime) return undefined;
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/avif": "avif",
    "image/tiff": "tiff",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/ogg": "ogg",
    "audio/flac": "flac",
    "audio/aac": "aac",
    "audio/mp4": "m4a",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
    "video/x-msvideo": "avi",
    "video/x-matroska": "mkv",
  };
  const id = map[mime];
  return id ? getFormat(id) : undefined;
}

async function dispatchConvert(opts: {
  inputPath: string;
  outputPath: string;
  source: FormatDef;
  target: FormatDef;
}): Promise<void> {
  const { inputPath, outputPath, source, target } = opts;

  if (target.id === "pdf") {
    if (!isImageFormat(source.id)) {
      throw new Error("PDF conversion currently supports images only");
    }
    await imagesToPdf(inputPath, outputPath);
    return;
  }

  if (isImageFormat(source.id) && isImageFormat(target.id)) {
    await convertImage(inputPath, outputPath, target.id);
    return;
  }

  if (source.category === "video" && target.category === "audio") {
    await convertMedia(inputPath, outputPath, target.id, "extract-audio");
    return;
  }

  if (source.category === "audio" && target.category === "audio") {
    await convertMedia(inputPath, outputPath, target.id, "audio");
    return;
  }

  if (source.category === "video" && target.category === "video") {
    await convertMedia(inputPath, outputPath, target.id, "video");
    return;
  }

  throw new Error(`No converter for ${source.id} → ${target.id}`);
}
