import OpenAI, { toFile } from "openai";
import { setTimeout as delay } from "node:timers/promises";
import type { OutputFormat } from "@/lib/types";

type EditImageParams = {
  inputBuffer: Buffer;
  prompt: string;
  outputFormat: OutputFormat;
};

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const DEFAULT_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 800;

declare global {
  var __openaiMockFailedOnce: boolean | undefined;
}

function toOutputFormat(format: OutputFormat) {
  if (format === "jpg") {
    return "jpeg";
  }
  return format;
}

function shouldRetry(error: unknown) {
  const err = error as { status?: number; code?: string };
  if (err?.status === 429 || (err?.status && err.status >= 500)) {
    return true;
  }
  if (err?.code === "ETIMEDOUT" || err?.code === "ECONNRESET") {
    return true;
  }
  return false;
}

async function withRetries<T>(fn: () => Promise<T>) {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= MAX_RETRIES || !shouldRetry(error)) {
        throw error;
      }
      const jitter = Math.random() * 200;
      const waitMs = BASE_DELAY_MS * 2 ** attempt + jitter;
      console.warn(
        `OpenAI image edit failed (attempt ${attempt + 1}). Retrying in ${Math.round(
          waitMs,
        )}ms`,
      );
      await delay(waitMs);
      attempt += 1;
    }
  }
}

export async function editImage({
  inputBuffer,
  prompt,
  outputFormat,
}: EditImageParams): Promise<Buffer> {
  if (process.env.OPENAI_MOCK === "1") {
    if (
      process.env.OPENAI_MOCK_FAIL_ONCE === "1" &&
      !globalThis.__openaiMockFailedOnce
    ) {
      globalThis.__openaiMockFailedOnce = true;
      throw new Error("Mocked OpenAI failure.");
    }
    return inputBuffer;
  }

  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set.");
  }

  const imageFile = await toFile(inputBuffer, "input.png", {
    type: "image/png",
  });

  // OpenAI image edit parameters evolve; keep an eye on output_format/quality support.
  const { data, request_id: requestId } = await withRetries(() =>
    client.images
      .edit({
        model: DEFAULT_MODEL,
        image: imageFile,
        prompt,
        quality: "high",
        input_fidelity: "high",
        output_format: toOutputFormat(outputFormat),
        size: "auto",
      })
      .withResponse(),
  );

  const response = (
    data as {
      data?: Array<{ b64_json?: string; url?: string }>;
    }
  ).data?.[0];
  if (requestId) {
    console.info(`OpenAI request_id: ${requestId}`);
  }

  if (response?.b64_json) {
    return Buffer.from(response.b64_json, "base64");
  }

  if (response?.url) {
    const fetchResponse = await fetch(response.url);
    if (!fetchResponse.ok) {
      throw new Error(`Failed to download image from OpenAI URL.`);
    }
    const arrayBuffer = await fetchResponse.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  throw new Error("OpenAI image edit returned no data.");
}
