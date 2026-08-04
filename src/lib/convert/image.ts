import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { writeFile } from "node:fs/promises";
import path from "node:path";

const SHARP_FORMATS = new Set(["png", "jpg", "webp", "avif", "gif", "tiff"]);

export async function convertImage(
  inputPath: string,
  outputPath: string,
  targetFormat: string,
): Promise<void> {
  if (!SHARP_FORMATS.has(targetFormat)) {
    throw new Error(`Unsupported image target: ${targetFormat}`);
  }

  let pipeline = sharp(inputPath, { animated: targetFormat === "gif" }).rotate();

  switch (targetFormat) {
    case "jpg":
      pipeline = pipeline.jpeg({ quality: 90, mozjpeg: true });
      break;
    case "png":
      pipeline = pipeline.png({ compressionLevel: 8 });
      break;
    case "webp":
      pipeline = pipeline.webp({ quality: 90 });
      break;
    case "avif":
      pipeline = pipeline.avif({ quality: 70 });
      break;
    case "gif":
      pipeline = pipeline.gif();
      break;
    case "tiff":
      pipeline = pipeline.tiff({ compression: "lzw" });
      break;
    default:
      throw new Error(`Unsupported image target: ${targetFormat}`);
  }

  await pipeline.toFile(outputPath);
}

export async function imagesToPdf(
  inputPath: string,
  outputPath: string,
): Promise<void> {
  const image = sharp(inputPath).rotate();
  const meta = await image.metadata();
  const pngBuffer = await image.png().toBuffer();

  const pdf = await PDFDocument.create();
  const embedded = await pdf.embedPng(pngBuffer);
  const width = meta.width ?? embedded.width;
  const height = meta.height ?? embedded.height;
  const page = pdf.addPage([width, height]);
  page.drawImage(embedded, { x: 0, y: 0, width, height });

  const bytes = await pdf.save();
  await writeFile(outputPath, bytes);
}

export function isImageFormat(id: string): boolean {
  return SHARP_FORMATS.has(id);
}

export function outputExtFor(targetFormat: string): string {
  return targetFormat;
}

export async function readOutputAsBuffer(outputPath: string): Promise<Buffer> {
  return readFile(outputPath);
}

export function stemFromFilename(filename: string): string {
  return path.parse(filename).name;
}
