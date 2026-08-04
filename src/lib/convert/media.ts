import { spawn } from "node:child_process";

const AUDIO_CODECS: Record<string, string[]> = {
  mp3: ["-c:a", "libmp3lame", "-q:a", "2"],
  wav: ["-c:a", "pcm_s16le"],
  ogg: ["-c:a", "libvorbis", "-q:a", "5"],
  flac: ["-c:a", "flac"],
  aac: ["-c:a", "aac", "-b:a", "192k"],
  m4a: ["-c:a", "aac", "-b:a", "192k"],
};

const VIDEO_ARGS: Record<string, string[]> = {
  mp4: ["-c:v", "libx264", "-preset", "fast", "-crf", "23", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
  webm: ["-c:v", "libvpx-vp9", "-crf", "32", "-b:v", "0", "-c:a", "libopus", "-b:a", "96k"],
  mkv: ["-c:v", "libx264", "-preset", "fast", "-crf", "23", "-c:a", "aac", "-b:a", "128k"],
  avi: ["-c:v", "libx264", "-preset", "fast", "-crf", "23", "-c:a", "mp3", "-b:a", "128k"],
  mov: ["-c:v", "libx264", "-preset", "fast", "-crf", "23", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"],
};

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    proc.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    proc.on("error", (err) => reject(err));
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.trim() || `ffmpeg exited with code ${code}`));
    });
  });
}

export async function convertMedia(
  inputPath: string,
  outputPath: string,
  targetFormat: string,
  kind: "audio" | "video" | "extract-audio",
): Promise<void> {
  if (kind === "extract-audio" || kind === "audio") {
    const codecArgs = AUDIO_CODECS[targetFormat];
    if (!codecArgs) throw new Error(`Unsupported audio target: ${targetFormat}`);
    await runFfmpeg(["-i", inputPath, "-vn", ...codecArgs, outputPath]);
    return;
  }

  const videoArgs = VIDEO_ARGS[targetFormat];
  if (!videoArgs) throw new Error(`Unsupported video target: ${targetFormat}`);
  await runFfmpeg(["-i", inputPath, ...videoArgs, outputPath]);
}
