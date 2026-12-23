import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link, routing } from "@/i18n/routing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { 
  getAllFoodGroups,
  getFoodGroupInfo,
  getBanchanByFoodGroup,
  getAllFoodTypes,
  getCountByFoodType,
  truncateAtSentenceBoundary
} from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";
import BanchanCard from "@/components/BanchanCard";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowLeft, BookOpen, ChefHat } from "lucide-react";
import { getCollectionPageSchema } from "@/lib/schema/collectionPage";
import { getUkscGroupTerm } from "@/lib/schema/uksc";
import { SITE_URL } from "@/lib/site";
import { getStoryBySlug } from "@/lib/stories";
import SimpleMarkdown from "@/components/SimpleMarkdown";

interface Props {
  params: {
    locale: string;
    groupCode: string;
  };
}

export async function generateStaticParams() {
  const groups = getAllFoodGroups();
  const params: { locale: string; groupCode: string }[] = [];
  
  routing.locales.forEach((locale) => {
    groups.forEach((g) => {
      params.push({
        locale,
        groupCode: g.id,
      });
    });
  });
  
  return params;
}

export async function generateMetadata({ params: { locale, groupCode } }: Props): Promise<Metadata> {
  const typedLocale = locale as Locale;
  const { label, description, metaDescription } = getFoodGroupInfo(groupCode, typedLocale);
  const exists = getAllFoodGroups().some((g) => g.id === groupCode);
  if (!exists || !label) {
    return { title: "Not Found" };
  }

  const title = `${label} | 한식 반찬 분류 | K-BanChan`;
  const metaDesc = metaDescription || truncateAtSentenceBoundary(description, 155) || title;
  const banchans = getBanchanByFoodGroup(groupCode, typedLocale);
  const isEmpty = banchans.length === 0;
  
  return {
    title,
    description: metaDesc,
    ...(isEmpty
      ? { robots: { index: false, follow: false } }
      : { alternates: { canonical: `${SITE_URL}/${locale}/banchan/group/${groupCode}` } }),
    openGraph: {
      title,
      description: metaDesc,
      images: [{ url: `${SITE_URL}/logos/kbanchan-logo.png`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: metaDesc,
      images: [`${SITE_URL}/logos/kbanchan-logo.png`],
    },
  };
}

export default async function BanchanGroupPage({ params: { locale, groupCode } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  const t = await getTranslations("banchan");
  
  const { label, description } = getFoodGroupInfo(groupCode, typedLocale);
  const exists = getAllFoodGroups().some((g) => g.id === groupCode);
  if (!exists || !label) {
    notFound();
  }

  const banchans = getBanchanByFoodGroup(groupCode, typedLocale);
  const typesInGroup = getAllFoodTypes().filter(t => t.id.startsWith(groupCode));
  const groupStories =
    groupCode === "S"
      ? ["ssam-a-meal-in-your-palm", "gimbap-infinite-evolution"]
          .map((slug) => getStoryBySlug(slug, typedLocale))
          .filter((s): s is NonNullable<typeof s> => Boolean(s))
      : [];

  // 빈 찬품군 처리
  if (banchans.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
        <Header />
        <main className="flex-grow flex flex-col items-center justify-center p-8 text-center mt-20 relative">
          <meta name="robots" content="noindex" />
          <Link
            href="/banchan"
            className="absolute top-8 left-8 inline-flex items-center gap-2 text-slate-400 hover:text-white font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t("detail.back_to_list")}</span>
          </Link>

          <div className="w-24 h-24 mb-6 bg-slate-900 rounded-full flex items-center justify-center opacity-50">
            <ChefHat className="w-10 h-10 text-slate-500" />
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4 tracking-tight">
            {label}
          </h2>
          <p className="text-slate-400 max-w-md mx-auto leading-relaxed">
            이 분류의 반찬을 준비하고 있습니다.<br />
            Content is currently being prepared for this category.
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Header />
      <main className="flex-grow py-16 md:py-24 px-4 relative overflow-hidden">
        {/* 장식 배경 */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-amber-500/5 rounded-full blur-[150px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          {/* 뒤로가기 버튼 */}
          <Link
            href="/banchan"
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white font-medium text-sm mb-12 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t("detail.back_to_list")}</span>
          </Link>

          {/* 상단 소개 영역 */}
          <div className="mb-16">
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-6">
              {label}
            </h1>
            {description && (
              <div className="text-slate-300 text-base md:text-lg max-w-3xl leading-relaxed font-light mb-8">
                <SimpleMarkdown text={description} />
              </div>
            )}

            {groupStories.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mb-8">
                {groupStories.map((st) => (
                  <Link
                    key={st.slug}
                    href={`/story/${st.slug}`}
                    className="group border border-indigo-500/30 bg-indigo-950/20 hover:border-indigo-400/50 rounded-2xl p-5 transition-colors"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase tracking-wider mb-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>관련 이야기</span>
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors mb-1">
                      {st.title}
                    </h3>
                    {st.description && (
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {st.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
            
            {/* 하위 세부유형 칩 */}
            {typesInGroup.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {typesInGroup.map(typeItem => {
                  const typeLabel = typeItem.type_name || typeItem.id;
                  const count = getCountByFoodType(typeItem.id, typedLocale);
                  if (count === 0) return null; // 빈 세부유형은 칩에서 제외
                  
                  return (
                    <Link
                      key={typeItem.id}
                      href={`/banchan/type/${typeItem.id}`}
                      className="px-4 py-2 rounded-full border border-slate-700 bg-slate-800/50 hover:bg-slate-700 hover:border-slate-500 text-sm font-medium transition-all text-slate-300 hover:text-white flex items-center gap-2"
                    >
                      <span>{typeLabel}</span>
                      <span className="text-amber-500/80 text-xs">({count})</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* 반찬 리스트 */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {banchans.map((banchan) => {
              return (
                <div key={banchan.slug} className="relative">
                  <BanchanCard
                    banchan={banchan}
                    locale={locale}
                    categoryLabel={label}
                  />
                </div>
              );
            })}
          </div>
        </div>
        
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "BreadcrumbList",
                  "itemListElement": [
                    { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE_URL}/${locale}` },
                    { "@type": "ListItem", "position": 2, "name": "Banchan", "item": `${SITE_URL}/${locale}/banchan` },
                    { "@type": "ListItem", "position": 3, "name": label, "item": `${SITE_URL}/${locale}/banchan/group/${groupCode}` }
                  ]
                },
                getCollectionPageSchema({
                  idUrl: `${SITE_URL}/${locale}/banchan/group/${groupCode}`,
                  name: label,
                  description: description || `${label} 종류의 한식 반찬들입니다.`,
                  aboutId: `${SITE_URL}/#uksc-${groupCode}`,
                  aboutUrl: `${SITE_URL}/${locale}/banchan/group/${groupCode}`,
                  items: banchans.map(b => ({
                    url: `${SITE_URL}/${locale}/banchan/${b.slug}`,
                    name: b.name
                  }))
                }),
                getUkscGroupTerm(groupCode, typedLocale)
              ]
            })
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
