import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link, routing } from "@/i18n/routing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { 
  getAllFoodTypes,
  getFoodTypeInfo,
  getFoodGroupInfo,
  getBanchanByFoodType,
  truncateAtSentenceBoundary
} from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";
import BanchanCard from "@/components/BanchanCard";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowLeft, ArrowUpCircle, Utensils } from "lucide-react";
import SimpleMarkdown from "@/components/SimpleMarkdown";
import { getCollectionPageSchema } from "@/lib/schema/collectionPage";
import { getUkscTypeTerm } from "@/lib/schema/uksc";
import { SITE_URL } from "@/lib/site";

interface Props {
  params: {
    locale: string;
    typeCode: string;
  };
}

export async function generateStaticParams() {
  const types = getAllFoodTypes();
  const params: { locale: string; typeCode: string }[] = [];
  
  routing.locales.forEach((locale) => {
    types.forEach((t) => {
      params.push({
        locale,
        typeCode: t.id,
      });
    });
  });
  
  return params;
}

export async function generateMetadata({ params: { locale, typeCode } }: Props): Promise<Metadata> {
  const typedLocale = locale as Locale;
  const { label, nameRoman, criteria, examples, metaDescription } = getFoodTypeInfo(typeCode, typedLocale);
  const exists = getAllFoodTypes().some((t) => t.id === typeCode);
  if (!exists || !label) {
    return { title: "Not Found" };
  }

  const roman = nameRoman ? ` (${nameRoman})` : "";
  const title = `${label}${roman} | 한식 반찬 | K-BanChan`;
  const rawDesc = metaDescription || criteria || `${label} 종류의 한식 반찬들입니다. 대표적으로 ${examples} 등이 있습니다.`;
  const description = truncateAtSentenceBoundary(rawDesc, 155);
  const banchans = getBanchanByFoodType(typeCode, typedLocale);
  const isEmpty = banchans.length === 0;
  
  return {
    title,
    description,
    ...(isEmpty
      ? { robots: { index: false, follow: false } }
      : { alternates: { canonical: `${SITE_URL}/${locale}/banchan/type/${typeCode}` } }),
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

export default async function BanchanTypePage({ params: { locale, typeCode } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  const t = await getTranslations("banchan");
  
  const { label, criteria, examples, description } = getFoodTypeInfo(typeCode, typedLocale);
  const exists = getAllFoodTypes().some((t) => t.id === typeCode);
  if (!exists || !label) {
    notFound();
  }

  const banchans = getBanchanByFoodType(typeCode, typedLocale);
  const groupCode = typeCode.substring(0, 1);
  const { label: groupLabel } = getFoodGroupInfo(groupCode, typedLocale);

  // 빈 세부유형 처리
  if (banchans.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
        <Header />
        <main className="flex-grow flex flex-col items-center justify-center p-8 text-center mt-20 relative">
          <meta name="robots" content="noindex" />
          <Link
            href={groupLabel ? `/banchan/group/${groupCode}` : "/banchan"}
            className="absolute top-8 left-8 inline-flex items-center gap-2 text-slate-400 hover:text-white font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{groupLabel ? groupLabel : t("detail.back_to_list")}</span>
          </Link>

          <div className="w-24 h-24 mb-6 bg-slate-900 rounded-full flex items-center justify-center opacity-50">
            <Utensils className="w-10 h-10 text-slate-500" />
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
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-[150px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          {/* 상위 찬품군 이동 버튼 */}
          <Link
            href={`/banchan/group/${groupCode}`}
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white font-medium text-sm mb-8 transition-colors bg-slate-900/50 px-4 py-2 rounded-full border border-slate-800"
          >
            <ArrowUpCircle className="w-4 h-4" />
            <span>상위 분류: {groupLabel}</span>
          </Link>

          {/* 상단 소개 영역 */}
          <div className="mb-16">
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-6">
              {label}
            </h1>

            {/* 세부유형 설명 본문 (원고 등록 시 문단 유지 렌더링) */}
            {description && (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 md:p-8 mb-6 max-w-4xl text-base leading-relaxed">
                <SimpleMarkdown text={description} />
              </div>
            )}
            
            {/* 판정 기준 & 대표 음식 (다국어 지원 시만 표시) */}
            {(criteria || examples) && (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 md:p-8 mb-8 max-w-4xl">
                {criteria && (
                  <div className="mb-6 last:mb-0">
                    <h3 className="text-sm font-bold text-emerald-500 uppercase tracking-widest mb-3">
                      Criteria
                    </h3>
                    <p className="text-slate-300 text-base leading-relaxed font-light">
                      {criteria}
                    </p>
                  </div>
                )}
                {examples && (
                  <div className="last:mb-0">
                    <h3 className="text-sm font-bold text-emerald-500 uppercase tracking-widest mb-3">
                      Examples
                    </h3>
                    <p className="text-slate-300 text-base leading-relaxed font-light">
                      {examples}
                    </p>
                  </div>
                )}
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
                    categoryLabel={`${groupLabel} › ${label}`}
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
                    { "@type": "ListItem", "position": 3, "name": groupLabel, "item": `${SITE_URL}/${locale}/banchan/group/${groupCode}` },
                    { "@type": "ListItem", "position": 4, "name": label, "item": `${SITE_URL}/${locale}/banchan/type/${typeCode}` }
                  ]
                },
                getCollectionPageSchema({
                  idUrl: `${SITE_URL}/${locale}/banchan/type/${typeCode}`,
                  name: label,
                  description: criteria || `${label} 종류의 한식 반찬들입니다. 대표적으로 ${examples} 등이 있습니다.`,
                  aboutId: `${SITE_URL}/#uksc-${typeCode}`,
                  aboutUrl: `${SITE_URL}/${locale}/banchan/type/${typeCode}`,
                  items: banchans.map(b => ({
                    url: `${SITE_URL}/${locale}/banchan/${b.slug}`,
                    name: b.name
                  }))
                }),
                getUkscTypeTerm(typeCode, typedLocale)
              ]
            })
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
