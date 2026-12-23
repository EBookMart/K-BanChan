import React from "react";
import BanchanDetailImage from "@/components/BanchanDetailImage";
import { Clock, Flame, Leaf } from "lucide-react";

interface Props {
  imageUrl?: string | null;
  imageAlt: string;
  displayName: string;
  subName?: string;
  categoryLabel: React.ReactNode;
  vegan: boolean;
  veganLabel?: string;
  vegetarian?: boolean;
  vegetarianLabel?: string;
  glutenFree?: boolean;
  glutenFreeLabel?: string;
  halalPossible?: boolean;
  halalLabel?: string;
  halalTooltip?: string;
  spicyLevel?: number;
  spicyLabel: string;
  spicyString: string;
  locale: string;
  viewsWeekly?: number;
  veganNote?: string;
  veganNoteLabel?: string;
  objectPositionMobile?: string;
  objectPositionDesktop?: string;
  imageCredit?: string;
  imageLicense?: string;
  imageSourceUrl?: string;
  totalTimeLabel?: string;
  totalTimeText?: string;
  yieldText?: string;
}

export default function BanchanDetailHero({
  imageUrl,
  imageAlt,
  displayName,
  subName,
  categoryLabel,
  vegan,
  veganLabel,
  vegetarian,
  vegetarianLabel,
  glutenFree,
  glutenFreeLabel,
  halalPossible,
  halalLabel,
  halalTooltip,
  spicyLevel,
  spicyLabel,
  spicyString,
  viewsWeekly,
  veganNote,
  veganNoteLabel,
  objectPositionMobile,
  objectPositionDesktop,
  imageCredit,
  imageLicense,
  imageSourceUrl,
  totalTimeLabel,
  totalTimeText,
  yieldText,
}: Props) {
  const hasImage = Boolean(imageUrl && imageUrl.trim() !== "");
  const creditParts = [imageCredit?.trim(), imageLicense?.trim()].filter(Boolean);
  const creditLabel = creditParts.join(" / ");

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center mb-12">
      {/* 좌측: 반찬 이미지 (실제 파일이 있을 때만 표시) */}
      {hasImage && (
        <div className="md:col-span-5 w-full">
          <BanchanDetailImage
            src={imageUrl!}
            alt={imageAlt}
            objectPositionMobile={objectPositionMobile}
            objectPositionDesktop={objectPositionDesktop}
          />
          {creditLabel && (
            <p className="mt-2 text-xs text-slate-400 text-right">
              {imageSourceUrl ? (
                <a
                  href={imageSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-slate-600 hover:text-slate-200 transition-colors"
                >
                  {creditLabel}
                </a>
              ) : (
                <span>{creditLabel}</span>
              )}
            </p>
          )}
        </div>
      )}

      {/* 우측: 요약 타이틀 및 주요 메타 */}
      <div className={`${hasImage ? "md:col-span-7" : "md:col-span-12"} space-y-6`}>
        <div className="flex flex-wrap items-center gap-3">
          {/* 카테고리 뱃지 */}
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            {categoryLabel}
          </span>

          {/* 식이 배지 */}
          {vegan && (
            <span className="px-3 py-1 rounded-full bg-teal-600/20 border border-teal-500/40 text-teal-300 text-xs font-bold flex items-center gap-1">
              <Leaf className="w-3 h-3" />
              {veganLabel || "비건"}
            </span>
          )}
          {vegetarian && (
            <span className="px-3 py-1 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1">
              <Leaf className="w-3 h-3" />
              {vegetarianLabel || "채식"}
            </span>
          )}
          {glutenFree && (
            <span className="px-3 py-1 rounded-full bg-sky-600/20 border border-sky-500/40 text-sky-300 text-xs font-bold">
              {glutenFreeLabel || "글루텐프리"}
            </span>
          )}
          {halalPossible && (
            <span
              title={halalTooltip}
              className="px-3 py-1 rounded-full bg-amber-600/20 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-help"
            >
              {halalLabel || "할랄 가능(재료 기준)"}
            </span>
          )}
        </div>

        <div>
          {/* 메인 명칭 */}
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white mb-2 leading-tight">
            {displayName}
          </h1>
          
          {/* 서브 명칭 */}
          {subName && (
            <p className="text-lg text-slate-400 font-medium tracking-wide mb-1">{subName}</p>
          )}
        </div>

        {/* 매운맛 & 비건 메모 & 조회수 정보 요약 패널 */}
        <div className="grid grid-cols-2 gap-4 py-4 px-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-sm">
          {typeof spicyLevel === "number" && (
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1 font-bold">
                {spicyLabel}
              </span>
              <span className="text-sm font-semibold text-slate-200">
                {spicyString ? (
                  <span className="text-red-500 flex items-center gap-1">
                    <Flame className="w-4 h-4 text-red-500 fill-red-500" />
                    {spicyString}
                  </span>
                ) : (
                  <span className="text-slate-500 text-xs">Mild</span>
                )}
              </span>
            </div>
          )}

          <div className={typeof spicyLevel === "number" ? "" : "col-span-2"}>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1 font-bold">
              Popularity
            </span>
            {viewsWeekly !== undefined ? (
              <span className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                <span className="text-slate-200 text-sm">{viewsWeekly} views/wk</span>
              </span>
            ) : (
              <span className="text-xs font-semibold text-slate-300">
                {vegan ? "100% Plant-Based" : "Traditional Recipe"}
              </span>
            )}
          </div>

          {(totalTimeText || yieldText) && (
            <div className="col-span-2 border-t border-slate-800/80 pt-3 mt-1 flex items-center justify-between gap-3">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                {totalTimeText ? (totalTimeLabel || "총 조리시간") : "Yield"}
              </span>
              <span className="text-sm font-semibold text-slate-200 inline-flex items-center gap-1.5 text-right flex-wrap justify-end">
                {totalTimeText && (
                  <>
                    <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{totalTimeText}</span>
                  </>
                )}
                {totalTimeText && yieldText && (
                  <span className="text-slate-500">·</span>
                )}
                {yieldText && (
                  <span className="text-slate-300 font-medium">{yieldText}</span>
                )}
              </span>
            </div>
          )}

          {veganNote && (
            <div className="col-span-2 border-t border-slate-800/80 pt-3 mt-1">
              <span className="text-[10px] text-teal-400 uppercase tracking-wider block mb-1 font-bold">
                {veganNoteLabel || "Vegan Note"}
              </span>
              <span className="text-xs text-teal-300/90 font-medium bg-teal-950/30 px-2 py-0.5 rounded border border-teal-900/40">
                {veganNote}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
