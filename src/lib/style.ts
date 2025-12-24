import crypto from "node:crypto";
import type { BatchSettings } from "./types";

export function createStyleToken(batchId: string, settings: BatchSettings) {
  const seed = `${batchId}:${settings.preset}:${settings.strength}:${settings.outputFormat}:${settings.maxWidth}`;
  return crypto.createHash("sha256").update(seed).digest("hex").slice(0, 10);
}
