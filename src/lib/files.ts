import path from "node:path";

const SAFE_CHARS = /[^a-zA-Z0-9._-]+/g;

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

export const ACCEPTED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const CONVERTIBLE_IMAGE_MIME = new Set([
  "image/tiff",
  "image/bmp",
  "image/heic",
  "image/heif",
  "image/avif",
]);

const EXTENSION_MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".bmp": "image/bmp",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".avif": "image/avif",
};

export function inferMimeFromName(filename: string) {
  const ext = path.extname(filename).toLowerCase();
  return EXTENSION_MIME_MAP[ext];
}

export function sanitizeFilename(filename: string) {
  const base = path.basename(filename);
  return base.replace(SAFE_CHARS, "_");
}

export function isZipMime(mime: string) {
  return (
    mime === "application/zip" ||
    mime === "application/x-zip-compressed" ||
    mime === "application/octet-stream"
  );
}
