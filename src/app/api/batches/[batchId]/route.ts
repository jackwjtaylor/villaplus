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
    return NextResponse.json(batch);
  } catch {
    return NextResponse.json({ error: "Batch not found." }, { status: 404 });
  }
}
