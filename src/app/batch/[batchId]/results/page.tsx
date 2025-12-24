import Link from "next/link";
import ResultsView from "@/components/ResultsView";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = await params;
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff7ed,_#fef3c7_35%,_#f6f1ea_70%)]">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-14">
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.4em] text-stone-500">
              Results
            </span>
            <Link
              href="/"
              className="rounded-full border border-stone-200 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-stone-700"
            >
              Home
            </Link>
          </div>
          <h1 className="text-4xl font-semibold text-stone-900">
            Before &amp; after gallery
          </h1>
          <p className="max-w-2xl text-base text-stone-600">
            Review the finished edits, download the ZIP, and inspect the exact
            prompt applied to the full batch.
          </p>
        </header>
        <ResultsView batchId={batchId} />
      </main>
    </div>
  );
}
