"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PRESET_LABELS } from "@/lib/prompts";
import type { OutputFormat, PresetKey } from "@/lib/types";

const PRESET_OPTIONS = Object.entries(PRESET_LABELS) as Array<
  [PresetKey, string]
>;

const OUTPUT_FORMATS: OutputFormat[] = ["jpg", "webp", "png"];
const OUTPUT_WIDTHS = [
  { value: 1600, label: "1600px (Web)" },
  { value: 2400, label: "2400px (Default)" },
  { value: 3200, label: "3200px (Large)" },
  { value: 3840, label: "3840px (4K)" },
];

export default function UploadForm() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [preset, setPreset] = useState<PresetKey>("sunny-website");
  const [strength, setStrength] = useState(3);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("jpg");
  const [maxWidth, setMaxWidth] = useState(2400);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileCountLabel = useMemo(() => {
    if (files.length === 0) {
      return "Drop villa photos or a ZIP file here.";
    }
    return `${files.length} file${files.length === 1 ? "" : "s"} ready.`;
  }, [files.length]);

  const handleFiles = (next: FileList | File[]) => {
    const list = Array.from(next);
    setFiles(list);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    handleFiles(event.dataTransfer.files);
  };

  const handleSubmit = async () => {
    if (files.length === 0) {
      setError("Please select at least one image or ZIP file.");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));
      formData.append("preset", preset);
      formData.append("strength", String(strength));
      formData.append("outputFormat", outputFormat);
      formData.append("maxWidth", String(maxWidth));

      const response = await fetch("/api/batches", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as { batchId?: string; error?: string };
      if (!response.ok || !payload.batchId) {
        throw new Error(payload.error || "Upload failed.");
      }

      router.push(`/batch/${payload.batchId}/processing`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div
        className="group flex min-h-[220px] flex-col items-center justify-center rounded-3xl border border-amber-200/60 bg-white/70 p-10 text-center shadow-[0_18px_60px_-40px_rgba(0,0,0,0.45)] backdrop-blur-md transition hover:border-amber-300"
        onDrop={handleDrop}
        onDragOver={(event) => event.preventDefault()}
      >
        <div className="flex flex-col items-center gap-3">
          <span className="text-xs uppercase tracking-[0.3em] text-amber-700/70">
            Villa Batch Editor
          </span>
          <h2 className="text-3xl font-semibold text-stone-900 md:text-4xl">
            Drop. Style. Deliver.
          </h2>
          <p className="max-w-xl text-sm text-stone-600">
            {fileCountLabel} We accept JPG, PNG, WebP, and ZIP archives of those
            formats.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <label className="cursor-pointer rounded-full border border-stone-200 bg-white px-5 py-2 text-sm font-medium text-stone-800 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-200 hover:text-stone-900">
            Select Files
            <input
              className="hidden"
              type="file"
              multiple
              accept="image/*,.zip"
              onChange={(event) => {
                if (event.target.files) {
                  handleFiles(event.target.files);
                }
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => setFiles([])}
            className="rounded-full border border-transparent px-5 py-2 text-sm text-stone-500 transition hover:text-stone-700"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <div className="rounded-3xl border border-amber-200/50 bg-white/80 p-6 shadow-[0_20px_50px_-35px_rgba(0,0,0,0.4)]">
          <h3 className="text-xl font-semibold text-stone-900">Batch Settings</h3>
          <p className="mt-1 text-sm text-stone-600">
            Choose a style preset and adjust strength for consistent output.
          </p>

          <div className="mt-6 grid gap-5">
            <label className="flex flex-col gap-2 text-sm text-stone-700">
              Style preset
              <select
                className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 shadow-sm"
                value={preset}
                onChange={(event) => setPreset(event.target.value as PresetKey)}
              >
                {PRESET_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2 text-sm text-stone-700">
              Strength: <span className="font-semibold">{strength}</span>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={strength}
                onChange={(event) => setStrength(Number(event.target.value))}
                className="accent-amber-500"
              />
            </label>
          </div>
        </div>

        <div className="rounded-3xl border border-stone-200/60 bg-stone-900/95 p-6 text-white shadow-[0_25px_70px_-45px_rgba(0,0,0,0.6)]">
          <h3 className="text-xl font-semibold">Output</h3>
          <p className="mt-1 text-sm text-stone-200/80">
            Configure export format and size for web-ready delivery.
          </p>
          <div className="mt-6 grid gap-5">
            <label className="flex flex-col gap-2 text-sm text-stone-200">
              Output format
              <select
                className="rounded-2xl border border-stone-700 bg-stone-950/60 px-4 py-3 text-sm text-white"
                value={outputFormat}
                onChange={(event) =>
                  setOutputFormat(event.target.value as OutputFormat)
                }
              >
                {OUTPUT_FORMATS.map((format) => (
                  <option key={format} value={format}>
                    {format.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2 text-sm text-stone-200">
              Output width
              <select
                className="rounded-2xl border border-stone-700 bg-stone-950/60 px-4 py-3 text-sm text-white"
                value={maxWidth}
                onChange={(event) => setMaxWidth(Number(event.target.value))}
              >
                {OUTPUT_WIDTHS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-xs text-stone-500">
          Uploads are processed on this server. Store and deploy accordingly.
        </p>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={handleSubmit}
          className="rounded-full bg-amber-500 px-7 py-3 text-sm font-semibold uppercase tracking-[0.2em] text-stone-900 shadow-[0_15px_35px_-20px_rgba(245,158,11,0.9)] transition hover:-translate-y-0.5 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Processing..." : "Process Batch"}
        </button>
      </div>

      {error && (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
