import AdmZip from "adm-zip";
import {
  ACCEPTED_IMAGE_MIME,
  CONVERTIBLE_IMAGE_MIME,
  MAX_IMAGE_BYTES,
  inferMimeFromName,
  isZipMime,
} from "./files";

export type UploadCandidate = {
  originalName: string;
  buffer: Buffer;
  mimeType: string;
};

function resolveMimeType(name: string, mimeType?: string) {
  return mimeType || inferMimeFromName(name) || "application/octet-stream";
}

function assertImageSize(name: string, size: number) {
  if (size > MAX_IMAGE_BYTES) {
    throw new Error(
      `${name} exceeds the ${MAX_IMAGE_BYTES / (1024 * 1024)}MB limit.`,
    );
  }
}

export async function extractUploads(files: File[]) {
  const candidates: UploadCandidate[] = [];

  for (const file of files) {
    const mimeType = resolveMimeType(file.name, file.type);
    if (isZipMime(mimeType)) {
      const zipBuffer = Buffer.from(await file.arrayBuffer());
      const zip = new AdmZip(zipBuffer);
      const entries = zip.getEntries();
      for (const entry of entries) {
        if (entry.isDirectory) {
          continue;
        }
        const name = entry.entryName;
        if (name.startsWith("__MACOSX/") || name.startsWith(".")) {
          continue;
        }
        const entryMime = resolveMimeType(name);
        if (
          !ACCEPTED_IMAGE_MIME.has(entryMime) &&
          !CONVERTIBLE_IMAGE_MIME.has(entryMime)
        ) {
          throw new Error(`Unsupported file in ZIP: ${name}`);
        }
        const buffer = entry.getData();
        assertImageSize(name, buffer.length);
        candidates.push({ originalName: name, buffer, mimeType: entryMime });
      }
      continue;
    }

    if (
      !ACCEPTED_IMAGE_MIME.has(mimeType) &&
      !CONVERTIBLE_IMAGE_MIME.has(mimeType)
    ) {
      throw new Error(`Unsupported file type: ${file.name}`);
    }
    assertImageSize(file.name, file.size);
    const buffer = Buffer.from(await file.arrayBuffer());
    candidates.push({ originalName: file.name, buffer, mimeType });
  }

  return candidates;
}
