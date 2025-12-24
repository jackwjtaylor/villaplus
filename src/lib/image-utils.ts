import sharp from "sharp";
import {
  ACCEPTED_IMAGE_MIME,
  CONVERTIBLE_IMAGE_MIME,
  sanitizeFilename,
} from "./files";

export type NormalizedImage = {
  buffer: Buffer;
  filename: string;
  mimeType: string;
};

export async function normalizeImage(
  originalName: string,
  buffer: Buffer,
  mimeType: string,
) : Promise<NormalizedImage> {
  const safeName = sanitizeFilename(originalName);
  if (ACCEPTED_IMAGE_MIME.has(mimeType)) {
    return { buffer, filename: safeName, mimeType };
  }

  if (CONVERTIBLE_IMAGE_MIME.has(mimeType)) {
    const converted = await sharp(buffer).jpeg({ quality: 92 }).toBuffer();
    const base = safeName.replace(/\.[^.]+$/, "");
    return {
      buffer: converted,
      filename: `${base}.jpg`,
      mimeType: "image/jpeg",
    };
  }

  throw new Error(`Unsupported image format: ${originalName}`);
}
