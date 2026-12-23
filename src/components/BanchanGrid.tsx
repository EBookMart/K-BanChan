"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { FoodGroup, FoodType, Locale } from "@/types/banchan-v2";
import BanchanCard from "./BanchanCard";
import SimpleMarkdown from "./SimpleMarkdown";
import { getFoodTypeLabel, LocalizedBanchan } from "@/lib/banchan-v2";

interface BanchanGridProps {
  initialBanchan: LocalizedBanchan[];
  crossDishes?: LocalizedBanchan[];
  locale: string;
  foodGroups: FoodGroup[];
  foodTypes: FoodType[];
  noResultsText: string;
}

export default function BanchanGrid({
  initialBanchan,
  crossDishes = [],
  locale,
  foodGroups,
  foodTypes,
  noResultsText
}: BanchanGridProps) {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q") || "";

  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");

  // 그룹 클릭 핸들러
  const handleGroupClick = (groupId: string) => {
    setSelectedGroup(groupId);
    setSelectedType("all"); // 그룹 변경 시 세부유형은 초기화
  };

  // 선택된 그룹의 세부유형 목록
  const activeTypes = selectedGroup !== "all" 
    ? foodTypes.filter((t: FoodType) => t.id.startsWith(selectedGroup))
    : [];

  const selectedTypeObj = selectedType !== "all"
    ? foodTypes.find((t: FoodType) => t.id === selectedType)
    : undefined;
  const selectedTypeDescription = selectedTypeObj?.translations?.[locale]?.description || "";

  const matchesGroup = (item: LocalizedBanchan, gId: string) =>
    item.food_type.startsWith(gId) || Boolean(item.also_in?.some(c => c.startsWith(gId)));
  const matchesType = (item: LocalizedBanchan, tId: string) =>
    item.food_type === tId || Boolean(item.also_in?.includes(tId));

  // 검색 및 계층 필터링 로직 (전체 탭에서는 반찬만, 특정 그룹/유형 선택 시 교차 분류 요리 포함)
  const pool = selectedGroup === "all" ? initialBanchan : [...initialBanchan, ...crossDishes];
  const filteredBanchan = pool.filter((item: LocalizedBanchan) => {
    // 1. 그룹 필터링
    if (selectedGroup !== "all" && !matchesGroup(item, selectedGroup)) {
      return false;
    }

    // 2. 세부유형 필터링
    if (selectedType !== "all" && !matchesType(item, selectedType)) {
      return false;
    }

    // 3. 검색어 필터링
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase().trim();
      const matchName = item.name.toLowerCase().includes(query);
      const matchAltNames = item.alt_names?.some((n: string) => n.toLowerCase().includes(query));
      const matchIngredients = item.ingredients?.some((i: string) => i.toLowerCase().includes(query));
      const matchKeywords = item.keywords?.some((k: string) => k.toLowerCase().includes(query));
      const matchSlug = item.slug.toLowerCase().includes(query);

      return matchName || matchAltNames || matchIngredients || matchKeywords || matchSlug;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* 1단계: 찬품군 탭 */}
      <div className="w-full overflow-x-auto pb-2 scrollbar-none flex justify-start md:justify-center">
        <div className="flex space-x-2 px-4 py-1 flex-nowrap">
          <button
            onClick={() => handleGroupClick("all")}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
              selectedGroup === "all"
                ? "bg-amber-600 text-white shadow-md shadow-amber-600/20 transform scale-105"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700"
            }`}
          >
            {locale === "ko" ? "전체" : "All"}
          </button>
          
          {foodGroups.map((group: FoodGroup) => {
            const isActive = selectedGroup === group.id;
            // 해당 찬품군에 속한 반찬 수 계산 (교차 분류 포함)
            const count = [...initialBanchan, ...crossDishes].filter((b: LocalizedBanchan) => matchesGroup(b, group.id)).length;
            const isDisabled = count === 0;
            if (isDisabled) return null; // 빈 탭 숨김 처리 (모바일 UX 개선)

            const groupLabel = group.group_name || group.id;

            return (
              <button
                key={group.id}
                onClick={() => handleGroupClick(group.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? "bg-amber-600 text-white shadow-md shadow-amber-600/20 transform scale-105"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700"
                }`}
              >
                {groupLabel} <span className="ml-1 opacity-60 text-[10px]">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2단계: 세부유형 칩 */}
      {selectedGroup !== "all" && activeTypes.length > 0 && (
        <div className="w-full flex justify-center flex-wrap gap-2 px-4 pb-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <button
            onClick={() => setSelectedType("all")}
            className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-colors ${
              selectedType === "all"
                ? "bg-emerald-600 text-white"
                : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
            }`}
          >
            {locale === "ko" ? "전체 보기" : "View All"}
          </button>
          
          {activeTypes.map((type: FoodType) => {
            const isActive = selectedType === type.id;
            const typeLabel = type.type_name || type.id;

            return (
              <button
                key={type.id}
                onClick={() => setSelectedType(type.id)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                }`}
              >
                {typeLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* 3단계: 독립 페이지 바로가기 (SEO / 상세 정보) */}
      {selectedGroup !== "all" && (
        <div className="flex justify-center pb-4">
          <a
            href={selectedType === "all" ? `/banchan/group/${selectedGroup}` : `/banchan/type/${selectedType}`}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-medium border border-slate-700 transition-colors"
          >
            <span>{locale === "ko" ? "이 분류 자세히 보기" : "View Details"}</span>
            <span className="text-[10px]">→</span>
          </a>
        </div>
      )}

      {/* 선택된 세부유형 설명 본문 */}
      {selectedType !== "all" && selectedTypeDescription && (
        <div className="max-w-4xl mx-auto bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 md:p-6 text-sm leading-relaxed">
          <SimpleMarkdown text={selectedTypeDescription} />
        </div>
      )}

      {/* 그리드 리스트 영역 */}
      {filteredBanchan.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {filteredBanchan.map((item: LocalizedBanchan) => (
            <BanchanCard
              key={item.id}
              banchan={item}
              locale={locale}
              categoryLabel={getFoodTypeLabel(item.food_type, locale as Locale)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-dashed border-slate-800">
          <svg
            className="mx-auto h-12 w-12 text-slate-700 mb-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="text-slate-400 font-medium text-sm">{noResultsText}</p>
        </div>
      )}
    </div>
  );
}
