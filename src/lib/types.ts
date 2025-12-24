export type PresetKey =
  | "sunny-website"
  | "golden-hour-luxury"
  | "crisp-modern"
  | "warm-interior"
  | "pool-hero-shots"
  | "twilight-realism";

export type OutputFormat = "jpg" | "png" | "webp";

export type BatchSettings = {
  preset: PresetKey;
  strength: number;
  outputFormat: OutputFormat;
  maxWidth: number;
};

export type BatchFileStatus = "queued" | "processing" | "done" | "failed";

export type BatchFileRecord = {
  id: string;
  originalName: string;
  status: BatchFileStatus;
  error?: string;
  originalPath: string;
  editedPath?: string;
  startedAt?: string;
  finishedAt?: string;
  processingMs?: number;
};

export type BatchRecord = {
  batchId: string;
  createdAt: string;
  styleToken: string;
  styleDescription: string;
  prompt: string;
  settings: BatchSettings;
  files: BatchFileRecord[];
};
