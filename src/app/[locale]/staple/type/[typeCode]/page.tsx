import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  STAPLE_CODE_TO_SLUG,
  getFoodGroupInfo,
  getFoodTypeInfo,
  getSectionInfo,
  getStapleFoodTypes,
  getStaplesByFoodType,
} from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";
import { getCollectionPageSchema } from "@/lib/schema/collectionPage";
import { getUkscTypeTerm } from "@/lib/schema/uksc";
import { buildBreadcrumbListSchema } from "@/lib/schema/ingredient";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BanchanCard from "@/components/BanchanCard";
import ArchiveBreadcrumb from "@/components/ArchiveBreadcrumb";
import { Utensils } from "lucide-react";

interface Props {
  params: {
    locale: string;
    typeCode: string;
  };
}

export async function generateStaticParams() {
  const types = getStapleFoodTypes();
  const params: { locale: string; typeCode: string }[] = [];
  routing.locales.forEach((locale) => {
    types.forEach((t) => {
      params.push({ locale, typeCode: t.id });
    });
  });
  return params;
}

export async function generateMetadata({ params: { locale, typeCode } }: Props): Promise<Metadata> {
  const typedLocale = locale as Locale;
  if (!/^[RJM][1-9]$/.test(typeCode)) return { title: "Not Found" };
  const { label, criteria, examples } = getFoodTypeInfo(typeCode, typedLocale);
  if (!label) return { title: "Not Found" };

  const title = `${label} | 한식 주식 | K-BanChan`;
  const description = criteria || `${label} 종류의 한식입니다. 대표적으로 ${examples} 등이 있습니다.`;
  const items = getStaplesByFoodType(typeCode, typedLocale);
  const isEmpty = items.length === 0;

  return {
    title,
    description,
    ...(isEmpty ? { robots: { index: false, follow: false } } : {}),
    alternates: { canonical: `${SITE_URL}/${locale}/staple/type/${typeCode}` },
    openGraph: {
      title,
      description,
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

export default async function StapleTypePage({ params: { locale, typeCode } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  if (!/^[RJM][1-9]$/.test(typeCode)) notFound();
  const t = await getTranslations("banchan");
  const tNav = await getTranslations("nav");
  const tFooter = await getTranslations("footer");

  const { label, criteria, examples } = getFoodTypeInfo(typeCode, typedLocale);
  if (!label) notFound();

  const items = getStaplesByFoodType(typeCode, typedLocale);
  const groupCode = typeCode.substring(0, 1);
  const groupSlug = STAPLE_CODE_TO_SLUG[groupCode] || "rice";
  const { label: groupLabel } = getFoodGroupInfo(groupCode, typedLocale);
  const stapleLabel = locale === "ko" ? "주식" : getSectionInfo("staple", typedLocale).name;

  const breadcrumbItems = [
    { label: tFooter("home"), href: "/" },
    { label: tNav("banchan"), href: "/banchan" },
    { label: stapleLabel, href: "/staple" },
    { label: groupLabel, href: `/staple/${groupSlug}` },
    { label },
  ];
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    ...buildBreadcrumbListSchema([
      { name: tFooter("home"), url: `${SITE_URL}/${locale}` },
      { name: tNav("banchan"), url: `${SITE_URL}/${locale}/banchan` },
      { name: stapleLabel, url: `${SITE_URL}/${locale}/staple` },
      { name: groupLabel, url: `${SITE_URL}/${locale}/staple/${groupSlug}` },
      { name: label, url: `${SITE_URL}/${locale}/staple/type/${typeCode}` },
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
              <Utensils className="w-10 h-10 text-slate-500" />
            </div>
            <h1 className="text-3xl font-black text-white mb-4">{label}</h1>
            {criteria && <p className="text-slate-400 max-w-lg mb-8 leading-relaxed">{criteria}</p>}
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
    idUrl: `${SITE_URL}/${locale}/staple/type/${typeCode}`,
    name: label,
    description: criteria || label,
    aboutId: `${SITE_URL}/#uksc-${typeCode}`,
    aboutUrl: `${SITE_URL}/${locale}/staple/type/${typeCode}`,
    items: items.map((b) => ({
      url: `${SITE_URL}/${locale}/staple/${b.slug}`,
      name: b.name,
    })),
  });
  const typeTerm = getUkscTypeTerm(typeCode, typedLocale);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Header />
      <main className="flex-grow pt-10 pb-20 container mx-auto px-4 max-w-7xl">
        <ArchiveBreadcrumb items={breadcrumbItems} className="mb-6" />
        <div className="mb-10">
          <h1 className="text-3xl md:text-5xl font-black text-white mb-4">{label}</h1>
          {criteria && <p className="text-slate-300 max-w-3xl text-sm md:text-base mb-2">{criteria}</p>}
          {examples && <p className="text-slate-400 text-xs">대표 음식: {examples}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item) => (
            <BanchanCard
              key={item.slug}
              banchan={item}
              locale={locale}
              categoryLabel={`${groupLabel} › ${label}`}
            />
          ))}
        </div>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(typeTerm) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      </main>
      <Footer />
    </div>
  );
}
