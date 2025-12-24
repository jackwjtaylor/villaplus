import archiver from "archiver";
import path from "node:path";
import { PassThrough, Readable } from "node:stream";
import { NextResponse } from "next/server";
import { readBatch } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ batchId: string }> },
) {
  try {
    const { batchId } = await params;
    const batch = await readBatch(batchId);
    const editedFiles = batch.files.filter(
      (file) => file.status === "done" && file.editedPath,
    );

    if (editedFiles.length === 0) {
      return NextResponse.json(
        { error: "No edited images to download." },
        { status: 400 },
      );
    }

    const archive = archiver("zip", { zlib: { level: 9 } });
    const stream = new PassThrough();

    archive.on("error", (error) => {
      console.error("ZIP generation error", error);
      stream.destroy(error);
    });

    archive.pipe(stream);
    for (const file of editedFiles) {
      const filename = path.basename(file.editedPath as string);
      archive.file(file.editedPath as string, { name: filename });
    }
    archive.finalize();

    return new Response(Readable.toWeb(stream), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="batch-${batchId}.zip"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Batch not found." }, { status: 404 });
  }
}
