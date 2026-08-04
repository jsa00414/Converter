import { NextResponse } from "next/server";
import { FORMATS, categoryLabel, getTargetsForSource } from "@/lib/formats";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const source = searchParams.get("source");

  if (source) {
    const targets = getTargetsForSource(source);
    return NextResponse.json({ source, targets });
  }

  const byCategory = FORMATS.reduce<Record<string, typeof FORMATS>>(
    (acc, format) => {
      const key = categoryLabel(format.category);
      (acc[key] ??= []).push(format);
      return acc;
    },
    {},
  );

  return NextResponse.json({ formats: FORMATS, byCategory });
}
