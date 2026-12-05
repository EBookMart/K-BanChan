import React from "react";
import { Metadata } from "next";
import { Link, routing } from "@/i18n/routing";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SectionSwitcher from "@/components/ingredients/SectionSwitcher";
import ReferencesBlock from "@/components/basic-cooking/ReferencesBlock";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { getBasicCookingUiCopy } from "@/data/i18n/basic-cooking-ui";
import {
  getBasicCookingHub,
  getBasicCookingItemsBySection,
  getBasicCookingSections,
} from "@/lib/basic-cooking-v2";
import { getBasicCookingCollectionGraph } from "@/lib/schema/basic-cooking";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";
import type { BasicCookingSectionId } from "@/types/basic-cooking-v2";
import {
  ArrowRight,
  Info,
  Scale,
  Scissors,
  Soup,
  Sparkles,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";

type Props = {
  params: { locale: string };
};

const SECTION_STYLE: Record<
  BasicCookingSectionId,
  {
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
    badgeClass: string;
  }
> = {
  measuring: {
    icon: Scale,
    accent: "border-sky-500/30 hover:border-sky-400/60",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/40",
  },
  tools: {
    icon: Wrench,
    accent: "border-slate-600/50 hover:border-slate-400/60",
    badgeClass: "bg-slate-700/40 text-slate-200 border-slate-600/60",
  },
  cutting: {
    icon: Scissors,
    accent: "border-emerald-500/30 hover:border-emerald-400/60",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  },
  stocks: {
    icon: Soup,
    accent: "border-amber-500/30 hover:border-amber-400/60",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  },
  sauces: {
    icon: UtensilsCrossed,
    accent: "border-rose-500/30 hover:border-rose-400/60",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/40",
  },
  "garnish-prep": {
    icon: Sparkles,
    accent: "border-violet-500/30 hover:border-violet-400/60",
    badgeClass: "bg-violet-500/15 text-violet-300 border-violet-500/40",
  },
};

const HUB_CARD_DESC_OVERRIDE: Partial<
  Record<Locale, Partial<Record<BasicCookingSectionId, string>>>
> = {
  ko: {
    measuring:
      "계량컵·계량스푼의 표준 용량과 자주 쓰는 조미료의 무게, 가루·액체·장류를 정확히 재는 요령을 정리했습니다.",
  },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params: { locale },
}: Props): Promise<Metadata> {
  const typedLocale = locale as Locale;
  const portalCopy = getPortalCopy(locale);
  const hub = getBasicCookingHub(typedLocale);
  const title = `${hub.name} | ${portalCopy.categoryTitle} | K-BanChan`;
  const description = hub.description || portalCopy.sectionBDesc;
  const shouldIndex = hub.is_published && hub.hasBody;

  const languages: Record<string, string> = {};
  if (shouldIndex) {
    hub.availableBodyLocales.forEach((loc) => {
      languages[loc] = `${SITE_URL}/${loc}/cooking-methods`;
    });
  }

  return {
    title,
    description,
    ...(!shouldIndex
      ? { robots: { index: false, follow: false } }
      : {
          alternates: {
            canonical: `${SITE_URL}/${locale}/cooking-methods`,
            ...(Object.keys(languages).length > 0 ? { languages } : {}),
          },
        }),
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/cooking-methods`,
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

export default function CookingMethodsHubPage({ params: { locale } }: Props) {
  const typedLocale = locale as Locale;
  const isRtl = typedLocale === "ar";
  const portalCopy = getPortalCopy(locale);
  const uiCopy = getBasicCookingUiCopy(locale);
  const hub = getBasicCookingHub(typedLocale);
  const sections = getBasicCookingSections(typedLocale);

  const pageUrl = `${SITE_URL}/${locale}/cooking-methods`;
  const schemaGraph = getBasicCookingCollectionGraph({
    locale: typedLocale,
    url: pageUrl,
    name: hub.name,
    description: hub.description,
    breadcrumbs: [
      { name: portalCopy.homeLabel, url: `${SITE_URL}/${locale}` },
      {
        name: portalCopy.categoryTitle,
        url: `${SITE_URL}/${locale}/ingredients`,
      },
      { name: hub.name, url: pageUrl },
    ],
    items: sections.map((sec) => ({
      url: `${SITE_URL}/${locale}/cooking-methods/${sec.slug}`,
      name: sec.name,
    })),
    refIds: hub.refs,
    webRefs: hub.web_refs,
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }}
      />
      <Header />
      <SectionSwitcher locale={locale} activeArea="cooking-methods" />

      <main
        className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* 브레드크럼 */}
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition-colors">
            {portalCopy.homeLabel}
          </Link>
          <span>›</span>
          <Link
            href="/ingredients"
            className="hover:text-white transition-colors"
          >
            {portalCopy.categoryTitle}
          </Link>
          <span>›</span>
          <span className="text-amber-400 font-semibold">{hub.name}</span>
        </nav>

        {/* 비공개 초안 안내 또는 외국어 본문 준비 중 안내 */}
        {locale !== "ko" && !hub.hasBody ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs md:text-sm text-amber-200">
            <div className="flex items-center gap-3">
              <Info className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                <strong>{uiCopy.translationPreparingTitle}</strong> —{" "}
                {uiCopy.translationPreparingBody}
              </span>
            </div>
            <Link
              href="/cooking-methods"
              locale="ko"
              className="text-xs font-bold underline underline-offset-4 text-amber-300 hover:text-white"
            >
              {uiCopy.viewKoreanOriginal}
            </Link>
          </div>
        ) : !hub.is_published ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-center gap-3 text-xs md:text-sm text-amber-200">
            <Info className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{portalCopy.draftNotice}</span>
          </div>
        ) : null}

        {/* 허브 헤더 & 리드 문단 */}
        <header className="space-y-4 border-b border-slate-900 pb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
            Section B
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white font-serif tracking-tight">
            {hub.name}
          </h1>
          <p className="text-base md:text-lg text-slate-300 max-w-4xl leading-relaxed">
            {hub.description}
          </p>
        </header>

        {/* 6개 하위 섹션 카드 (조리 흐름 순서) */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sections.map((sec) => {
            const secId = sec.section_id as BasicCookingSectionId;
            const style = SECTION_STYLE[secId];
            const Icon = style.icon;
            const itemCount = getBasicCookingItemsBySection(
              secId,
              typedLocale
            ).length;
            const cardDescription =
              HUB_CARD_DESC_OVERRIDE[typedLocale]?.[secId] ?? sec.description;

            return (
              <Link
                key={sec.section_id}
                href={`/cooking-methods/${sec.slug}`}
                className={`group rounded-2xl border bg-slate-900/45 p-6 transition-all hover:-translate-y-0.5 hover:bg-slate-900/70 flex flex-col justify-between ${style.accent}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full border ${style.badgeClass}`}
                    >
                      {itemCount > 0
                        ? `${itemCount} ${portalCopy.itemsUnit}`
                        : uiCopy.sectionGuideBadge}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2 group-hover:text-amber-300 transition-colors">
                    {sec.name}
                  </h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {cardDescription}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-amber-400">
                  <span>{portalCopy.exploreSection}</span>
                  <ArrowRight
                    className={`w-4 h-4 transition-transform group-hover:translate-x-1 ${
                      isRtl ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </Link>
            );
          })}
        </section>

        {/* 참고문헌 (KBC 20종) */}
        <ReferencesBlock
          locale={locale}
          refIds={hub.refs}
          webRefs={hub.web_refs}
        />
      </main>

      <Footer />
    </div>
  );
}
