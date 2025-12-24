import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import { enqueueJob } from "@/lib/queue";
import { readBatch, updateBatchFile } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ batchId: string }> },
) {
  try {
    const { batchId } = await params;
    const body = (await request.json()) as { fileId?: string };
    if (!body?.fileId) {
      return NextResponse.json({ error: "fileId is required." }, { status: 400 });
    }

    const batch = await readBatch(batchId);
    const target = batch.files.find((file) => file.id === body.fileId);
    if (!target) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    if (target.editedPath) {
      await fs.rm(target.editedPath, { force: true });
    }

    await updateBatchFile(batchId, body.fileId, (file) => ({
      ...file,
      status: "queued",
      error: undefined,
      editedPath: undefined,
      startedAt: undefined,
      finishedAt: undefined,
      processingMs: undefined,
    }));

    enqueueJob({ batchId, fileId: body.fileId });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Retry failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
