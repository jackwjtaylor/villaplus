"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { BatchRecord } from "@/lib/types";

const POLL_INTERVAL_MS = 2500;

function formatEta(ms: number) {
  if (!Number.isFinite(ms) || ms <= 0) {
    return "Calculating...";
  }
  const seconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  if (minutes > 0) {
    return `${minutes}m ${remaining}s`;
  }
  return `${remaining}s`;
}

export default function ProcessingView({ batchId }: { batchId: string }) {
  const [batch, setBatch] = useState<BatchRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState<string | null>(null);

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

  const stats = useMemo(() => {
    if (!batch) {
      return null;
    }
    const total = batch.files.length;
    const done = batch.files.filter((file) => file.status === "done").length;
    const failed = batch.files.filter((file) => file.status === "failed").length;
    const completed = done + failed;
    const avgMs = batch.files
      .map((file) => file.processingMs)
      .filter((value): value is number => typeof value === "number")
      .reduce(
        (acc, value, _, list) => acc + value / list.length,
        0,
      );
    const remaining = total - completed;
    return {
      total,
      done,
      failed,
      completed,
      progress: total === 0 ? 0 : Math.round((completed / total) * 100),
      etaMs: avgMs * remaining,
    };
  }, [batch]);

  const retryFile = async (fileId: string) => {
    try {
      setIsRetrying(fileId);
      setError(null);
      const response = await fetch(`/api/batches/${batchId}/retry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId }),
      });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Retry failed.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed.");
    } finally {
      setIsRetrying(null);
    }
  };

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!batch || !stats) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
        Loading batch status...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-3xl border border-amber-200/70 bg-white/80 p-6 shadow-[0_20px_60px_-45px_rgba(0,0,0,0.5)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-stone-900">
              Processing batch {batchId.slice(0, 8)}
            </h2>
            <p className="text-sm text-stone-600">
              {stats.done} done - {stats.failed} failed - {stats.total} total
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 text-sm text-stone-600 md:items-end">
            <span className="text-xs uppercase tracking-[0.3em] text-amber-700/70">
              ETA
            </span>
            <span className="text-lg font-semibold text-stone-900">
              {formatEta(stats.etaMs)}
            </span>
          </div>
        </div>

        <div className="mt-6">
          <div className="h-2 w-full rounded-full bg-amber-100">
            <div
              className="h-2 rounded-full bg-amber-400 transition-all"
              style={{ width: `${stats.progress}%` }}
            />
          </div>
          <p className="mt-2 text-xs uppercase tracking-[0.3em] text-stone-500">
            {stats.progress}% complete
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-stone-200/60 bg-white p-6 shadow-[0_20px_50px_-45px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-stone-900">
            Image status
          </h3>
          <Link
            href={`/batch/${batchId}/results`}
            className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-700"
          >
            View results
          </Link>
        </div>
        <div className="mt-4 grid gap-3 text-sm">
          {batch.files.map((file) => (
            <div
              key={file.id}
              className="flex flex-col gap-2 rounded-2xl border border-stone-100 bg-stone-50 px-4 py-3 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <p className="font-medium text-stone-800">
                  {file.originalName}
                </p>
                <p className="text-xs text-stone-500">
                  Status: {file.status}
                  {file.error ? ` - ${file.error}` : ""}
                </p>
              </div>
              {file.status === "failed" ? (
                <button
                  type="button"
                  onClick={() => retryFile(file.id)}
                  disabled={isRetrying === file.id}
                  className="rounded-full border border-amber-200 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-700 transition hover:border-amber-300 hover:text-amber-800 disabled:opacity-60"
                >
                  {isRetrying === file.id ? "Retrying..." : "Retry"}
                </button>
              ) : (
                <span className="text-xs uppercase tracking-[0.2em] text-stone-500">
                  {file.status}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
