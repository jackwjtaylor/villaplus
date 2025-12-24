"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BeforeAfterCard from "@/components/BeforeAfterCard";
import type { BatchRecord } from "@/lib/types";

const POLL_INTERVAL_MS = 4000;

export default function ResultsView({ batchId }: { batchId: string }) {
  const [batch, setBatch] = useState<BatchRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchBatch = async () => {
      try {
        const response = await fetch(`/api/batches/${batchId}`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Batch not found.");
        }
        const data = (await response.json()) as BatchRecord;
        if (active) {
          setBatch(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load batch.");
        }
      }
    };

    fetchBatch();
    const interval = setInterval(fetchBatch, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [batchId]);

  const doneFiles = useMemo(() => {
    if (!batch) {
      return [];
    }
    return batch.files.filter((file) => file.status === "done");
  }, [batch]);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
        Loading results...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-3xl border border-amber-200/70 bg-white/80 p-6 shadow-[0_20px_60px_-45px_rgba(0,0,0,0.5)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-stone-900">
              Results for batch {batchId.slice(0, 8)}
            </h2>
            <p className="text-sm text-stone-600">
              {doneFiles.length} images edited - {batch.files.length} total
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={`/api/batches/${batchId}/download`}
              className="rounded-full bg-amber-500 px-5 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-stone-900 shadow-[0_12px_30px_-18px_rgba(245,158,11,0.9)] transition hover:-translate-y-0.5 hover:bg-amber-400"
            >
              Download ZIP
            </a>
            <Link
              href={`/batch/${batchId}/processing`}
              className="rounded-full border border-stone-200 px-5 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-stone-700"
            >
              Back to processing
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {doneFiles.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
            Edited images will appear here once processing completes.
          </div>
        ) : (
          doneFiles.map((file) => (
            <BeforeAfterCard
              key={file.id}
              title={file.originalName}
              beforeUrl={`/api/batches/${batchId}/files/${file.id}?variant=original`}
              afterUrl={`/api/batches/${batchId}/files/${file.id}?variant=edited`}
            />
          ))
        )}
      </div>

      <div className="rounded-3xl border border-stone-200/70 bg-white p-6 shadow-[0_20px_50px_-45px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-stone-900">
            Prompt used for this batch
          </h3>
          <span className="text-xs uppercase tracking-[0.3em] text-stone-500">
            Read-only
          </span>
        </div>
        <textarea
          readOnly
          value={batch.prompt}
          className="mt-4 min-h-[180px] w-full resize-none rounded-2xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-700"
        />
      </div>
    </div>
  );
}
