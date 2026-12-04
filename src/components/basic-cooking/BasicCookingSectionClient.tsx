"use client";

import React, { useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import type { Locale } from "@/types/banchan-v2";
import type { BasicCookingSectionId } from "@/types/basic-cooking-v2";
import type { LocalizedBasicCookingItem } from "@/lib/basic-cooking-v2";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { getBasicCookingUiCopy } from "@/data/i18n/basic-cooking-ui";
import { ArrowRight, Search } from "lucide-react";

export interface GroupOption {
  key: string;
  label: string;
  count: number;
}

interface BasicCookingSectionClientProps {
  locale: string;
  section: BasicCookingSectionId;
  items: (LocalizedBasicCookingItem & { groupLabel: string })[];
  groups: GroupOption[];
}

export default function BasicCookingSectionClient({
  locale,
  section,
  items,
  groups,
}: BasicCookingSectionClientProps) {
  const portalCopy = getPortalCopy(locale);
  const uiCopy = getBasicCookingUiCopy(locale);
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const isRtl = (locale as Locale) === "ar";

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedGroup !== "all" && item.group !== selectedGroup) {
        return false;
      }
      if (q) {
        const hay = [
          item.name,
          item.koName,
          ...item.aka,
          item.groupLabel,
          item.target,
          item.uses,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedGroup, searchQuery]);

  return (
    <div className="space-y-8" dir={isRtl ? "rtl" : "ltr"}>
      {/* 검색 + 그룹 필터 (기존 식재료 섹션과 동일한 패턴) */}
      {(items.length > 5 || groups.length > 1) && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search
              className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${
                isRtl ? "right-3.5" : "left-3.5"
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={uiCopy.searchPlaceholder}
              className={`w-full py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/60 ${
                isRtl ? "pr-10 pl-4" : "pl-10 pr-4"
              }`}
            />
          </div>

          {groups.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedGroup("all")}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  selectedGroup === "all"
                    ? "bg-amber-500 text-slate-950 border-amber-400"
                    : "bg-slate-900/60 text-slate-300 border-slate-800 hover:border-slate-700"
                }`}
              >
                {uiCopy.allGroups} ({items.length})
              </button>

              {groups.map((grp) => (
                <button
                  key={grp.key}
                  type="button"
                  onClick={() => setSelectedGroup(grp.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    selectedGroup === grp.key
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : "bg-slate-900/60 text-slate-300 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {grp.label} ({grp.count})
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 항목 카드 그리드 */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-10 text-center text-sm text-slate-400">
          {uiCopy.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredItems.map((item) => (
            <Link
              key={item.id}
              href={`/cooking-methods/${section}/${item.slug}`}
              className="group rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 hover:border-amber-500/50 hover:bg-slate-900/70 transition-all hover:-translate-y-0.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
                  {item.groupLabel && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/70">
                      {item.groupLabel}
                    </span>
                  )}
                  {!item.hasBody && locale !== "ko" && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                      {uiCopy.translationPreparingTitle}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors">
                  {item.name}
                </h3>

                {item.aka.length > 0 && (
                  <p className="text-xs text-slate-400 mt-1">
                    {item.aka.join(" · ")}
                  </p>
                )}

                {item.description && (
                  <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400 group-hover:text-amber-300">
                <span>{portalCopy.exploreSection}</span>
                <ArrowRight
                  className={`w-3.5 h-3.5 ${isRtl ? "rotate-180" : ""}`}
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
