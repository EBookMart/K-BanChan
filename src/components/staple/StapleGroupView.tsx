import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/routing";
import { getTranslations } from "next-intl/server";
import {
  STAPLE_CODE_TO_SLUG,
  getCountByStapleType,
  getFoodGroupInfo,
  getFoodTypeLabel,
  getSectionInfo,
  getStapleFoodTypes,
  getStaplesByFoodGroup,
} from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";
import { getCollectionPageSchema } from "@/lib/schema/collectionPage";
import { getUkscGroupTerm } from "@/lib/schema/uksc";
import { buildBreadcrumbListSchema } from "@/lib/schema/ingredient";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BanchanCard from "@/components/BanchanCard";
import ArchiveBreadcrumb from "@/components/ArchiveBreadcrumb";
import { ChefHat } from "lucide-react";

const STAPLE_SECTION_KEY_BY_GROUP: Record<"R" | "J" | "M", string> = {
  R: "staple-rice",
  J: "staple-porridge",
  M: "staple-noodle",
};

function getStapleGroupMeta(groupCode: "R" | "J" | "M", typedLocale: Locale) {
  const groupInfo = getFoodGroupInfo(groupCode, typedLocale);
  const sectionInfo = getSectionInfo(STAPLE_SECTION_KEY_BY_GROUP[groupCode], typedLocale);
  const description = groupInfo.description || sectionInfo.description || "";
  return {
    label: groupInfo.label,
    description,
    metaDescription: sectionInfo.metaDescription || description,
  };
}

export function buildStapleGroupMetadata(locale: string, groupCode: "R" | "J" | "M"): Metadata {
  const typedLocale = locale as Locale;
  const { label, metaDescription } = getStapleGroupMeta(groupCode, typedLocale);
  const groupSlug = STAPLE_CODE_TO_SLUG[groupCode];
  const title = `${label} | K-BanChan`;
  const items = getStaplesByFoodGroup(groupCode, typedLocale);
  const isEmpty = items.length === 0;
  const ogImage = `${SITE_URL}/logos/kbanchan-logo.png`;

  return {
    title,
    description: metaDescription || title,
    ...(isEmpty ? { robots: { index: false, follow: false } } : {}),
    alternates: { canonical: `${SITE_URL}/${locale}/staple/${groupSlug}` },
    openGraph: {
      title,
      description: metaDescription || title,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: metaDescription || title,
      images: [ogImage],
    },
  };
}

export async function StapleGroupView({ locale, groupCode }: { locale: string; groupCode: "R" | "J" | "M" }) {
  const typedLocale = locale as Locale;
  const t = await getTranslations("banchan");
  const tNav = await getTranslations("nav");
  const tFooter = await getTranslations("footer");
  const { label, description } = getStapleGroupMeta(groupCode, typedLocale);
  if (!label) notFound();

  const items = getStaplesByFoodGroup(groupCode, typedLocale);
  const typesInGroup = getStapleFoodTypes(groupCode);
  const groupSlug = STAPLE_CODE_TO_SLUG[groupCode];
  const stapleLabel = locale === "ko" ? "주식" : getSectionInfo("staple", typedLocale).name;

  const breadcrumbItems = [
    { label: tFooter("home"), href: "/" },
    { label: tNav("banchan"), href: "/banchan" },
    { label: stapleLabel, href: "/staple" },
    { label },
  ];
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    ...buildBreadcrumbListSchema([
      { name: tFooter("home"), url: `${SITE_URL}/${locale}` },
      { name: tNav("banchan"), url: `${SITE_URL}/${locale}/banchan` },
      { name: stapleLabel, url: `${SITE_URL}/${locale}/staple` },
      { name: label, url: `${SITE_URL}/${locale}/staple/${groupSlug}` },
    ]),
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
        <Header />
        <main className="flex-grow pt-10 pb-20 container mx-auto px-4 max-w-7xl flex flex-col">
          <ArchiveBreadcrumb items={breadcrumbItems} className="mb-12" />
          <div className="flex-grow flex flex-col items-center justify-center p-8 text-center">
            <div className="w-24 h-24 mb-6 bg-slate-900 rounded-full flex items-center justify-center opacity-50">
              <ChefHat className="w-10 h-10 text-slate-500" />
            </div>
            <h1 className="text-3xl font-black text-white mb-4">{label}</h1>
            {description && <p className="text-slate-400 max-w-lg mb-8 leading-relaxed">{description}</p>}
            <div className="inline-block px-6 py-4 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-300">
              <p className="text-sm font-medium">{t("coming_soon")}</p>
            </div>
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
        </main>
        <Footer />
      </div>
    );
  }

  const schema = getCollectionPageSchema({
    idUrl: `${SITE_URL}/${locale}/staple/${groupSlug}`,
    name: label,
    description: description || label,
    aboutId: `${SITE_URL}/#uksc-${groupCode}`,
    aboutUrl: `${SITE_URL}/${locale}/staple/${groupSlug}`,
    items: items.map((b) => ({
      url: `${SITE_URL}/${locale}/staple/${b.slug}`,
      name: b.name,
    })),
  });
  const groupTerm = getUkscGroupTerm(groupCode, typedLocale);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Header />
      <main className="flex-grow pt-10 pb-20 container mx-auto px-4 max-w-7xl">
        <ArchiveBreadcrumb items={breadcrumbItems} className="mb-6" />
        <div className="mb-10">
          <h1 className="text-3xl md:text-5xl font-black text-white mb-4">{label}</h1>
          {description && <p className="text-slate-300 max-w-3xl text-sm md:text-base leading-relaxed">{description}</p>}
        </div>

        <div className="flex flex-wrap gap-2 mb-10">
          {typesInGroup.map((ft) => {
            const cnt = getCountByStapleType(ft.id, typedLocale);
            return (
              <Link
                key={ft.id}
                href={`/staple/type/${ft.id}`}
                className="px-3.5 py-1.5 rounded-full border border-slate-800 bg-slate-900/60 hover:border-amber-500/40 text-xs font-semibold text-slate-200 transition-colors"
              >
                {getFoodTypeLabel(ft.id, typedLocale)} ({cnt})
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item) => (
            <BanchanCard
              key={item.slug}
              banchan={item}
              locale={locale}
              categoryLabel={getFoodTypeLabel(item.food_type, typedLocale)}
            />
          ))}
        </div>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(groupTerm) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      </main>
      <Footer />
    </div>
  );
}
