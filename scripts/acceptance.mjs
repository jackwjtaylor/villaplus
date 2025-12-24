import sharp from "sharp";
import AdmZip from "adm-zip";
import { setTimeout as delay } from "node:timers/promises";

const BASE_URL = process.env.ACCEPTANCE_BASE_URL || "http://localhost:3000";

async function generateTestImages(count) {
  const images = [];
  for (let i = 0; i < count; i += 1) {
    const buffer = await sharp({
      create: {
        width: 1400,
        height: 900,
        channels: 3,
        background: {
          r: 200 - i * 3,
          g: 210 - i * 2,
          b: 220 - i * 2,
        },
      },
    })
      .jpeg({ quality: 80 })
      .toBuffer();
    images.push({
      name: `villa-${String(i + 1).padStart(2, "0")}.jpg`,
      buffer,
    });
  }
  return images;
}

async function createBatch() {
  const formData = new FormData();
  const images = await generateTestImages(10);
  images.forEach((image) => {
    formData.append(
      "files",
      new Blob([image.buffer], { type: "image/jpeg" }),
      image.name,
    );
  });
  formData.append("preset", "sunny-website");
  formData.append("strength", "3");
  formData.append("outputFormat", "jpg");
  formData.append("maxWidth", "2400");

  const response = await fetch(`${BASE_URL}/api/batches`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) {
    throw new Error(`Batch creation failed: ${response.status}`);
  }
  const payload = await response.json();
  return payload.batchId;
}

async function fetchBatch(batchId) {
  const response = await fetch(`${BASE_URL}/api/batches/${batchId}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch batch ${batchId}`);
  }
  return response.json();
}

async function waitForCompletion(batchId) {
  const start = Date.now();
  while (Date.now() - start < 5 * 60 * 1000) {
    const batch = await fetchBatch(batchId);
    const pending = batch.files.filter(
      (file) => file.status === "queued" || file.status === "processing",
    );
    if (pending.length === 0) {
      return batch;
    }
    await delay(2000);
  }
  throw new Error("Timeout waiting for batch completion.");
}

async function retryFailed(batchId, failed) {
  for (const file of failed) {
    const response = await fetch(
      `${BASE_URL}/api/batches/${batchId}/retry`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: file.id }),
      },
    );
    if (!response.ok) {
      const payload = await response.json();
      throw new Error(payload.error || "Retry failed");
    }
  }
}

async function verifyZip(batchId, expectedCount) {
  const response = await fetch(`${BASE_URL}/api/batches/${batchId}/download`);
  if (!response.ok) {
    throw new Error(`ZIP download failed: ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  const zip = new AdmZip(buffer);
  const entries = zip.getEntries().filter((entry) => !entry.isDirectory);
  if (entries.length !== expectedCount) {
    throw new Error(`ZIP entry count ${entries.length} != ${expectedCount}`);
  }
}

async function verifyPreview(batchId, fileId) {
  const original = await fetch(
    `${BASE_URL}/api/batches/${batchId}/files/${fileId}?variant=original`,
  );
  const edited = await fetch(
    `${BASE_URL}/api/batches/${batchId}/files/${fileId}?variant=edited`,
  );
  if (!original.ok || !edited.ok) {
    throw new Error("Preview fetch failed.");
  }
}

async function run() {
  console.log("Creating batch...");
  const batchId = await createBatch();
  console.log(`Batch created: ${batchId}`);

  let batch = await waitForCompletion(batchId);
  const failed = batch.files.filter((file) => file.status === "failed");

  if (failed.length > 0) {
    console.log(`Retrying ${failed.length} failed images...`);
    await retryFailed(batchId, failed);
    batch = await waitForCompletion(batchId);
  }

  const finalDone = batch.files.filter((file) => file.status === "done");
  if (finalDone.length === 0) {
    throw new Error("No images completed.");
  }

  await verifyZip(batchId, finalDone.length);
  await verifyPreview(batchId, finalDone[0].id);

  console.log("Acceptance checks passed.");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
