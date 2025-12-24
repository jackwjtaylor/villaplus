"use client";

import Image from "next/image";
import { useState } from "react";

type BeforeAfterCardProps = {
  beforeUrl: string;
  afterUrl: string;
  title: string;
};

export default function BeforeAfterCard({
  beforeUrl,
  afterUrl,
  title,
}: BeforeAfterCardProps) {
  const [position, setPosition] = useState(55);

  return (
    <div className="rounded-3xl border border-stone-200/70 bg-white p-4 shadow-[0_20px_50px_-45px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between pb-3 text-sm text-stone-600">
        <span className="font-medium text-stone-800">{title}</span>
        <span className="text-xs uppercase tracking-[0.3em] text-amber-700/70">
          Slide
        </span>
      </div>
      <div className="relative overflow-hidden rounded-2xl">
        <div className="relative aspect-[4/3] w-full">
          <Image
            src={beforeUrl}
            alt={`Before ${title}`}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
            unoptimized
          />
          <Image
            src={afterUrl}
            alt={`After ${title}`}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            unoptimized
          />
        </div>
        <div
          className="pointer-events-none absolute inset-y-0"
          style={{ left: `${position}%` }}
        >
          <div className="h-full w-[2px] bg-white/70 shadow-[0_0_15px_rgba(255,255,255,0.7)]" />
        </div>
        <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-stone-900/80 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-white">
          Before
        </div>
        <div className="pointer-events-none absolute right-4 top-4 rounded-full bg-amber-400/90 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-stone-900">
          After
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
        className="mt-4 w-full accent-amber-500"
      />
    </div>
  );
}
