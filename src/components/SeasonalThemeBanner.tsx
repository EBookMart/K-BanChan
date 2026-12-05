"use client";

import React, { useMemo, useState } from "react";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { ArrowRight, ArrowLeft, Sparkles, Flame, Leaf, Snowflake, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import collectionsRaw from "../../data/generated/collections.json";
import { isMonthDayInRange, type CollectionItem } from "@/lib/collections";

interface SeasonalThemeBannerProps {
  locale: string;
}

const allCollections = collectionsRaw as unknown as CollectionItem[];

interface BannerTheme {
  href: string;
  icon: typeof Sparkles;
  gradientFrom: string;
  gradientTo: string;
  borderColor: string;
  hoverBorderColor: string;
  shadowColor: string;
  iconBg: string;
  iconColor: string;
  texts: Record<string, { sub: string; title: string }>;
}

export const seasonalConfig: {
  themes: Record<"spring" | "summer" | "autumn" | "winter" | "hot8", BannerTheme>;
} = {
  themes: {
    spring: {
      href: "/hot",
      icon: Leaf,
      gradientFrom: "from-emerald-950/30",
      gradientTo: "to-slate-900/40",
      borderColor: "border-emerald-500/20",
      hoverBorderColor: "hover:border-emerald-500/40",
      shadowColor: "hover:shadow-emerald-500/10",
      iconBg: "bg-emerald-500/20",
      iconColor: "text-emerald-400",
      texts: {
        ko: { sub: "Spring Curation", title: "봄내음 가득한 제철 반찬 보기" },
        en: { sub: "Spring Curation", title: "Explore Spring Seasonal Banchan" },
        ja: { sub: "Spring Curation", title: "春の旬のおかずを見る" },
        zh: { sub: "Spring Curation", title: "探索春季时令伴餐" },
        es: { sub: "Spring Curation", title: "Explorar Banchan de Primavera" },
        fr: { sub: "Spring Curation", title: "Découvrir Banchan de Printemps" },
        ar: { sub: "Spring Curation", title: "استكشف أطباق الربيع" },
        ru: { sub: "Spring Curation", title: "Посмотреть весенние закуски" },
      },
    },
    summer: {
      href: "/hot/summer-korean-foods-10",
      icon: Sparkles,
      gradientFrom: "from-cyan-950/30",
      gradientTo: "to-slate-900/40",
      borderColor: "border-cyan-500/20",
      hoverBorderColor: "hover:border-cyan-500/40",
      shadowColor: "hover:shadow-cyan-500/10",
      iconBg: "bg-cyan-500/20",
      iconColor: "text-cyan-400",
      texts: {
        ko: { sub: "Summer Curation", title: "시원한 여름철 한국음식 10선 보기" },
        en: { sub: "Summer Curation", title: "Explore 10 Summer Korean Foods" },
        ja: { sub: "Summer Curation", title: "夏の韓国料理10選を見る" },
        zh: { sub: "Summer Curation", title: "探索夏日韩食10选" },
        es: { sub: "Summer Curation", title: "Explorar 10 comidas de verano" },
        fr: { sub: "Summer Curation", title: "Découvrir 10 plats d'été" },
        ar: { sub: "Summer Curation", title: "استكشف 10 أطباق صيفية" },
        ru: { sub: "Summer Curation", title: "Посмотреть 10 летних блюд" },
      },
    },
    autumn: {
      href: "/hot",
      icon: Leaf,
      gradientFrom: "from-amber-950/30",
      gradientTo: "to-slate-900/40",
      borderColor: "border-amber-500/20",
      hoverBorderColor: "hover:border-amber-500/40",
      shadowColor: "hover:shadow-amber-500/10",
      iconBg: "bg-amber-500/20",
      iconColor: "text-amber-400",
      texts: {
        ko: { sub: "Autumn Curation", title: "가을철 제철 반찬 보기" },
        en: { sub: "Autumn Curation", title: "Explore Autumn Seasonal Banchan" },
        ja: { sub: "Autumn Curation", title: "秋の旬のおかずを見る" },
        zh: { sub: "Autumn Curation", title: "探索秋季时令伴餐" },
        es: { sub: "Autumn Curation", title: "Explorar Banchan de Otoño" },
        fr: { sub: "Autumn Curation", title: "Découvrir Banchan d'Automne" },
        ar: { sub: "Autumn Curation", title: "استكشف أطباق الخريف" },
        ru: { sub: "Autumn Curation", title: "Посмотреть осенние закуски" },
      },
    },
    winter: {
      href: "/hot",
      icon: Snowflake,
      gradientFrom: "from-sky-950/30",
      gradientTo: "to-slate-900/40",
      borderColor: "border-sky-500/20",
      hoverBorderColor: "hover:border-sky-500/40",
      shadowColor: "hover:shadow-sky-500/10",
      iconBg: "bg-sky-500/20",
      iconColor: "text-sky-400",
      texts: {
        ko: { sub: "Winter Curation", title: "겨울 보양 제철 한식 보기" },
        en: { sub: "Winter Curation", title: "Explore Winter Seasonal Korean Food" },
        ja: { sub: "Winter Curation", title: "冬の旬の韓国料理を見る" },
        zh: { sub: "Winter Curation", title: "探索冬季时令韩食" },
        es: { sub: "Winter Curation", title: "Explorar comida coreana de invierno" },
        fr: { sub: "Winter Curation", title: "Découvrir la cuisine coréenne d'hiver" },
        ar: { sub: "Winter Curation", title: "استكشف أطباق الشتاء الكورية" },
        ru: { sub: "Winter Curation", title: "Посмотреть зимние блюда" },
      },
    },
    hot8: {
      href: "/hot",
      icon: Flame,
      gradientFrom: "from-rose-950/30",
      gradientTo: "to-slate-900/40",
      borderColor: "border-rose-500/20",
      hoverBorderColor: "hover:border-rose-500/40",
      shadowColor: "hover:shadow-rose-500/10",
      iconBg: "bg-rose-500/20",
      iconColor: "text-rose-400",
      texts: {
        ko: { sub: "TOP 8 DISHES", title: "실시간 인기 반찬 8선 보기" },
        en: { sub: "TOP 8 DISHES", title: "Explore Top 8 Dishes" },
        ja: { sub: "TOP 8 DISHES", title: "人気おかず8選を見る" },
        zh: { sub: "TOP 8 DISHES", title: "探索人气伴餐8选" },
        es: { sub: "TOP 8 DISHES", title: "Explorar los 8 mejores platos" },
        fr: { sub: "TOP 8 DISHES", title: "Découvrir les 8 Meilleurs Plats" },
        ar: { sub: "TOP 8 DISHES", title: "استكشف أفضل ٨ أطباق" },
        ru: { sub: "TOP 8 DISHES", title: "Посмотреть 8 лучших блюд" },
      },
    },
  },
};

function getKoreaMonthDay(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const month = parts.find((p) => p.type === "month")?.value || "01";
  const day = parts.find((p) => p.type === "day")?.value || "01";
  return `${month}-${day}`;
}

function getSeasonKey(mmdd: string): "spring" | "summer" | "autumn" | "winter" {
  if (mmdd >= "03-01" && mmdd <= "05-31") return "spring";
  if (mmdd >= "06-01" && mmdd <= "08-31") return "summer";
  if (mmdd >= "09-01" && mmdd <= "11-30") return "autumn";
  return "winter";
}

// 계절 큐레이션 공개 여부 및 요리 1개 이상 포함 여부 (현재 여름 10선만 공개·요리 10개 포함)
const SEASONAL_CURATION_READY: Record<"spring" | "summer" | "autumn" | "winter", boolean> = {
  spring: false,
  summer: true,
  autumn: false,
  winter: false,
};

export default function SeasonalThemeBanner({ locale }: SeasonalThemeBannerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const tBanchan = useTranslations("banchan");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/banchan?q=${encodeURIComponent(query)}`);
    }
  };
  const isRtl = locale === "ar";
  const isSpecialPage =
    (pathname?.includes("summer-korean-foods-10") ?? false) ||
    (pathname?.includes("/hot/dongji") ?? false);

  const theme = useMemo<BannerTheme>(() => {
    if (isSpecialPage) {
      return seasonalConfig.themes.hot8;
    }

    const mmdd = getKoreaMonthDay();
    const allowDev = process.env.NODE_ENV === "development";

    // 우선순위 1: 특별 큐레이션 기간 (공개 상태이고 요리가 1개 이상이며 feature_from ~ feature_to에 해당)
    const activeCollection = allCollections.find((col) => {
      if (col.status !== "published") return false;
      if (!col.is_published && !allowDev) return false;
      if (!col.items || col.items.length < 1) return false;
      const tr = col.translations?.[locale as keyof typeof col.translations];
      if (!tr?.title?.trim()) return false;
      return isMonthDayInRange(mmdd, col.feature_from || "", col.feature_to || "");
    });

    if (activeCollection) {
      const tr = activeCollection.translations?.[locale as keyof typeof activeCollection.translations];
      return {
        href: `/hot/${activeCollection.slug}`,
        icon: Sparkles,
        gradientFrom: "from-amber-950/30",
        gradientTo: "to-slate-900/40",
        borderColor: "border-amber-500/20",
        hoverBorderColor: "hover:border-amber-500/40",
        shadowColor: "hover:shadow-amber-500/10",
        iconBg: "bg-amber-500/20",
        iconColor: "text-amber-400",
        texts: {
          [locale]: {
            sub: "Seasonal Curation",
            title: tr?.title || "",
          },
        },
      };
    }

    // 우선순위 2: 사계절 기간 (공개 상태이고 요리가 1개 이상인 경우만 표시, 그 외에는 기본 배너 hot8)
    const seasonKey = getSeasonKey(mmdd);
    if (SEASONAL_CURATION_READY[seasonKey]) {
      return seasonalConfig.themes[seasonKey];
    }
    return seasonalConfig.themes.hot8;
  }, [isSpecialPage, locale]);

  const t = theme.texts[locale] || theme.texts["en"] || Object.values(theme.texts)[0];

  const ForwardIcon = isRtl ? ArrowLeft : ArrowRight;
  const BackwardIcon = isRtl ? ArrowRight : ArrowLeft;
  const ArrowIcon = isSpecialPage ? BackwardIcon : ForwardIcon;
  const Icon = theme.icon;

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full items-stretch mb-6">
      <Link
        href={theme.href}
        className={`group shrink-0 flex flex-col sm:flex-row items-start sm:items-center p-4 sm:p-5 rounded-2xl bg-gradient-to-r ${theme.gradientFrom} ${theme.gradientTo} border ${theme.borderColor} ${theme.hoverBorderColor} transition-all duration-300 shadow-lg ${theme.shadowColor}`}
        dir={isRtl ? "rtl" : "ltr"}
      >
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-full shrink-0 ${theme.iconBg} ${theme.iconColor} group-hover:scale-110 transition-transform`}>
            <Icon className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4">
            <div>
              <div className={`text-[10px] ${theme.iconColor} opacity-80 font-bold uppercase tracking-widest mb-0.5`}>
                {t.sub}
              </div>
              <div className="text-sm md:text-base font-bold text-slate-200 group-hover:text-white transition-colors">
                {t.title}
              </div>
            </div>

            <div className={`flex items-center gap-1.5 text-xs font-bold ${theme.iconColor} group-hover:text-white transition-colors mt-2 sm:mt-0 bg-slate-900/40 px-3 py-1.5 rounded-full border ${theme.borderColor} group-hover:bg-slate-800/60`}>
              <span>Go</span>
              <ArrowIcon
                className={`w-4 h-4 transform transition-transform ${
                  isRtl
                    ? isSpecialPage
                      ? "group-hover:translate-x-1"
                      : "group-hover:-translate-x-1"
                    : isSpecialPage
                      ? "group-hover:-translate-x-1"
                      : "group-hover:translate-x-1"
                }`}
              />
            </div>
          </div>
        </div>
      </Link>

      <form onSubmit={handleSearch} className="w-full flex-1 relative flex" dir={isRtl ? "rtl" : "ltr"}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tBanchan("search_placeholder")}
          className={`w-full bg-slate-900/60 border border-slate-700/80 rounded-2xl py-4 px-5 text-sm text-white focus:outline-none focus:border-emerald-500/50 focus:bg-slate-900/90 shadow-lg transition-all ${isRtl ? "pl-12" : "pr-12"}`}
        />
        <button
          type="submit"
          aria-label={tBanchan("search_placeholder")}
          className={`absolute ${isRtl ? "left-4" : "right-4"} top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-emerald-400 transition-colors`}
        >
          <Search size={20} />
        </button>
      </form>
    </div>
  );
}
