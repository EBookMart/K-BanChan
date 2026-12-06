"use client";

import React from "react";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Landmark,
  ScrollText,
  Sparkles,
  Utensils,
} from "lucide-react";
import { getVisibleNavCategories, type NavItemId } from "@/lib/navigation";

interface HomeCategoryGridProps {
  locale: string;
}

const ICON_BY_ID: Record<NavItemId, React.ComponentType<{ className?: string }>> = {
  articles: Sparkles,
  banchan_guide: BookOpen,
  ingredients: ScrollText,
  banchan: Utensils,
  hot: Flame,
  experience: Compass,
  story: Landmark,
};

const CARD_STYLE_BY_ACCENT = {
  emerald:
    "hover:border-emerald-500/40 hover:bg-slate-900/70 text-emerald-400",
  amber:
    "hover:border-amber-500/40 hover:bg-slate-900/70 text-amber-400",
  rose:
    "hover:border-rose-500/40 hover:bg-slate-900/70 text-rose-400",
  indigo:
    "hover:border-indigo-500/40 hover:bg-slate-900/70 text-indigo-400",
} as const;

export default function HomeCategoryGrid({ locale }: HomeCategoryGridProps) {
  const tNav = useTranslations("nav");
  const categories = getVisibleNavCategories(locale);

  return (
    <section
      aria-label="Categories"
      className="w-full max-w-7xl px-4 sm:px-6 lg:px-8 mt-6 mb-2"
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {categories.map((item, idx) => {
          const Icon = ICON_BY_ID[item.id];
          const accentClass = CARD_STYLE_BY_ACCENT[item.accent];
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`group flex flex-col justify-between p-4 rounded-2xl border border-slate-800/80 bg-slate-900/40 transition-all duration-200 ${accentClass}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono text-slate-500">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <Icon className="w-4 h-4 opacity-90" />
              </div>
              <div className="flex items-end justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-slate-100 group-hover:text-white leading-snug break-keep">
                  {item.prefix ? `${item.prefix} ` : ""}
                  {tNav(item.navKey)}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
