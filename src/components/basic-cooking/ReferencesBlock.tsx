import React from "react";
import { getReferencesByIds } from "@/lib/references";
import { getBasicCookingUiCopy } from "@/data/i18n/basic-cooking-ui";
import type { WebReference } from "@/types/basic-cooking-v2";
import { BookMarked, ExternalLink } from "lucide-react";

interface ReferencesBlockProps {
  locale: string;
  refIds: string[];
  webRefs?: WebReference[];
}

export default function ReferencesBlock({
  locale,
  refIds,
  webRefs = [],
}: ReferencesBlockProps) {
  const copy = getBasicCookingUiCopy(locale);
  const refs = getReferencesByIds(refIds);

  if (refs.length === 0 && webRefs.length === 0) return null;

  return (
    <div className="space-y-6">
      {refs.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-amber-400" />
            <span>{copy.referencesTitle}</span>
          </h2>
          <ul className="space-y-1.5 text-xs md:text-sm text-slate-400 leading-relaxed">
            {refs.map((entry) => (
              <li key={entry.id} id={`ref-${entry.id}`} className="font-normal">
                <span>{entry.citation}</span>
                {!entry.is_set && entry.isbn && (
                  <span className="ml-2 text-[11px] font-mono text-slate-500">
                    ISBN {entry.isbn}
                  </span>
                )}
                {entry.issn && (
                  <span className="ml-2 text-[11px] font-mono text-slate-500">
                    ISSN {entry.issn}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {webRefs.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
            <ExternalLink className="w-4 h-4 text-emerald-400" />
            <span>{copy.webReferencesTitle}</span>
          </h2>
          <ul className="space-y-2 text-xs md:text-sm">
            {webRefs.map((ref, idx) => (
              <li key={idx}>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 hover:underline underline-offset-4"
                >
                  <span>{ref.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
