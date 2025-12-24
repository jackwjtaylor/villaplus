# VillaPlus Studio MVP

Batch-edit villa photography with OpenAI's latest image editing model. Upload a set of villa images or a ZIP, apply a consistent luxury-style preset, and download a ready-to-publish ZIP plus a before/after gallery.

## Setup

1) Install dependencies:

```bash
npm install
```

2) Create `.env.local`:

```bash
OPENAI_API_KEY=your_api_key_here
# Optional override. Defaults to the latest high-quality edit model.
OPENAI_IMAGE_MODEL=gpt-image-1
```

3) Run the dev server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## How It Works

- Upload images (JPG/PNG/WebP) and/or a ZIP on `/`.
- A batch record is created in `data/batches/{batchId}/batch.json`.
- Each file is queued in-memory and processed server-side.
- The OpenAI image edits endpoint applies a prompt composed of:
  - Base house style prompt
  - Preset-specific prompt
  - Batch style token + reusable style description
- Outputs are written to `data/batches/{batchId}/edited/` and served through API routes.
- Results page shows a before/after slider per image and exposes the exact prompt used.

## Acceptance Checks

Run the local acceptance script (requires the dev server running in another terminal):

```bash
OPENAI_MOCK=1 OPENAI_MOCK_FAIL_ONCE=1 npm run acceptance
```

This validates:
- Uploading and processing 10 images
- One image can fail without blocking the rest
- Failed images are retryable
- ZIP download includes only edited images
- Before/after preview endpoints respond correctly

## Next Upgrades

- Swap local storage for S3 (and signed URLs)
- Replace in-memory queue with Redis/BullMQ
- Add auth + team workspaces
- Add billing + usage limits
- Build a preset editor and save custom styles

## Notes

- Uploads are processed on this server. Store and deploy accordingly.
- For larger uploads, consider streaming multipart parsing and increasing request body limits.
