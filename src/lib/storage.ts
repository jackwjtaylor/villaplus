import fs from "node:fs/promises";
import path from "node:path";
import type { BatchRecord } from "./types";

export const DATA_ROOT = path.join(process.cwd(), "data", "batches");

export function getBatchDir(batchId: string) {
  return path.join(DATA_ROOT, batchId);
}

export function getBatchFilePath(batchId: string) {
  return path.join(getBatchDir(batchId), "batch.json");
}

export async function ensureBatchDirs(batchId: string) {
  const base = getBatchDir(batchId);
  await fs.mkdir(path.join(base, "original"), { recursive: true });
  await fs.mkdir(path.join(base, "edited"), { recursive: true });
  await fs.mkdir(path.join(base, "work"), { recursive: true });
}

export async function writeBatch(batch: BatchRecord) {
  const batchPath = getBatchFilePath(batch.batchId);
  await fs.mkdir(path.dirname(batchPath), { recursive: true });
  await fs.writeFile(batchPath, JSON.stringify(batch, null, 2));
}

export async function readBatch(batchId: string): Promise<BatchRecord> {
  const batchPath = getBatchFilePath(batchId);
  const contents = await fs.readFile(batchPath, "utf-8");
  return JSON.parse(contents) as BatchRecord;
}

export async function updateBatch(
  batchId: string,
  updater: (batch: BatchRecord) => BatchRecord,
) {
  const batch = await readBatch(batchId);
  const updated = updater(batch);
  await writeBatch(updated);
  return updated;
}

export async function updateBatchFile(
  batchId: string,
  fileId: string,
  updater: (file: BatchRecord["files"][number]) => BatchRecord["files"][number],
) {
  return updateBatch(batchId, (batch) => {
    const files = batch.files.map((file) =>
      file.id === fileId ? updater(file) : file,
    );
    return { ...batch, files };
  });
}
