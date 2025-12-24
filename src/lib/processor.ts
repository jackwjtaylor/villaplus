import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { editImage } from "@/ai/editImage";
import { getBatchDir, readBatch, updateBatchFile } from "./storage";
import type { BatchRecord, OutputFormat } from "./types";

export type QueueJob = {
  batchId: string;
  fileId: string;
};

async function prepareInputBuffer(
  originalPath: string,
  maxWidth: number,
): Promise<Buffer> {
  const image = sharp(originalPath);
  const metadata = await image.metadata();
  const shouldResize = metadata.width && metadata.width > maxWidth;
  const pipeline = shouldResize ? image.resize({ width: maxWidth }) : image;
  return pipeline.png().toBuffer();
}

async function finalizeOutputBuffer(
  editedBuffer: Buffer,
  outputFormat: OutputFormat,
  maxWidth: number,
): Promise<Buffer> {
  const image = sharp(editedBuffer);
  const metadata = await image.metadata();
  const shouldResize = metadata.width && metadata.width > maxWidth;
  const pipeline = shouldResize ? image.resize({ width: maxWidth }) : image;
  if (outputFormat === "jpg") {
    return pipeline.jpeg({ quality: 92 }).toBuffer();
  }
  if (outputFormat === "webp") {
    return pipeline.webp({ quality: 92 }).toBuffer();
  }
  return pipeline.png().toBuffer();
}

function getOutputExtension(format: OutputFormat) {
  if (format === "jpg") {
    return "jpg";
  }
  return format;
}

function getPrompt(batch: BatchRecord) {
  return batch.prompt;
}

export async function processJob(job: QueueJob) {
  const batch = await readBatch(job.batchId);
  const file = batch.files.find((item) => item.id === job.fileId);
  if (!file) {
    return;
  }

  const startedAt = new Date().toISOString();
  await updateBatchFile(job.batchId, job.fileId, (item) => ({
    ...item,
    status: "processing",
    startedAt,
    error: undefined,
  }));

  const startTime = Date.now();
  try {
    const inputBuffer = await prepareInputBuffer(
      file.originalPath,
      batch.settings.maxWidth,
    );
    const edited = await editImage({
      inputBuffer,
      prompt: getPrompt(batch),
      outputFormat: batch.settings.outputFormat,
    });
    const outputBuffer = await finalizeOutputBuffer(
      edited,
      batch.settings.outputFormat,
      batch.settings.maxWidth,
    );
    const extension = getOutputExtension(batch.settings.outputFormat);
    const editedPath = path.join(
      getBatchDir(job.batchId),
      "edited",
      `${file.id}.${extension}`,
    );
    await fs.writeFile(editedPath, outputBuffer);
    const finishedAt = new Date().toISOString();
    await updateBatchFile(job.batchId, job.fileId, (item) => ({
      ...item,
      status: "done",
      editedPath,
      finishedAt,
      processingMs: Date.now() - startTime,
    }));
  } catch (error) {
    const finishedAt = new Date().toISOString();
    const message =
      error instanceof Error ? error.message : "Unknown processing error.";
    await updateBatchFile(job.batchId, job.fileId, (item) => ({
      ...item,
      status: "failed",
      error: message,
      finishedAt,
      processingMs: Date.now() - startTime,
    }));
  }
}
