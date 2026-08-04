import { NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { unlink } from "node:fs/promises";
import { Readable } from "node:stream";
import { runConversion } from "@/lib/convert";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const targetFormat = String(form.get("targetFormat") || "");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }
    if (!targetFormat) {
      return NextResponse.json({ error: "Missing targetFormat" }, { status: 400 });
    }

    const result = await runConversion({ file, targetFormat });
    const nodeStream = createReadStream(result.outputPath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    // Clean up after the response finishes streaming
    nodeStream.on("close", () => {
      void unlink(result.outputPath).catch(() => undefined);
    });

    const asciiName = result.filename.replace(/[^\x20-\x7E]/g, "_");
    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": result.mime,
        "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(result.filename)}`,
        "X-Job-Id": result.jobId,
        "X-Output-Filename": result.filename,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Conversion failed";
    const status = /too large|missing|unrecognized|unsupported|cannot convert/i.test(message)
      ? 400
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
