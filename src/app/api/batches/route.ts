import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { extractUploads } from "@/lib/upload";
import { normalizeImage } from "@/lib/image-utils";
import { buildPrompt, createStyleDescription } from "@/lib/prompts";
import { enqueueJob } from "@/lib/queue";
import { ensureBatchDirs, writeBatch } from "@/lib/storage";
import { createStyleToken } from "@/lib/style";
import type { BatchRecord, BatchSettings, OutputFormat, PresetKey } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_SETTINGS: BatchSettings = {
  preset: "sunny-website",
  strength: 3,
  outputFormat: "jpg",
  maxWidth: 2400,
};

const PRESETS: PresetKey[] = [
  "sunny-website",
  "golden-hour-luxury",
  "crisp-modern",
  "warm-interior",
  "pool-hero-shots",
  "twilight-realism",
];

const OUTPUT_FORMATS: OutputFormat[] = ["jpg", "png", "webp"];
const OUTPUT_WIDTHS = [1600, 2400, 3200, 3840];

function parseSettings(formData: FormData): BatchSettings {
  const preset = formData.get("preset")?.toString() ?? DEFAULT_SETTINGS.preset;
  const strength = Number(formData.get("strength") ?? DEFAULT_SETTINGS.strength);
  const outputFormat =
    formData.get("outputFormat")?.toString() ?? DEFAULT_SETTINGS.outputFormat;
  const maxWidth = Number(formData.get("maxWidth") ?? DEFAULT_SETTINGS.maxWidth);

  return {
    preset: PRESETS.includes(preset as PresetKey)
      ? (preset as PresetKey)
      : DEFAULT_SETTINGS.preset,
    strength:
      Number.isFinite(strength) && strength >= 1 && strength <= 5
        ? strength
        : DEFAULT_SETTINGS.strength,
    outputFormat: OUTPUT_FORMATS.includes(outputFormat as OutputFormat)
      ? (outputFormat as OutputFormat)
      : DEFAULT_SETTINGS.outputFormat,
    maxWidth: OUTPUT_WIDTHS.includes(maxWidth)
      ? maxWidth
      : DEFAULT_SETTINGS.maxWidth,
  };
}

function stableFilename(index: number, name: string) {
  const padded = String(index + 1).padStart(3, "0");
  const base = name.replace(/\s+/g, "-");
  return `${padded}-${base}`;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const settings = parseSettings(formData);
    const files = formData.getAll("files").filter((item) => item instanceof File) as File[];

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No files uploaded." },
        { status: 400 },
      );
    }

    const candidates = await extractUploads(files);
    if (candidates.length === 0) {
      return NextResponse.json(
        { error: "No valid images found." },
        { status: 400 },
      );
    }

    const batchId = crypto.randomUUID();
    await ensureBatchDirs(batchId);

    const styleToken = createStyleToken(batchId, settings);
    const styleDescription = createStyleDescription(settings);
    const prompt = buildPrompt({
      settings,
      styleToken,
      styleDescription,
    });

    const filesRecords: BatchRecord["files"] = [];
    const queuedJobs: Array<{ batchId: string; fileId: string }> = [];
    let index = 0;
    for (const candidate of candidates) {
      const normalized = await normalizeImage(
        candidate.originalName,
        candidate.buffer,
        candidate.mimeType,
      );
      const fileId = crypto.randomUUID();
      const filename = stableFilename(index, normalized.filename);
      const originalPath = path.join(
        process.cwd(),
        "data",
        "batches",
        batchId,
        "original",
        filename,
      );
      await fs.writeFile(originalPath, normalized.buffer);
      filesRecords.push({
        id: fileId,
        originalName: candidate.originalName,
        status: "queued",
        originalPath,
      });
      queuedJobs.push({ batchId, fileId });
      index += 1;
    }

    const batch: BatchRecord = {
      batchId,
      createdAt: new Date().toISOString(),
      styleToken,
      styleDescription,
      prompt,
      settings,
      files: filesRecords,
    };
    await writeBatch(batch);
    queuedJobs.forEach((job) => enqueueJob(job));

    return NextResponse.json({ batchId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
