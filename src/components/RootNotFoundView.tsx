"use client";

import React, { useEffect, useState } from "react";
import { Home, Utensils, ChefHat } from "lucide-react";
import { NOT_FOUND_COPY } from "@/components/NotFoundView";

const SUPPORTED_LOCALES = ["ko", "en", "ja", "zh", "es", "fr", "ar", "ru"];

export default function RootNotFoundView() {
  const [locale, setLocale] = useState<string>("ko");

  useEffect(() => {
    const seg = window.location.pathname.split("/").filter(Boolean)[0];
    if (seg && SUPPORTED_LOCALES.includes(seg)) {
      setLocale(seg);
    }
  }, []);

  const copy = NOT_FOUND_COPY[locale] || NOT_FOUND_COPY.ko;
  const isRtl = locale === "ar";

  return (
    <main
      dir={isRtl ? "rtl" : "ltr"}
      className="flex-grow pt-24 pb-20 bg-slate-950 text-slate-100 min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
    >
      <div className="max-w-xl w-full text-center bg-slate-900/60 border border-slate-800 rounded-3xl p-8 md:p-12 shadow-xl relative z-10">
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold tracking-wide mb-6">
          {copy.badge}
        </div>

        <h1 className="text-2xl md:text-3xl font-extrabold text-white mb-4">
          {copy.title}
        </h1>

        <p className="text-sm md:text-base text-slate-400 leading-relaxed mb-8">
          {copy.description}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={`/${locale}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>{copy.home}</span>
          </a>

          <a
            href={`/${locale}/banchan`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-semibold transition-colors"
          >
            <Utensils className="w-4 h-4 text-amber-400" />
            <span>{copy.banchan}</span>
          </a>

          <a
            href={`/${locale}/cooking-methods`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-semibold transition-colors"
          >
            <ChefHat className="w-4 h-4 text-emerald-400" />
            <span>{copy.cookingMethods}</span>
          </a>
        </div>
      </div>
    </main>
  );
}
