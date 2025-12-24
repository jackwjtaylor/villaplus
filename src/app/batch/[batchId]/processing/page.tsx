import Link from "next/link";
import ProcessingView from "@/components/ProcessingView";

export default async function ProcessingPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = await params;
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff7ed,_#fef3c7_35%,_#f6f1ea_70%)]">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-14">
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.4em] text-stone-500">
              Processing
            </span>
            <Link
              href="/"
              className="rounded-full border border-stone-200 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-stone-700"
            >
              Home
            </Link>
          </div>
          <h1 className="text-4xl font-semibold text-stone-900">
            Batch processing dashboard
          </h1>
          <p className="max-w-2xl text-base text-stone-600">
            Track each file as it moves from queued to edited. Retry any failures
            without stopping the rest of the batch.
          </p>
        </header>
        <ProcessingView batchId={batchId} />
      </main>
    </div>
  );
}
