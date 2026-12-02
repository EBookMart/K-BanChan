import React from "react";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/types/banchan-v2";
import type { IngredientSection } from "@/types/ingredients-v2";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { getSectionLabel } from "@/lib/ingredients-v2";
import { ChefHat, Flame, Layers, Palette, Sprout } from "lucide-react";

interface SectionSwitcherProps {
  locale: string;
  activeArea: "hub" | IngredientSection | "cooking-methods";
}

export default function SectionSwitcher({ locale, activeArea }: SectionSwitcherProps) {
  const typedLocale = locale as Locale;
  const copy = getPortalCopy(locale);

  const isIngredientsActive = activeArea !== "cooking-methods";
  const isCookingActive = activeArea === "cooking-methods";

  return (
    <div className="w-full border-b border-slate-900 bg-slate-950/90 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3">
        {/* 1차 대분류: [섹션 A] 식재료 vs [섹션 B] 기본 조리법 */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/ingredients"
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
              isIngredientsActive
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-950/30"
                : "bg-slate-900/50 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{copy.sectionA}</span>
          </Link>

          <Link
            href="/cooking-methods"
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
              isCookingActive
                ? "bg-amber-500/15 text-amber-300 border-amber-500/50 shadow-sm shadow-amber-950/30"
                : "bg-slate-900/50 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"
            }`}
          >
            <ChefHat className="w-4 h-4" />
            <span>{copy.sectionB}</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {copy.comingSoon}
            </span>
          </Link>
        </div>

        {/* 2차 서브섹션: 주재료 · 양념 · 고명 */}
        {isIngredientsActive && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/ingredients/main"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                activeArea === "main"
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-900/60 text-slate-300 border-slate-800 hover:border-emerald-500/40 hover:text-white"
              }`}
            >
              <Sprout className="w-3.5 h-3.5" />
              <span>{getSectionLabel("main", typedLocale)}</span>
            </Link>
            <Link
              href="/ingredients/seasoning"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                activeArea === "seasoning"
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-slate-900/60 text-slate-300 border-slate-800 hover:border-amber-500/40 hover:text-white"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{getSectionLabel("seasoning", typedLocale)}</span>
            </Link>
            <Link
              href="/ingredients/garnish"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                activeArea === "garnish"
                  ? "bg-rose-500 text-white border-rose-400"
                  : "bg-slate-900/60 text-slate-300 border-slate-800 hover:border-rose-500/40 hover:text-white"
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{getSectionLabel("garnish", typedLocale)}</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
