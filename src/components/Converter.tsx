"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  detectFormatFromFilename,
  getTargetsForSource,
  MAX_FILE_BYTES,
  type FormatDef,
} from "@/lib/formats";

type JobStatus = "ready" | "converting" | "done" | "error";

interface ConversionJob {
  id: string;
  file: File;
  sourceLabel: string;
  sourceId: string;
  targets: FormatDef[];
  targetId: string;
  status: JobStatus;
  error?: string;
  downloadUrl?: string;
  downloadName?: string;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function Converter() {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [jobs, setJobs] = useState<ConversionJob[]>([]);
  const [dragging, setDragging] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      jobs.forEach((j) => {
        if (j.downloadUrl) URL.revokeObjectURL(j.downloadUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFiles = useCallback((fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const next: ConversionJob[] = [];
    let message: string | null = null;

    for (const file of incoming) {
      if (file.size > MAX_FILE_BYTES) {
        message = `${file.name} exceeds the ${Math.round(MAX_FILE_BYTES / (1024 * 1024))} MB limit.`;
        continue;
      }
      const source = detectFormatFromFilename(file.name);
      if (!source) {
        message = `Unsupported file: ${file.name}`;
        continue;
      }
      const targets = getTargetsForSource(source.id);
      if (targets.length === 0) {
        message = `No conversion targets for ${file.name}`;
        continue;
      }
      next.push({
        id: makeId(),
        file,
        sourceLabel: source.label,
        sourceId: source.id,
        targets,
        targetId: targets[0].id,
        status: "ready",
      });
    }

    if (message) setBanner(message);
    else setBanner(null);
    if (next.length) setJobs((prev) => [...next, ...prev]);
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  };

  const updateJob = (id: string, patch: Partial<ConversionJob>) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  };

  const removeJob = (id: string) => {
    setJobs((prev) => {
      const job = prev.find((j) => j.id === id);
      if (job?.downloadUrl) URL.revokeObjectURL(job.downloadUrl);
      return prev.filter((j) => j.id !== id);
    });
  };

  const convertOne = async (job: ConversionJob) => {
    updateJob(job.id, { status: "converting", error: undefined });
    try {
      const body = new FormData();
      body.append("file", job.file);
      body.append("targetFormat", job.targetId);
      const res = await fetch("/api/convert", { method: "POST", body });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || `Conversion failed (${res.status})`);
      }
      const blob = await res.blob();
      const name =
        res.headers.get("X-Output-Filename") ||
        `${job.file.name.replace(/\.[^.]+$/, "")}.${job.targetId}`;
      const url = URL.createObjectURL(blob);
      updateJob(job.id, {
        status: "done",
        downloadUrl: url,
        downloadName: name,
      });
    } catch (err) {
      updateJob(job.id, {
        status: "error",
        error: err instanceof Error ? err.message : "Conversion failed",
      });
    }
  };

  const convertAll = async () => {
    const pending = jobs.filter((j) => j.status === "ready" || j.status === "error");
    for (const job of pending) {
      await convertOne(job);
    }
  };

  const hasQueue = jobs.length > 0;
  const readyCount = jobs.filter((j) => j.status === "ready" || j.status === "error").length;

  return (
    <div className="relative z-10 w-full max-w-3xl mx-auto">
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          e.preventDefault();
          if (e.currentTarget === e.target) setDragging(false);
        }}
        onDrop={onDrop}
        className={`relative rounded-[2px] border border-dashed transition-colors duration-300 ${
          dragging
            ? "drop-active border-[var(--lime)] bg-[rgba(198,241,53,0.12)]"
            : "border-[rgba(223,236,227,0.35)] bg-[rgba(7,20,15,0.28)] backdrop-blur-[2px] hover:border-[rgba(198,241,53,0.55)]"
        }`}
      >
        <label
          htmlFor={inputId}
          className="flex cursor-pointer flex-col items-center justify-center gap-4 px-6 py-14 text-center sm:py-16"
        >
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--lime)] text-[var(--ink)] transition-transform duration-300 group-hover:scale-105">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 16V4m0 0l-4 4m4-4l4 4M4 16.5V18a2 2 0 002 2h12a2 2 0 002-2v-1.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--paper-bright)] sm:text-3xl">
            Drop files to convert
          </span>
          <span className="max-w-md text-[15px] leading-relaxed text-[rgba(242,247,243,0.72)]">
            Images, audio, and video up to {Math.round(MAX_FILE_BYTES / (1024 * 1024))} MB.
            Pick a target format and Shift does the rest.
          </span>
          <span className="mt-1 inline-flex items-center gap-2 bg-[var(--paper-bright)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-white">
            Choose files
          </span>
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="sr-only"
          multiple
          accept=".png,.jpg,.jpeg,.webp,.avif,.gif,.tiff,.tif,.mp3,.wav,.ogg,.flac,.aac,.m4a,.mp4,.webm,.mkv,.avi,.mov"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {banner && (
        <p className="mt-4 text-center text-sm text-[var(--lime-hot)]" role="status">
          {banner}
        </p>
      )}

      {hasQueue && (
        <div className="mt-8 space-y-3 animate-rise">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-[rgba(242,247,243,0.8)]">
              {jobs.length} file{jobs.length === 1 ? "" : "s"} in queue
            </p>
            {readyCount > 0 && (
              <button
                type="button"
                onClick={() => void convertAll()}
                className="bg-[var(--lime)] px-4 py-2 text-sm font-bold text-[var(--ink)] transition hover:bg-[var(--lime-hot)]"
              >
                Convert all
              </button>
            )}
          </div>

          <ul className="space-y-3">
            {jobs.map((job) => (
              <li
                key={job.id}
                className="border border-[rgba(223,236,227,0.18)] bg-[rgba(7,20,15,0.45)] px-4 py-4 backdrop-blur-sm sm:px-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[var(--paper-bright)]">
                      {job.file.name}
                    </p>
                    <p className="mt-1 text-xs text-[rgba(242,247,243,0.55)]">
                      {job.sourceLabel} · {formatBytes(job.file.size)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <label className="flex items-center gap-2 text-sm text-[rgba(242,247,243,0.75)]">
                      <span className="hidden sm:inline">to</span>
                      <select
                        value={job.targetId}
                        disabled={job.status === "converting"}
                        onChange={(e) =>
                          updateJob(job.id, {
                            targetId: e.target.value,
                            status: job.status === "done" ? "ready" : job.status,
                            downloadUrl: undefined,
                          })
                        }
                        className="appearance-none border border-[rgba(223,236,227,0.25)] bg-[var(--moss-deep)] px-3 py-2 text-sm font-semibold text-[var(--paper-bright)] outline-none focus:border-[var(--lime)]"
                      >
                        {job.targets.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    {job.status === "ready" || job.status === "error" ? (
                      <button
                        type="button"
                        onClick={() => void convertOne(job)}
                        className="bg-[var(--paper-bright)] px-4 py-2 text-sm font-bold text-[var(--ink)] hover:bg-white"
                      >
                        Convert
                      </button>
                    ) : null}

                    {job.status === "converting" ? (
                      <div className="flex w-28 flex-col gap-1">
                        <span className="text-xs uppercase tracking-wide text-[var(--lime)]">
                          Shifting…
                        </span>
                        <div className="h-1.5 overflow-hidden bg-[rgba(223,236,227,0.15)]">
                          <div className="progress-bar h-full w-2/3" />
                        </div>
                      </div>
                    ) : null}

                    {job.status === "done" && job.downloadUrl ? (
                      <a
                        href={job.downloadUrl}
                        download={job.downloadName}
                        className="bg-[var(--lime)] px-4 py-2 text-sm font-bold text-[var(--ink)] hover:bg-[var(--lime-hot)]"
                      >
                        Download
                      </a>
                    ) : null}

                    <button
                      type="button"
                      aria-label="Remove file"
                      onClick={() => removeJob(job.id)}
                      className="px-2 py-2 text-[rgba(242,247,243,0.45)] hover:text-[var(--paper-bright)]"
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                        <path
                          d="M3 3l8 8M11 3L3 11"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
                {job.error && (
                  <p className="mt-3 text-sm text-[#ffb4a2]" role="alert">
                    {job.error}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
