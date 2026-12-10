"use client";

import React, { useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/types/banchan-v2";
import type { IngredientSection } from "@/types/ingredients-v2";
import type { LocalizedIngredient, ObangsaekMeta } from "@/lib/ingredients-v2";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { getBasicCookingUiCopy } from "@/data/i18n/basic-cooking-ui";
import { ArrowRight, ChefHat, Search, Sparkles } from "lucide-react";

export interface CategoryOption {
  key: string;
  label: string;
  count: number;
}

export interface SubcategoryOption {
  key: string;
  label: string;
  count: number;
}

export interface ObangsaekGroupView {
  meta: ObangsaekMeta;
  colorLabel: string;
  items: (LocalizedIngredient & { categoryLabel: string; subcategoryLabel: string })[];
}

interface IngredientSectionClientProps {
  locale: string;
  section: IngredientSection;
  items: (LocalizedIngredient & {
    categoryLabel: string;
    subcategoryLabel: string;
    obangsaekLabel?: string;
    obangsaekBadgeClass?: string;
  })[];
  categories: CategoryOption[];
  subcategories: SubcategoryOption[];
  obangsaekGroups?: ObangsaekGroupView[];
}

export default function IngredientSectionClient({
  locale,
  section,
  items,
  categories,
  subcategories,
  obangsaekGroups,
}: IngredientSectionClientProps) {
  const copy = getPortalCopy(locale);
  const basicCookingCopy = getBasicCookingUiCopy(locale);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const isRtl = (locale as Locale) === "ar";

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (
        selectedSubcategory !== "all" &&
        item.subcategory !== selectedSubcategory
      ) {
        return false;
      }
      if (q) {
        const hay = [item.name, ...item.alt_names, item.categoryLabel]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedSubcategory, searchQuery]);

  // 고명(garnish) 페이지: 오방색 5색 섹션별 뷰
  if (section === "garnish" && obangsaekGroups) {
    const q = searchQuery.trim().toLowerCase();
    return (
      <div className="space-y-10" dir={isRtl ? "rtl" : "ltr"}>
        {/* 한식의 철학 - 오방색 연계 배너 */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <Sparkles className="w-4 h-4" />
              <span>{copy.obangsaekTitle}</span>
            </div>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed">
              {copy.obangsaekSubtitle}
            </p>
          </div>
          <Link
            href="/articles/obangsaek"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 text-xs md:text-sm font-bold shrink-0 transition-colors"
          >
            <span>{copy.obangsaekPhilosophyCta}</span>
            <ArrowRight className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
          </Link>
        </div>

        {/* 검색창 */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60"
          />
        </div>

        {/* 오방색 5색 그룹 */}
        <div className="space-y-10">
          {obangsaekGroups.map((group) => {
            const visible = group.items.filter((item) => {
              if (!q) return true;
              const hay = [item.name, ...item.alt_names].join(" ").toLowerCase();
              return hay.includes(q);
            });

            if (q && visible.length === 0) return null;

            return (
              <section key={group.meta.color} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-3">
                    <span className={`w-3.5 h-3.5 rounded-full ${group.meta.dotClass}`} />
                    <h2 className="text-xl md:text-2xl font-bold text-white">
                      {group.colorLabel}
                    </h2>
                    <span className="text-xs font-mono text-slate-400 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                      {group.meta.hanja}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(group.meta.color === "yellow" || group.meta.color === "white") && (
                      <Link
                        href="/cooking-methods/garnish-prep/dalgyal-jidan"
                        title={basicCookingCopy.garnishPrepLinkLabel}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 transition-colors"
                      >
                        <ChefHat className="w-3.5 h-3.5" />
                        <span>
                          {locale === "ko" ? "달걀지단(황백지단)" : "Dalgyal jidan"}
                        </span>
                      </Link>
                    )}
                    {group.meta.color === "white" && (
                      <Link
                        href="/cooking-methods/garnish-prep/silkkae"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 transition-colors"
                      >
                        <ChefHat className="w-3.5 h-3.5" />
                        <span>{locale === "ko" ? "실깨" : "Silkkae"}</span>
                      </Link>
                    )}
                    <span className="text-xs text-slate-400 font-semibold">
                      {visible.length} {copy.itemsUnit}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {visible.map((item) => (
                    <Link
                      key={item.id}
                      href={`/ingredients/${item.section}/${item.slug}`}
                      className={`group rounded-2xl border bg-slate-900/40 p-5 transition-all hover:-translate-y-0.5 hover:bg-slate-900/70 ${group.meta.borderClass}`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${group.meta.badgeClass}`}
                        >
                          {group.colorLabel}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {item.categoryLabel}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                        {item.name}
                      </h3>
                      {item.alt_names.length > 0 && (
                        <p className="text-xs text-slate-400 mt-1">
                          {item.alt_names.join(" · ")}
                        </p>
                      )}
                      <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400 group-hover:text-emerald-300">
                        <span>{copy.exploreSection}</span>
                        <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? "rotate-180" : ""}`} />
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // 주재료(main) · 양념(seasoning) 세부 분류 필터
  const showSubcategories =
    subcategories.length > 0 &&
    (selectedCategory === "all" || selectedCategory === "어패류" || selectedCategory === "발효식재료");

  return (
    <div className="space-y-8" dir={isRtl ? "rtl" : "ltr"}>
      {/* 검색 + 대분류 필터 */}
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60"
          />
        </div>

        {/* 대분류 필터 버튼 */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSelectedSubcategory("all");
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              selectedCategory === "all"
                ? "bg-emerald-500 text-slate-950 border-emerald-400"
                : "bg-slate-900/60 text-slate-300 border-slate-800 hover:border-slate-700"
            }`}
          >
            {copy.allCategories} ({items.length})
          </button>

          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.key);
                setSelectedSubcategory("all");
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                selectedCategory === cat.key
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-900/60 text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          ))}
        </div>

        {/* 어패류 세부 분류 필터 */}
        {showSubcategories && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSelectedSubcategory("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedSubcategory === "all"
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                  : "bg-slate-900/40 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              {copy.allSubcategories}
            </button>
            {subcategories.map((sub) => (
              <button
                key={sub.key}
                type="button"
                onClick={() => {
                  setSelectedCategory(section === "seasoning" ? "발효식재료" : "어패류");
                  setSelectedSubcategory(sub.key);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  selectedSubcategory === sub.key
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/50"
                    : "bg-slate-900/40 text-slate-400 border-slate-800 hover:text-slate-200"
                }`}
              >
                {sub.label} ({sub.count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 식재료 카드 그리드 */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-10 text-center text-sm text-slate-400">
          {copy.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredItems.map((item) => (
            <Link
              key={item.id}
              href={`/ingredients/${item.section}/${item.slug}`}
              className="group rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 hover:border-emerald-500/50 hover:bg-slate-900/70 transition-all hover:-translate-y-0.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/70">
                    {item.subcategoryLabel
                      ? `${item.categoryLabel} · ${item.subcategoryLabel}`
                      : item.categoryLabel}
                  </span>
                  {item.obangsaekLabel && item.obangsaekBadgeClass && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${item.obangsaekBadgeClass}`}
                    >
                      {item.obangsaekLabel}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                  {item.name}
                </h3>
                {item.alt_names.length > 0 && (
                  <p className="text-xs text-slate-400 mt-1">
                    {item.alt_names.join(" · ")}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400 group-hover:text-emerald-300">
                <span>{copy.exploreSection}</span>
                <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? "rotate-180" : ""}`} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
