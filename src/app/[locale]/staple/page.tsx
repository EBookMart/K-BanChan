import React from "react";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import {
  STAPLE_CODE_TO_SLUG,
  getAllBanchan,
  getAllDesserts,
  getAllStaples,
  getCountByStapleGroup,
  getFoodGroupInfo,
  getFoodGroupLabel,
  getFoodTypeLabel,
  getSectionInfo,
  getStapleFoodGroups,
} from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";
import { getCollectionPageSchema } from "@/lib/schema/collectionPage";
import { buildBreadcrumbListSchema } from "@/lib/schema/ingredient";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BanchanCard from "@/components/BanchanCard";
import ArchiveBreadcrumb from "@/components/ArchiveBreadcrumb";
import ArchiveSectionTabs from "@/components/banchan/ArchiveSectionTabs";
import { BookOpen, ArrowRight } from "lucide-react";

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const typedLocale = locale as Locale;
  const allStaples = getAllStaples(typedLocale);
  const section = getSectionInfo("staple", typedLocale);
  const title = `${section.name} | K-BanChan`;
  const description = section.metaDescription || section.description || section.name;
  const ogImage = `${SITE_URL}/logos/kbanchan-logo.png`;

  if (allStaples.length === 0) {
    return {
      title,
      description,
      robots: { index: false, follow: false },
    };
  }

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/staple`,
    },
    openGraph: {
      title,
      description,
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

export default async function StapleHubPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  const t = await getTranslations("banchan");
  const tNav = await getTranslations("nav");
  const tFooter = await getTranslations("footer");

  const allStaples = getAllStaples(typedLocale);
  const allBanchan = getAllBanchan(typedLocale);
  const allDesserts = getAllDesserts(typedLocale);
  const groups = getStapleFoodGroups();
  const section = getSectionInfo("staple", typedLocale);
  const stapleLabel = locale === "ko" ? "주식" : section.name;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    ...buildBreadcrumbListSchema([
      { name: tFooter("home"), url: `${SITE_URL}/${locale}` },
      { name: tNav("banchan"), url: `${SITE_URL}/${locale}/banchan` },
      { name: stapleLabel, url: `${SITE_URL}/${locale}/staple` },
    ]),
  };

  const schema =
    allStaples.length > 0
      ? getCollectionPageSchema({
          idUrl: `${SITE_URL}/${locale}/staple`,
          name: section.name,
          description: section.description || section.name,
          items: allStaples.map((item) => ({
            url: `${SITE_URL}/${locale}/staple/${item.slug}`,
            name: item.name,
          })),
        })
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Header />
      <main className="flex-grow pt-10 pb-20 container mx-auto px-4 max-w-7xl">
        <ArchiveBreadcrumb
          className="mb-6"
          items={[
            { label: tFooter("home"), href: "/" },
            { label: tNav("banchan"), href: "/banchan" },
            { label: stapleLabel },
          ]}
        />

        <ArchiveSectionTabs
          activeSection="staple"
          locale={locale}
          banchanCount={allBanchan.length}
          stapleCount={allStaples.length}
          dessertCount={allDesserts.length}
        />

        <div className="max-w-3xl mx-auto text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-black mb-4 bg-gradient-to-r from-amber-300 via-teal-300 to-emerald-400 bg-clip-text text-transparent tracking-tight">
            {section.name}
          </h1>
          {section.description && (
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              {section.description}
            </p>
          )}
        </div>

        {/* 대분류 3개 (밥 · 죽 · 면) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          {groups.map((g) => {
            const groupSlug = STAPLE_CODE_TO_SLUG[g.id] || "rice";
            const info = getFoodGroupInfo(g.id, typedLocale);
            const count = getCountByStapleGroup(g.id, typedLocale);
            return (
              <Link
                key={g.id}
                href={`/staple/${groupSlug}`}
                className="group rounded-2xl border border-slate-800 bg-slate-900/50 p-6 hover:border-amber-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      {g.id}
                    </span>
                    <span className="text-xs text-slate-400">{count}개</span>
                  </div>
                  <h2 className="text-xl font-bold text-white group-hover:text-amber-300 transition-colors mb-2">
                    {info.label}
                  </h2>
                  {info.description && (
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                      {info.description}
                    </p>
                  )}
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
                  <span>{info.label} 보기</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* 공개 주식 목록 */}
        {allStaples.length === 0 ? (
          <div className="text-center space-y-4 max-w-md mx-auto px-6 py-12 bg-slate-900/50 rounded-3xl border border-slate-800">
            <div className="w-14 h-14 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto">
              <BookOpen className="w-7 h-7 text-amber-500" />
            </div>
            <p className="text-lg font-bold text-white">{t("coming_soon")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {allStaples.map((item) => (
              <BanchanCard
                key={item.slug}
                banchan={item}
                locale={locale}
                categoryLabel={`${getFoodGroupLabel(item.food_type.substring(0, 1), typedLocale)} › ${getFoodTypeLabel(item.food_type, typedLocale)}`}
              />
            ))}
          </div>
        )}

        {schema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        />
      </main>
      <Footer />
    </div>
  );
}
