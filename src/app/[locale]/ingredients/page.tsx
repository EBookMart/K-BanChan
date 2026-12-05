import React from "react";
import { Link, routing } from "@/i18n/routing";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import IngredientsClient from "@/components/IngredientsClient";
import SectionNavigation from "@/components/SectionNavigation";
import SectionAccordion from "@/components/SectionAccordion";
import SeasonalThemeBanner from "@/components/SeasonalThemeBanner";
import SectionSwitcher from "@/components/ingredients/SectionSwitcher";
import { ingredientsPageI18n } from "@/data/i18n";
import { SupportedLocale } from "@/data/i18n/types";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { getAllBanchan } from "@/lib/banchan-v2";
import {
  getIngredientsBySection,
  getSectionDescription,
  getSectionLabel,
} from "@/lib/ingredients-v2";
import {
  buildBreadcrumbListSchema,
  getIngredientCollectionSchema,
} from "@/lib/schema/ingredient";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";
import { ArrowRight, ChefHat, Flame, Palette, Sprout } from "lucide-react";

type Props = {
  params: { locale: string };
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params: { locale } }: Props) {
  const copy = getPortalCopy(locale);
  const contentLocale = (
    locale in ingredientsPageI18n.locales ? locale : "en"
  ) as SupportedLocale;
  const content = ingredientsPageI18n.locales[contentLocale];
  const title = `${copy.categoryTitle} | K-BanChan`;
  const description = content.excerpt;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/ingredients`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/ingredients`,
      locale,
      siteName: "K-BanChan",
      images: [{ url: `${SITE_URL}/logos/kbanchan-logo.png`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/logos/kbanchan-logo.png`],
    },
  };
}

export default function IngredientsPage({ params: { locale } }: Props) {
  const contentLocale = (
    locale in ingredientsPageI18n.locales ? locale : "en"
  ) as SupportedLocale;
  const typedLocale = contentLocale as Locale;
  const isRtl = contentLocale === "ar";
  const copy = getPortalCopy(contentLocale);

  const content = ingredientsPageI18n.locales[contentLocale];
  const titleText = copy.categoryTitle;
  const excerptText = content.excerpt;
  const { intro, sections, conclusion } = content.body;

  const allBanchans = getAllBanchan(typedLocale);
  const mainItems = getIngredientsBySection("main", typedLocale);
  const seasoningItems = getIngredientsBySection("seasoning", typedLocale);
  const garnishItems = getIngredientsBySection("garnish", typedLocale);

  // 다국어 매핑 번역 라벨들
  const RELATED_BANCHAN_LABEL: Record<string, string> = {
    ko: "관련 추천 반찬",
    en: "Recommended Side Dishes",
    ja: "関連するおすすめのおかず",
    zh: "相关推荐小菜",
    es: "Acompañamientos relacionados",
    fr: "Plats d'Accompagnement Associés",
    ar: "أطباق جانبية ذات صلة",
    ru: "Связанные закуски",
  };
  const VIEW_DETAIL_LABEL: Record<string, string> = {
    ko: "자세히 보기",
    en: "View Details",
    ja: "詳細を見る",
    zh: "查看详情",
    es: "Ver detalles",
    fr: "Voir les Détails",
    ar: "عرض التفاصيل",
    ru: "Подробнее",
  };
  const INTERACTIVE_MAP_TITLE: Record<string, string> = {
    ko: "🔍 핵심 식재료 & 관련 반찬 매핑",
    en: "🔍 Core Categories & Banchan Mapping",
    ja: "🔍 核心食材＆関連おかずマッピング",
    zh: "🔍 核心食材与相关小菜关联",
    es: "🔍 Mapeo de ingredientes y acompañamientos",
    fr: "🔍 Cartographie des Ingrédients & Banchans",
    ar: "🔍 رسم المكونات الأساسية والبان تشان",
    ru: "🔍 Картирование основных ингредиентов и банчанов",
  };

  const INTRO_NAV_LABEL: Record<string, string> = {
    ko: "소개",
    en: "Introduction",
    fr: "Introduction",
    ar: "مقدمة",
    ja: "はじめに",
    zh: "引言",
    es: "Introducción",
    ru: "Введение",
  };
  const CONCLUSION_NAV_LABEL: Record<string, string> = {
    ko: "결론",
    en: "Conclusion",
    fr: "Conclusion",
    ar: "خاتمة",
    ja: "おわりに",
    zh: "结语",
    es: "Conclusión",
    ru: "Заключение",
  };

  const clientTranslations = {
    relatedBanchan:
      RELATED_BANCHAN_LABEL[contentLocale] || RELATED_BANCHAN_LABEL.en,
    viewDetail: VIEW_DETAIL_LABEL[contentLocale] || VIEW_DETAIL_LABEL.en,
  };

  const navItems = [
    {
      id: "section-intro",
      label: INTRO_NAV_LABEL[contentLocale] || INTRO_NAV_LABEL.en,
    },
    ...sections.map((sec, idx) => ({
      id: `section-${idx}`,
      number: `${idx + 1}.`,
      label: sec.heading,
    })),
    {
      id: "section-conclusion",
      label: CONCLUSION_NAV_LABEL[contentLocale] || CONCLUSION_NAV_LABEL.en,
    },
  ];

  const sectionCards = [
    {
      key: "main" as const,
      href: "/ingredients/main",
      count: mainItems.length,
      icon: Sprout,
      accent: "border-emerald-500/30 hover:border-emerald-400/60",
      badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    },
    {
      key: "seasoning" as const,
      href: "/ingredients/seasoning",
      count: seasoningItems.length,
      icon: Flame,
      accent: "border-amber-500/30 hover:border-amber-400/60",
      badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    },
    {
      key: "garnish" as const,
      href: "/ingredients/garnish",
      count: garnishItems.length,
      icon: Palette,
      accent: "border-rose-500/30 hover:border-rose-400/60",
      badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/40",
    },
  ];

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListSchema([
        { name: copy.homeLabel, url: `${SITE_URL}/${locale}` },
        { name: copy.categoryTitle, url: `${SITE_URL}/${locale}/ingredients` },
      ]),
      getIngredientCollectionSchema({
        url: `${SITE_URL}/${locale}/ingredients`,
        name: copy.categoryTitle,
        description: copy.categorySubtitle,
        items: [
          {
            url: `${SITE_URL}/${locale}/ingredients/main`,
            name: getSectionLabel("main", typedLocale),
          },
          {
            url: `${SITE_URL}/${locale}/ingredients/seasoning`,
            name: getSectionLabel("seasoning", typedLocale),
          },
          {
            url: `${SITE_URL}/${locale}/ingredients/garnish`,
            name: getSectionLabel("garnish", typedLocale),
          },
          {
            url: `${SITE_URL}/${locale}/cooking-methods`,
            name: copy.sectionB,
          },
        ],
      }),
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 transition-colors duration-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }}
      />
      <Header />

      {/* 상단 시즈널 테마 배너 */}
      <div className="w-full bg-slate-950 pt-6 px-4 relative z-20">
        <div className="max-w-5xl mx-auto">
          <SeasonalThemeBanner locale={locale} />
        </div>
      </div>

      {/* 1. 히어로 배너 섹션 */}
      <div className="relative w-full overflow-hidden border-b border-slate-900 bg-slate-950 pt-6 pb-10 md:pt-8 md:pb-12">
        <div className="absolute inset-0 bg-[url('/images/ai/articles/yaksik-dongwon.webp')] bg-cover bg-center opacity-15 blur-md scale-105 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent pointer-events-none" />

        <div
          className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
          dir={isRtl ? "rtl" : "ltr"}
        >
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-5 font-serif leading-tight">
            {titleText}
          </h1>

          <p className="max-w-4xl mx-auto text-base md:text-lg lg:text-xl text-slate-300 font-normal leading-relaxed">
            {excerptText}
          </p>
        </div>
      </div>

      {/* 2단 섹션 전환 바 (식재료[주재료/양념/고명] <-> 기본 조리법) */}
      <SectionSwitcher locale={contentLocale} activeArea="hub" />

      {/* 2단 섹션 카드 영역 */}
      <section
        className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 space-y-8"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* [섹션 A] 식재료 3대 서브섹션 */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Section A
              </span>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white">
                {copy.sectionA}
              </h2>
            </div>
            <p className="text-sm text-slate-400">{copy.sectionADesc}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {sectionCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.key}
                  href={card.href}
                  className={`group rounded-2xl border bg-slate-900/45 p-6 transition-all hover:-translate-y-0.5 hover:bg-slate-900/70 flex flex-col justify-between ${card.accent}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full border ${card.badgeClass}`}
                      >
                        {card.count} {copy.itemsUnit}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-emerald-300 transition-colors">
                      {getSectionLabel(card.key, typedLocale)}
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {getSectionDescription(card.key, typedLocale)}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-emerald-400">
                    <span>{copy.exploreSection}</span>
                    <ArrowRight
                      className={`w-4 h-4 transition-transform group-hover:translate-x-1 ${
                        isRtl ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* [섹션 B] 기본 조리법 */}
        <div className="rounded-2xl border border-amber-500/25 bg-slate-900/45 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-amber-400/50 transition-colors">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <ChefHat className="w-5 h-5 text-amber-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Section B
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">{copy.sectionB}</h2>
            <p className="text-sm text-slate-400">{copy.sectionBDesc}</p>
          </div>
          <Link
            href="/cooking-methods"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 text-sm font-bold shrink-0 transition-colors"
          >
            <span>{copy.exploreSection}</span>
            <ArrowRight className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
          </Link>
        </div>
      </section>

      {/* 2. 본문 서브 네비게이션 레이어 */}
      <SectionNavigation items={navItems} locale={contentLocale} />

      {/* 3. 에디토리얼 칼럼 & 인터랙티브 맵핑 영역 */}
      <main
        className="flex-grow pt-8 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full space-y-16"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* 본문 파트 1 (소개글) */}
        <SectionAccordion
          id="section-intro"
          numberLabel=""
          title={INTRO_NAV_LABEL[contentLocale] || INTRO_NAV_LABEL.en}
          paragraphs={[intro]}
          detail={content.body.introDetail}
          viewDetailLabel={clientTranslations.viewDetail}
        />

        {/* 첫 번째 섹션 */}
        {sections.length > 0 && (
          <SectionAccordion
            id="section-0"
            numberLabel="1."
            title={sections[0].heading}
            paragraphs={sections[0].paragraphs}
            detail={sections[0].detail}
            viewDetailLabel={clientTranslations.viewDetail}
          />
        )}

        {/* 4. 인터랙티브 식재료 및 반찬 매핑 탭 (중간 삽입) */}
        <section className="border-t border-b border-slate-900 py-12 space-y-8">
          <h2 className="text-2xl md:text-3xl font-extrabold text-white font-serif tracking-tight text-center">
            {INTERACTIVE_MAP_TITLE[contentLocale] || INTERACTIVE_MAP_TITLE.en}
          </h2>
          <IngredientsClient
            locale={contentLocale}
            translations={clientTranslations}
            banchans={allBanchans}
          />
        </section>

        {/* 본문 파트 2 (나머지 섹션들) */}
        {sections.length > 1 && (
          <div className="space-y-12">
            {sections.slice(1).map((section, sIdx) => {
              const currentIdx = sIdx + 1;
              const numLabel = `${currentIdx + 1}.`;

              return (
                <SectionAccordion
                  key={sIdx}
                  id={`section-${currentIdx}`}
                  numberLabel={numLabel}
                  title={section.heading}
                  paragraphs={section.paragraphs}
                  detail={section.detail}
                  viewDetailLabel={clientTranslations.viewDetail}
                />
              );
            })}
          </div>
        )}

        {/* 결론 섹션 */}
        {conclusion && (
          <SectionAccordion
            id="section-conclusion"
            numberLabel=""
            title={CONCLUSION_NAV_LABEL[contentLocale] || CONCLUSION_NAV_LABEL.en}
            paragraphs={[conclusion]}
            detail={content.body.conclusionDetail}
            viewDetailLabel={clientTranslations.viewDetail}
          />
        )}

        {/* 계절 큐레이션 연결 (7개 외국어 고립 페이지 해소) */}
        <section className="rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-950/30 via-slate-900/60 to-slate-900/40 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
              {contentLocale === "ko"
                ? "계절 큐레이션"
                : contentLocale === "ja"
                ? "季節のキュレーション"
                : contentLocale === "zh"
                ? "季节精选"
                : contentLocale === "es"
                ? "Selección de temporada"
                : contentLocale === "fr"
                ? "Sélection saisonnière"
                : contentLocale === "ar"
                ? "اختيارات موسمية"
                : contentLocale === "ru"
                ? "Сезонная подборка"
                : "Seasonal Curation"}
            </p>
            <h2 className="text-lg font-bold text-white">
              {contentLocale === "ko"
                ? "여름에 즐기는 한국 음식 10선"
                : contentLocale === "ja"
                ? "夏に楽しみたい韓国料理10選"
                : contentLocale === "zh"
                ? "夏日必尝韩国美食10选"
                : contentLocale === "es"
                ? "10 platos coreanos para disfrutar en verano"
                : contentLocale === "fr"
                ? "10 plats coréens à savourer en été"
                : contentLocale === "ar"
                ? "10 أطباق كورية للاستمتاع بها في الصيف"
                : contentLocale === "ru"
                ? "10 корейских блюд для летнего сезона"
                : "10 Korean Foods to Enjoy in Summer"}
            </h2>
          </div>
          <Link
            href="/hot/summer-korean-foods-10"
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm font-semibold text-amber-300 hover:bg-amber-500/20 hover:text-amber-200 transition-colors shrink-0"
          >
            <span>{clientTranslations.viewDetail}</span>
            <ArrowRight className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
