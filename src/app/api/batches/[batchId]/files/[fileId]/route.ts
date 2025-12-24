import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { readBatch } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ batchId: string; fileId: string }> },
) {
  try {
    const { batchId, fileId } = await params;
    const batch = await readBatch(batchId);
    const file = batch.files.find((item) => item.id === fileId);
    if (!file) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const variant = searchParams.get("variant") ?? "original";
    const filePath = variant === "edited" ? file.editedPath : file.originalPath;
    if (!filePath) {
      return NextResponse.json({ error: "File not available." }, { status: 404 });
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = CONTENT_TYPES[ext] ?? "application/octet-stream";
    const stream = fs.createReadStream(filePath);

    return new Response(Readable.toWeb(stream), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Batch not found." }, { status: 404 });
  }
}
