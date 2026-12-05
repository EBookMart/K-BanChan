import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link, routing } from "@/i18n/routing";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SectionSwitcher from "@/components/ingredients/SectionSwitcher";
import BasicCookingSectionClient, {
  type GroupOption,
} from "@/components/basic-cooking/BasicCookingSectionClient";
import CookingMarkdown from "@/components/basic-cooking/CookingMarkdown";
import ReferencesBlock from "@/components/basic-cooking/ReferencesBlock";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { getBasicCookingUiCopy } from "@/data/i18n/basic-cooking-ui";
import {
  BASIC_COOKING_SECTION_IDS,
  getBasicCookingGroupLabel,
  getBasicCookingHub,
  getBasicCookingItemsBySection,
  getBasicCookingSection,
  getBasicCookingTables,
  isValidBasicCookingSection,
} from "@/lib/basic-cooking-v2";
import { getBasicCookingCollectionGraph } from "@/lib/schema/basic-cooking";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";
import { ArrowLeft, Info, Palette } from "lucide-react";

type Props = {
  params: { locale: string; section: string };
};

export function generateStaticParams() {
  const paths: { locale: string; section: string }[] = [];
  routing.locales.forEach((locale) => {
    BASIC_COOKING_SECTION_IDS.forEach((section) => {
      paths.push({ locale, section });
    });
  });
  return paths;
}

export async function generateMetadata({
  params: { locale, section },
}: Props): Promise<Metadata> {
  if (!isValidBasicCookingSection(section)) return { title: "Not Found" };
  const typedLocale = locale as Locale;
  const portalCopy = getPortalCopy(locale);
  const hub = getBasicCookingHub(typedLocale);
  const sec = getBasicCookingSection(section, typedLocale);
  if (!sec) return { title: "Not Found" };

  const title = `${sec.name} | ${hub.name} | ${portalCopy.categoryTitle} | K-BanChan`;
  const description = sec.description;
  const shouldIndex = sec.is_published && sec.hasBody;

  const languages: Record<string, string> = {};
  if (shouldIndex) {
    sec.availableBodyLocales.forEach((loc) => {
      languages[loc] = `${SITE_URL}/${loc}/cooking-methods/${section}`;
    });
  }

  return {
    title,
    description,
    ...(!shouldIndex
      ? { robots: { index: false, follow: false } }
      : {
          alternates: {
            canonical: `${SITE_URL}/${locale}/cooking-methods/${section}`,
            ...(Object.keys(languages).length > 0 ? { languages } : {}),
          },
        }),
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/cooking-methods/${section}`,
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

export default function BasicCookingSectionPage({
  params: { locale, section },
}: Props) {
  if (!isValidBasicCookingSection(section)) {
    notFound();
  }

  const typedLocale = locale as Locale;
  const isRtl = typedLocale === "ar";
  const portalCopy = getPortalCopy(locale);
  const uiCopy = getBasicCookingUiCopy(locale);
  const hub = getBasicCookingHub(typedLocale);
  const sec = getBasicCookingSection(section, typedLocale);
  if (!sec) notFound();

  const rawItems = getBasicCookingItemsBySection(section, typedLocale);
  const topTables = getBasicCookingTables(section, typedLocale, "top");
  const bottomTables = getBasicCookingTables(section, typedLocale, "bottom");

  const groupCounts = new Map<string, number>();
  const enrichedItems = rawItems.map((item) => {
    if (item.group) {
      groupCounts.set(item.group, (groupCounts.get(item.group) || 0) + 1);
    }
    return {
      ...item,
      groupLabel: getBasicCookingGroupLabel(item.group, typedLocale),
    };
  });

  const groups: GroupOption[] = Array.from(groupCounts.entries()).map(
    ([key, count]) => ({
      key,
      label: getBasicCookingGroupLabel(key, typedLocale),
      count,
    })
  );

  const pageUrl = `${SITE_URL}/${locale}/cooking-methods/${section}`;
  const schemaGraph = getBasicCookingCollectionGraph({
    locale: typedLocale,
    url: pageUrl,
    name: `${sec.name} — ${hub.name}`,
    description: sec.description,
    breadcrumbs: [
      { name: portalCopy.homeLabel, url: `${SITE_URL}/${locale}` },
      {
        name: portalCopy.categoryTitle,
        url: `${SITE_URL}/${locale}/ingredients`,
      },
      { name: hub.name, url: `${SITE_URL}/${locale}/cooking-methods` },
      { name: sec.name, url: pageUrl },
    ],
    items: rawItems.map((item) => ({
      url: `${SITE_URL}/${locale}/cooking-methods/${section}/${item.slug}`,
      name: item.name,
    })),
    refIds: sec.refs,
    webRefs: sec.web_refs,
    ...(section === "cutting"
      ? {
          cuttingTermIds: rawItems.map(
            (item) =>
              `${SITE_URL}/${locale}/cooking-methods/cutting/${item.slug}#term`
          ),
        }
      : {}),
  });

  const isForeignWithoutBody = locale !== "ko" && !sec.hasBody;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }}
      />
      <Header />
      <SectionSwitcher locale={locale} activeArea={section} />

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
          <Link
            href="/cooking-methods"
            className="hover:text-white transition-colors"
          >
            {hub.name}
          </Link>
          <span>›</span>
          <span className="text-amber-400 font-semibold">{sec.name}</span>
        </nav>

        {/* 섹션 헤더 */}
        <header className="space-y-3 border-b border-slate-900 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl md:text-5xl font-extrabold text-white font-serif tracking-tight">
              {sec.name}
            </h1>
            <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-amber-300">
              {rawItems.length > 0
                ? `${rawItems.length} ${portalCopy.itemsUnit}`
                : uiCopy.sectionGuideBadge}
            </span>
          </div>
          <p className="text-base text-slate-300 max-w-4xl leading-relaxed">
            {sec.description}
          </p>
        </header>

        {/* 외국어 본문 준비 중 안내 */}
        {isForeignWithoutBody ? (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 flex flex-wrap items-center justify-between gap-4 text-sm text-amber-200">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-white">
                  {uiCopy.translationPreparingTitle}
                </p>
                <p>{uiCopy.translationPreparingBody}</p>
              </div>
            </div>
            <Link
              href={`/cooking-methods/${section}`}
              locale="ko"
              className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30 text-xs font-bold transition-colors"
            >
              {uiCopy.viewKoreanOriginal}
            </Link>
          </div>
        ) : (
          <>
            {/* 상단 공통 표 및 본문 */}
            {topTables.map((tbl) => (
              <section key={tbl.table_id} className="space-y-3">
                {tbl.title && (
                  <h2 className="text-xl font-bold text-white">{tbl.title}</h2>
                )}
                <CookingMarkdown text={tbl.markdown} />
              </section>
            ))}

            {sec.body && (
              <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
                <CookingMarkdown text={sec.body} />
              </section>
            )}
          </>
        )}

        {/* 고명 만들기 섹션 -> 식재료>고명 오방색 연결 배너 */}
        {section === "garnish-prep" && (
          <div className="rounded-2xl border border-rose-500/30 bg-slate-900/45 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-rose-300">
                <Palette className="w-4 h-4" />
                <span>{portalCopy.obangsaekTitle}</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {portalCopy.obangsaekSubtitle}
              </p>
            </div>
            <Link
              href="/ingredients/garnish"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 hover:bg-rose-500/25 text-xs md:text-sm font-bold shrink-0 transition-colors"
            >
              <span>{portalCopy.obangsaekTagLabel}</span>
            </Link>
          </div>
        )}

        {/* 항목 목록 (measuring 제외) */}
        {rawItems.length > 0 && (
          <BasicCookingSectionClient
            locale={locale}
            section={section}
            items={enrichedItems}
            groups={groups}
          />
        )}

        {/* 하단 공통 표 및 실전 요령 / 체크리스트 */}
        {!isForeignWithoutBody && (
          <>
            {bottomTables.map((tbl) => (
              <section key={tbl.table_id} className="space-y-3">
                {tbl.title && (
                  <h2 className="text-xl font-bold text-white">{tbl.title}</h2>
                )}
                <CookingMarkdown text={tbl.markdown} />
              </section>
            ))}

            {sec.tips.length > 0 && (
              <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-3">
                <CookingMarkdown text={sec.tips.join("\n")} />
              </section>
            )}
          </>
        )}

        {/* 참고문헌 및 해당 섹션 웹 참고자료 */}
        <ReferencesBlock
          locale={locale}
          refIds={sec.refs}
          webRefs={sec.web_refs}
        />

        {/* 하단 허브 복귀 */}
        <div className="pt-6 border-t border-slate-900">
          <Link
            href="/cooking-methods"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-amber-400 transition-colors"
          >
            <ArrowLeft className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
            <span>{uiCopy.backToHub}</span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
