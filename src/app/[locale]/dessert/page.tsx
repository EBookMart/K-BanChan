import React from "react";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import {
  DESSERT_CODE_TO_SLUG,
  getAllBanchan,
  getAllDesserts,
  getAllStaples,
  getCountByDessertGroup,
  getDessertFoodGroups,
  getFoodGroupInfo,
  getFoodGroupLabel,
  getFoodTypeLabel,
  getSectionInfo,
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
import { ArrowRight, Cookie } from "lucide-react";

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  const typedLocale = locale as Locale;
  const allDesserts = getAllDesserts(typedLocale);
  const section = getSectionInfo("dessert", typedLocale);
  const title = `${section.name || "후식류"} | K-BanChan`;
  const description = section.metaDescription || section.description || "떡·한과·음청류 등 한국의 전통 후식류를 소개합니다.";
  const ogImage = `${SITE_URL}/logos/kbanchan-logo.png`;

  return {
    title,
    description,
    ...(allDesserts.length === 0 ? { robots: { index: false, follow: false } } : {}),
    alternates: {
      canonical: `${SITE_URL}/${locale}/dessert`,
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

export default async function DessertHubPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  const t = await getTranslations("banchan");
  const tNav = await getTranslations("nav");
  const tFooter = await getTranslations("footer");

  const allDesserts = getAllDesserts(typedLocale);
  const allBanchan = getAllBanchan(typedLocale);
  const allStaples = getAllStaples(typedLocale);
  const groups = getDessertFoodGroups();
  const section = getSectionInfo("dessert", typedLocale);
  const dessertLabel = locale === "ko" ? "후식류" : section.name;

  const schema =
    allDesserts.length > 0
      ? getCollectionPageSchema({
          idUrl: `${SITE_URL}/${locale}/dessert`,
          name: dessertLabel,
          description: section.description || dessertLabel,
          items: allDesserts.map((item) => ({
            url: `${SITE_URL}/${locale}/dessert/${item.slug}`,
            name: item.name,
          })),
        })
      : null;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    ...buildBreadcrumbListSchema([
      { name: tFooter("home"), url: `${SITE_URL}/${locale}` },
      { name: tNav("banchan"), url: `${SITE_URL}/${locale}/banchan` },
      { name: dessertLabel, url: `${SITE_URL}/${locale}/dessert` },
    ]),
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Header />
      <main className="flex-grow pt-10 pb-20 container mx-auto px-4 max-w-7xl">
        <ArchiveBreadcrumb
          className="mb-6"
          items={[
            { label: tFooter("home"), href: "/" },
            { label: tNav("banchan"), href: "/banchan" },
            { label: dessertLabel },
          ]}
        />

        <ArchiveSectionTabs
          activeSection="dessert"
          locale={locale}
          banchanCount={allBanchan.length}
          stapleCount={allStaples.length}
          dessertCount={allDesserts.length}
        />

        <div className="max-w-3xl mx-auto text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-black mb-4 bg-gradient-to-r from-rose-300 via-amber-200 to-amber-400 bg-clip-text text-transparent tracking-tight">
            {dessertLabel}
          </h1>
          {section.description && (
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              {section.description}
            </p>
          )}
        </div>

        {/* 대분류 3개 (떡 · 한과 · 음청류) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          {groups.map((g) => {
            const groupSlug = DESSERT_CODE_TO_SLUG[g.id] || "tteok";
            const info = getFoodGroupInfo(g.id, typedLocale);
            const count = getCountByDessertGroup(g.id, typedLocale);
            return (
              <Link
                key={g.id}
                href={`/dessert/${groupSlug}`}
                className="group rounded-2xl border border-slate-800 bg-slate-900/50 p-6 hover:border-rose-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20">
                      {g.id}
                    </span>
                    <span className="text-xs text-slate-400">
                      {count > 0 ? `${count}개` : locale === "ko" ? "준비 중" : "Soon"}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white group-hover:text-rose-300 transition-colors mb-2">
                    {info.label}
                  </h2>
                  {info.description && (
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                      {info.description}
                    </p>
                  )}
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-rose-400">
                  <span>{info.label} 보기</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* 공개 후식류 목록 */}
        {allDesserts.length === 0 ? (
          <div className="text-center space-y-4 max-w-md mx-auto px-6 py-12 bg-slate-900/50 rounded-3xl border border-slate-800">
            <div className="w-14 h-14 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto">
              <Cookie className="w-7 h-7 text-rose-400" />
            </div>
            <p className="text-lg font-bold text-white">{t("coming_soon")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {allDesserts.map((item) => (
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
