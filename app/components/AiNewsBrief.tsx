'use client';

import { useEffect, useState } from 'react';

interface BriefData {
  summary: string;
  highlights: string[];
  context: string;
}

export default function AiNewsBrief({
  title,
  snippet,
  source,
}: {
  title: string;
  snippet?: string;
  source: string;
}) {
  const [brief, setBrief] = useState<BriefData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({
      title,
      snippet: (snippet || '').slice(0, 600),
      source,
    });

    fetch(`/api/ai-brief?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => setBrief(data))
      .catch(() => setBrief(null))
      .finally(() => setLoading(false));
  }, [title, snippet, source]);

  if (loading) {
    return (
      <div className="my-6 rounded-xl border border-neutral-800 bg-neutral-900/70 p-6 animate-pulse">
        <div className="h-4 w-40 bg-neutral-700 rounded mb-4" />
        <div className="h-3 w-full bg-neutral-800 rounded mb-2" />
        <div className="h-3 w-5/6 bg-neutral-800 rounded mb-2" />
        <div className="h-3 w-4/6 bg-neutral-800 rounded" />
      </div>
    );
  }

  if (!brief) return null;

  return (
    <section className="my-6 rounded-xl border border-neutral-800 bg-neutral-900/80 p-6 space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-red-600/20 text-red-400">
          Hamro Khabar AI Brief
        </span>
        <span className="text-xs text-neutral-400">Original Summary</span>
      </div>

      <p className="text-base md:text-lg leading-relaxed text-neutral-100">
        {brief.summary}
      </p>

      {brief.highlights.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-neutral-300 mb-2">
            Key Highlights
          </h2>
          <ul className="list-disc list-inside space-y-1.5 text-neutral-200">
            {brief.highlights.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </div>
      )}

      {brief.context && (
        <div className="border-t border-neutral-800 pt-4">
          <h2 className="text-sm font-semibold text-neutral-300 mb-1">
            Why It Matters
          </h2>
          <p className="text-sm leading-relaxed text-neutral-300">
            {brief.context}
          </p>
        </div>
      )}
    </section>
  );
}