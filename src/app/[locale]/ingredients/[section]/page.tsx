import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link, routing } from "@/i18n/routing";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SectionSwitcher from "@/components/ingredients/SectionSwitcher";
import IngredientSectionClient, {
  type CategoryOption,
  type ObangsaekGroupView,
  type SubcategoryOption,
} from "@/components/ingredients/IngredientSectionClient";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import {
  SUBCATEGORY_ORDER,
  getCategoryLabel,
  getGarnishIngredientsByColor,
  getIngredientsBySection,
  getObangsaekMeta,
  getSectionDescription,
  getSectionLabel,
  getSubcategoryLabel,
  isValidSection,
} from "@/lib/ingredients-v2";
import {
  buildBreadcrumbListSchema,
  getIngredientCollectionSchema,
} from "@/lib/schema/ingredient";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";
import type { IngredientSection } from "@/types/ingredients-v2";
import { ArrowLeft } from "lucide-react";

type Props = {
  params: { locale: string; section: string };
};

const SECTIONS: IngredientSection[] = ["main", "seasoning", "garnish"];

export function generateStaticParams() {
  const paths: { locale: string; section: string }[] = [];
  routing.locales.forEach((locale) => {
    SECTIONS.forEach((section) => {
      paths.push({ locale, section });
    });
  });
  return paths;
}

export async function generateMetadata({
  params: { locale, section },
}: Props): Promise<Metadata> {
  if (!isValidSection(section)) return { title: "Not Found" };
  const typedLocale = locale as Locale;
  const copy = getPortalCopy(locale);
  const sectionLabel = getSectionLabel(section, typedLocale);
  const sectionDesc = getSectionDescription(section, typedLocale);
  const publishedCount = getIngredientsBySection(section, typedLocale, {
    publishedOnly: true,
  }).length;

  return {
    title: `${sectionLabel} | ${copy.categoryTitle} | K-BanChan`,
    description: sectionDesc,
    ...(publishedCount === 0
      ? { robots: { index: false, follow: false } }
      : { alternates: { canonical: `${SITE_URL}/${locale}/ingredients/${section}` } }),
    openGraph: {
      title: `${sectionLabel} | ${copy.categoryTitle} | K-BanChan`,
      description: sectionDesc,
      url: `${SITE_URL}/${locale}/ingredients/${section}`,
      locale,
      siteName: "K-BanChan",
      images: [{ url: `${SITE_URL}/logos/kbanchan-logo.png`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${sectionLabel} | ${copy.categoryTitle} | K-BanChan`,
      description: sectionDesc,
      images: [`${SITE_URL}/logos/kbanchan-logo.png`],
    },
  };
}

export default function IngredientSectionPage({
  params: { locale, section },
}: Props) {
  if (!isValidSection(section)) {
    notFound();
  }

  const typedLocale = locale as Locale;
  const isRtl = typedLocale === "ar";
  const copy = getPortalCopy(locale);
  const sectionLabel = getSectionLabel(section, typedLocale);
  const sectionDesc = getSectionDescription(section, typedLocale);
  const rawItems = getIngredientsBySection(section, typedLocale);

  // 카테고리 및 세부 카테고리 집계
  const catCounts = new Map<string, number>();
  const subCounts = new Map<string, number>();

  const enrichedItems = rawItems.map((item) => {
    catCounts.set(item.category, (catCounts.get(item.category) || 0) + 1);
    if (item.subcategory) {
      subCounts.set(
        item.subcategory,
        (subCounts.get(item.subcategory) || 0) + 1
      );
    }
    const obMeta = getObangsaekMeta(item.obangsaek);
    return {
      ...item,
      categoryLabel: getCategoryLabel(item.category, typedLocale),
      subcategoryLabel: getSubcategoryLabel(
        item.subcategory || "",
        typedLocale
      ),
      obangsaekLabel: obMeta
        ? obMeta.labels[typedLocale] || obMeta.labels.en
        : undefined,
      obangsaekBadgeClass: obMeta?.badgeClass,
    };
  });

  const categories: CategoryOption[] = Array.from(catCounts.entries()).map(
    ([key, count]) => ({
      key,
      label: getCategoryLabel(key, typedLocale),
      count,
    })
  );

  const subcategories: SubcategoryOption[] = Array.from(subCounts.entries())
    .sort(([a], [b]) => {
      const ia = SUBCATEGORY_ORDER.indexOf(a);
      const ib = SUBCATEGORY_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    })
    .map(([key, count]) => ({
      key,
      label: getSubcategoryLabel(key, typedLocale),
      count,
    }));

  const obangsaekGroups: ObangsaekGroupView[] | undefined =
    section === "garnish"
      ? getGarnishIngredientsByColor(typedLocale).map((group) => ({
          meta: group.meta,
          colorLabel:
            group.meta.labels[typedLocale] || group.meta.labels.en,
          items: group.items.map((item) => ({
            ...item,
            categoryLabel: getCategoryLabel(item.category, typedLocale),
            subcategoryLabel: getSubcategoryLabel(
              item.subcategory || "",
              typedLocale
            ),
          })),
        }))
      : undefined;

  const pageUrl = `${SITE_URL}/${locale}/ingredients/${section}`;
  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListSchema([
        { name: copy.homeLabel, url: `${SITE_URL}/${locale}` },
        {
          name: copy.categoryTitle,
          url: `${SITE_URL}/${locale}/ingredients`,
        },
        { name: sectionLabel, url: pageUrl },
      ]),
      getIngredientCollectionSchema({
        url: pageUrl,
        name: `${sectionLabel} — ${copy.categoryTitle}`,
        description: sectionDesc,
        items: rawItems.map((item) => ({
          url: `${SITE_URL}/${locale}/ingredients/${item.section}/${item.slug}`,
          name: item.name,
        })),
      }),
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }}
      />
      <Header />
      <SectionSwitcher locale={locale} activeArea={section} />

      <main
        className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* 브레드크럼 */}
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition-colors">
            {copy.homeLabel}
          </Link>
          <span>›</span>
          <Link
            href="/ingredients"
            className="hover:text-white transition-colors"
          >
            {copy.categoryTitle}
          </Link>
          <span>›</span>
          <span className="text-emerald-400 font-semibold">{sectionLabel}</span>
        </nav>

        {/* 섹션 헤더 */}
        <div className="space-y-3 border-b border-slate-900 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl md:text-5xl font-extrabold text-white font-serif tracking-tight">
              {sectionLabel}
            </h1>
            <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-emerald-300">
              {rawItems.length} {copy.itemsUnit}
            </span>
          </div>
          <p className="text-base text-slate-300 max-w-3xl leading-relaxed">
            {sectionDesc}
          </p>
        </div>

        {/* 목록 / 필터 / 오방색 뷰 */}
        <IngredientSectionClient
          locale={locale}
          section={section}
          items={enrichedItems}
          categories={categories}
          subcategories={subcategories}
          obangsaekGroups={obangsaekGroups}
        />

        {/* 하단 허브 복귀 */}
        <div className="pt-6 border-t border-slate-900">
          <Link
            href="/ingredients"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
            <span>{copy.categoryTitle}</span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
