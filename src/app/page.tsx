import UploadForm from "@/components/UploadForm";

export default function Home() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff7ed,_#fef3c7_35%,_#f6f1ea_70%)]">
      <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-12 px-6 py-14 md:px-10">
        <header className="flex flex-col gap-4">
          <span className="text-xs font-semibold uppercase tracking-[0.5em] text-stone-500">
            VillaPlus Studio
          </span>
          <h1 className="text-4xl font-semibold text-stone-900 md:text-6xl">
            Batch-edit villa photography with a consistent, luxury glow.
          </h1>
          <p className="max-w-2xl text-base text-stone-600 md:text-lg">
            Upload a batch of villa images, choose a style preset, and let the
            latest OpenAI image editor deliver a bright, sunny, premium finish
            across every frame.
          </p>
        </header>

        <UploadForm />
      </main>
    </div>
  );
}
