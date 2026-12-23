import React, { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAllBanchan, getAllDesserts, getAllStaples, getFoodGroups, getFoodTypes } from "@/lib/banchan-v2";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";
import ArchiveSectionTabs from "@/components/banchan/ArchiveSectionTabs";
import BanchanGrid from "@/components/BanchanGrid";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SeasonalThemeBanner from "@/components/SeasonalThemeBanner";
import { BookOpen } from "lucide-react";

import type { Metadata } from "next";

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const allBanchan = getAllBanchan(locale as Locale);
  if (allBanchan.length === 0) {
    return {
      robots: {
        index: false,
        follow: false,
      }
    };
  }
  const title =
    locale === "ko"
      ? "반찬 아카이브: 한국 반찬 만드는 법과 유래 | K-BanChan"
      : "Banchan Archive | K-BanChan";
  const description =
    locale === "ko"
      ? "국·찌개부터 나물·김치·전까지, 조리법에 따라 분류한 한국 반찬을 모았습니다. 반찬마다 만드는 법, 실패하지 않는 요령, 문헌으로 확인한 유래를 소개합니다."
      : "Explore authentic Korean side dishes (banchan) organized by cooking method, with recipes, practical tips, and documented culinary history.";
  const ogImage = `${SITE_URL}/logos/kbanchan-logo.png`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/banchan`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/banchan`,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function BanchanListPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  const t = await getTranslations("banchan");
  
  const allBanchan = getAllBanchan(typedLocale);
  const allStaples = getAllStaples(typedLocale);
  const allDesserts = getAllDesserts(typedLocale);
  const foodGroups = getFoodGroups(typedLocale);
  const foodTypes = getFoodTypes(typedLocale);

  // 빈 목록 처리
  if (allBanchan.length === 0) {
    return (
      <>
        <Header />
        <main className="flex-grow pt-8 pb-16 bg-slate-950 text-slate-100 min-h-screen relative flex items-center justify-center">
          <div className="text-center space-y-6 max-w-md mx-auto px-6 py-12 bg-slate-900/50 rounded-3xl border border-slate-800">
            <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-amber-500" />
            </div>
            <h1 className="text-2xl font-bold text-white">{t("coming_soon")}</h1>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      {/* 글로벌 공통 헤더 */}
      <Header />

      <main className="flex-grow pt-8 pb-16 bg-slate-950 text-slate-100 min-h-screen relative overflow-hidden">
        {/* 상단 시즈널 테마 배너 */}
        <div className="w-full max-w-5xl mx-auto px-4 relative z-20">
          <SeasonalThemeBanner locale={locale} />
        </div>

        {/* 아름다운 백그라운드 빛 효과 */}
        <div className="absolute top-10 left-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="container mx-auto px-4 max-w-7xl relative z-10 pt-4">
          {/* 페이지 메인 타이틀 */}
          <h1 className="text-4xl md:text-6xl font-black text-center mb-2 bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent tracking-tight">
            {t("title")}
          </h1>
          <p className="text-center text-slate-400 text-sm md:text-base font-medium mb-8 max-w-xl mx-auto">
            {t("subtitle")}
          </p>

          {/* 3개 섹션 전환 카드 (주식 · 반찬 · 후식류) */}
          <ArchiveSectionTabs
            activeSection="banchan"
            locale={locale}
            banchanCount={allBanchan.length}
            stapleCount={allStaples.length}
            dessertCount={allDesserts.length}
          />

          {/* 목록 검색 및 그리드 */}
          <Suspense fallback={<div className="h-20" />}>
            <BanchanGrid
              initialBanchan={allBanchan}
              crossDishes={[...allStaples, ...allDesserts].filter(d => d.also_in && d.also_in.length > 0)}
              locale={locale}
              foodGroups={foodGroups}
              foodTypes={foodTypes}
              noResultsText={t("no_results")}
            />
          </Suspense>
        </div>
      </main>

      {/* 글로벌 공통 푸터 */}
      <Footer />
    </>
  );
}
