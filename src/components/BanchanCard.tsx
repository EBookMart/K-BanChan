"use client";

import React from "react";
import Link from "next/link";
import ImageFallback from "@/components/ImageFallback";
import { Clock, ChefHat } from "lucide-react";
import { LocalizedBanchan, getVerifiedImageUrl } from "@/lib/banchan-v2";

interface BanchanCardProps {
  banchan: LocalizedBanchan;
  locale: string;
  categoryLabel: string;
}

export default function BanchanCard({ banchan, locale, categoryLabel }: BanchanCardProps) {
  const displayName = banchan.name;

  // 매운맛 🌶️ 스트링 생성
  const spicyString = banchan.spicy_level && banchan.spicy_level > 0 ? "🌶️".repeat(banchan.spicy_level) : "";
  const isVegan = banchan.is_vegan || banchan.is_vegetarian;

  const detailBase =
    banchan.course === "staple"
      ? "staple"
      : banchan.course === "dessert"
        ? "dessert"
        : "banchan";
  const plainCardDesc = (banchan.description || banchan.summary || "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

  return (
    <Link
      href={`/${locale}/${detailBase}/${banchan.slug}`}
      className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-amber-200/50 hover:shadow-xl hover:shadow-amber-900/5 transition-all duration-300 transform hover:-translate-y-1 h-full"
    >
      {/* 이미지 영역 */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100 shrink-0">
        {/* 순위 표시 뱃지 */}
        {/* Removed Rank badge as per decision */}

        {/* 비건 뱃지 */}
        {isVegan && (
          <div className="absolute top-3 right-3 z-10 bg-emerald-600/90 backdrop-blur-sm text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded-md tracking-wider">
            Vegan
          </div>
        )}

        {/* 메인 이미지 혹은 오방색 그라디언트 fallback */}
        <ImageFallback
          src={getVerifiedImageUrl(banchan) || ""}
          alt={displayName}
          fallbackSubText={displayName}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover group-hover:scale-110 transition-transform duration-500"
        />
      </div>

      {/* 정보 영역 */}
      <div className="p-4 flex-1 flex flex-col">
        {/* 카테고리 & 매운맛 */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded truncate max-w-[80%]">
            {categoryLabel}
          </span>
          {spicyString && (
            <span className="text-xs font-medium text-red-600 shrink-0" title={`Spiciness: Level ${banchan.spicy_level}`}>
              {spicyString}
            </span>
          )}
        </div>

        {/* 반찬명 */}
        <h3 className="font-bold text-gray-900 group-hover:text-amber-700 transition-colors line-clamp-1 text-sm md:text-base mb-1">
          {displayName}
        </h3>

        {/* 한글 보조명 (로케일이 한국어가 아닌 경우만) */}
        {locale !== "ko" && banchan.alt_names && banchan.alt_names.length > 0 && (
          <p className="text-xs text-gray-400 font-medium line-clamp-1">{banchan.alt_names[0]}</p>
        )}

        {/* 난이도 및 조리시간 */}
        <div className="flex items-center gap-3 mt-3 text-xs font-medium text-gray-500">
          {banchan.total_time && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {banchan.total_time.replace('PT', '').replace('M', '분').replace('H', '시간')}
            </span>
          )}
          {banchan.difficulty && (
            <span className="flex items-center gap-1">
              <ChefHat className="w-3.5 h-3.5" />
              {banchan.difficulty}
            </span>
          )}
        </div>

        {/* 한 줄 설명 */}
        <p className="text-xs text-gray-500 line-clamp-2 mt-3 leading-relaxed border-t border-gray-100 pt-3">
          {plainCardDesc}
        </p>
      </div>
    </Link>
  );
}
