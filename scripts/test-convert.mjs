#!/usr/bin/env node
import { spawn } from "node:child_process";
import { writeFile, mkdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = path.join(root, "data", "tmp-test");

async function main() {
  await mkdir(tmp, { recursive: true });
  const pngPath = path.join(tmp, "sample.png");

  // Generate a tiny PNG via sharp
  const sharp = (await import("sharp")).default;
  await sharp({
    create: {
      width: 48,
      height: 48,
      channels: 3,
      background: { r: 30, g: 140, b: 90 },
    },
  })
    .png()
    .toFile(pngPath);

  const base = process.env.BASE_URL || "http://127.0.0.1:3000";

  // Image → WebP
  {
    const form = new FormData();
    const buf = await readFile(pngPath);
    form.append("file", new Blob([buf], { type: "image/png" }), "sample.png");
    form.append("targetFormat", "webp");
    const res = await fetch(`${base}/api/convert`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`png→webp failed: ${res.status} ${await res.text()}`);
    const out = Buffer.from(await res.arrayBuffer());
    if (out.length < 10) throw new Error("webp output too small");
    console.log("✓ png → webp", out.length, "bytes");
  }

  // Image → PDF
  {
    const form = new FormData();
    const buf = await readFile(pngPath);
    form.append("file", new Blob([buf], { type: "image/png" }), "sample.png");
    form.append("targetFormat", "pdf");
    const res = await fetch(`${base}/api/convert`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`png→pdf failed: ${res.status} ${await res.text()}`);
    const out = Buffer.from(await res.arrayBuffer());
    if (out.slice(0, 4).toString() !== "%PDF") throw new Error("not a pdf");
    console.log("✓ png → pdf", out.length, "bytes");
  }

  // Audio → MP3 via ffmpeg sample
  const wavPath = path.join(tmp, "tone.wav");
  await new Promise((resolve, reject) => {
    const ff = spawn("ffmpeg", [
      "-y",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=440:duration=0.3",
      wavPath,
    ]);
    ff.on("close", (c) => (c === 0 ? resolve() : reject(new Error("ffmpeg tone failed"))));
  });

  {
    const form = new FormData();
    const buf = await readFile(wavPath);
    form.append("file", new Blob([buf], { type: "audio/wav" }), "tone.wav");
    form.append("targetFormat", "mp3");
    const res = await fetch(`${base}/api/convert`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`wav→mp3 failed: ${res.status} ${await res.text()}`);
    const out = Buffer.from(await res.arrayBuffer());
    if (out.length < 100) throw new Error("mp3 output too small");
    console.log("✓ wav → mp3", out.length, "bytes");
  }

  const formats = await fetch(`${base}/api/formats`).then((r) => r.json());
  console.log("✓ formats", formats.formats.length);

  await unlink(pngPath).catch(() => {});
  await unlink(wavPath).catch(() => {});
  console.log("All conversion smoke tests passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
