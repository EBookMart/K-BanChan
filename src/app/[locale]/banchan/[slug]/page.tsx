import React from "react";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/routing";
import { toInternalPath } from "@/lib/locale-url";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getAllBanchan, getBanchanBySlug, getFoodTypeLabel, getFoodGroupLabel, getImageUrl, getRelatedBanchan } from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";
import { getRecipeSchema } from "@/lib/schema/recipe";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BanchanCard from "@/components/BanchanCard";
import { ArrowLeft, BookOpen, Lightbulb, ListPlus } from "lucide-react";
import { getAIImage } from "@/data/ai-images";
import BanchanDetailHero from "@/components/banchan/BanchanDetailHero";
import SimpleMarkdown from "@/components/SimpleMarkdown";
import LinkedInlineText from "@/components/LinkedInlineText";
import backRefsData from "../../../../../data/generated/back_references.json";

function getPremiumBanchanImage(slug: string, locale: string) {
  if (slug === "kimchi" || slug === "baechu-geotjeori-26") {
    const aiImageObj = getAIImage("kimchi");
    return {
      src: aiImageObj.src,
      alt: aiImageObj.alt[locale as keyof typeof aiImageObj.alt] || aiImageObj.alt.en,
      objectPositionMobile: aiImageObj.objectPositionMobile,
      objectPositionDesktop: aiImageObj.objectPositionDesktop
    };
  }
  if (slug === "japchae" || slug === "japchae-32") {
    const aiImageObj = getAIImage("japchae");
    return {
      src: aiImageObj.src,
      alt: aiImageObj.alt[locale as keyof typeof aiImageObj.alt] || aiImageObj.alt.en,
      objectPositionMobile: aiImageObj.objectPositionMobile,
      objectPositionDesktop: aiImageObj.objectPositionDesktop
    };
  }
  return null;
}

type Props = {
  params: { locale: string; slug: string };
};

export const dynamicParams = false;

export function generateStaticParams() {
  const paths: { locale: string; slug: string }[] = [];
  routing.locales.forEach((locale) => {
    const banchans = getAllBanchan(locale as Locale);
    banchans.forEach((banchan) => {
      paths.push({
        locale,
        slug: banchan.slug,
      });
    });
  });
  return paths;
}

export async function generateMetadata({ params: { locale, slug } }: Props) {
  const banchan = getBanchanBySlug(slug, locale as Locale);
  if (!banchan) return {};

  const name = banchan.name;
  const rankText = locale === "ko" ? `${banchan.rank || 0}위` : `Rank #${banchan.rank || 0}`;
  
  const title = `${name} (${rankText}) | K-BanChan Recipe`;
  const mainIng = banchan.ingredients && banchan.ingredients.length > 0 ? banchan.ingredients[0] : "Various ingredients";
  const description = `${name} recipe & detailed information. Ingredients: ${mainIng}. Cultural context: ${banchan.summary}`;

  const premiumImg = getPremiumBanchanImage(slug, locale);
  const imageUrl = premiumImg ? premiumImg.src : getImageUrl(banchan);
  const imageAlt = premiumImg ? premiumImg.alt : name;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://k-banchan.net/${locale}/banchan/${slug}`,
      siteName: "K-BanChan",
      images: [{ url: imageUrl, width: 800, height: 600, alt: imageAlt }],
      locale: locale,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function BanchanDetailPage({ params: { locale, slug } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  const banchan = getBanchanBySlug(slug, typedLocale);
  
  if (!banchan) {
    notFound();
  }

  const t = await getTranslations("banchan");
  const displayName = banchan.name;

  const premiumImg = getPremiumBanchanImage(slug, locale);
  const imageUrl = premiumImg ? premiumImg.src : getImageUrl(banchan);
  const imageAlt = premiumImg ? premiumImg.alt : displayName;
  const objectPositionMobile = premiumImg?.objectPositionMobile;
  const objectPositionDesktop = premiumImg?.objectPositionDesktop;

  const spicyString = (banchan.spicy_level || 0) > 0 ? "🌶️".repeat(banchan.spicy_level || 0) : "";

  const groupCode = banchan.food_type.substring(0, 1);
  const typeCode = banchan.food_type;
  const groupLabel = getFoodGroupLabel(groupCode, typedLocale);
  const typeLabel = getFoodTypeLabel(typeCode, typedLocale);
  
  const categoryLabel = (
    <span className="flex items-center gap-1.5">
      <Link href={`/banchan/group/${groupCode}`} className="hover:text-white transition-colors">
        {groupLabel}
      </Link>
      <span className="text-emerald-500/50">›</span>
      <Link href={`/banchan/type/${typeCode}`} className="hover:text-white transition-colors">
        {typeLabel}
      </Link>
    </span>
  );

  const relatedBanchans = getRelatedBanchan(banchan, typedLocale, 3);

  return (
    <>
      <Header />

      <main className="flex-grow pt-24 pb-20 bg-slate-950 text-slate-100 min-h-screen relative overflow-hidden">
        {/* 장식용 은은한 오방색 배경 조명 효과 */}
        <div className="absolute top-20 left-10 w-[500px] h-[500px] bg-red-950/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-40 right-10 w-[400px] h-[400px] bg-blue-950/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-20 left-1/3 w-[300px] h-[300px] bg-amber-950/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="container mx-auto px-4 max-w-5xl relative z-10">
          {/* 상단 뒤로가기 버튼 */}
          <Link
            href="/banchan"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-amber-400 mb-8 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform" />
            <span>{t("detail.back_to_list")}</span>
          </Link>

          {/* Hero 영역 */}
          <BanchanDetailHero
            imageUrl={imageUrl}
            imageAlt={imageAlt}
            displayName={displayName}
            subName={banchan.alt_names && banchan.alt_names.length > 0 ? banchan.alt_names.join(', ') : undefined}
            categoryLabel={categoryLabel}
            vegan={banchan.is_vegan || banchan.is_vegetarian || false}
            spicyLevel={banchan.spicy_level || 0}
            spicyLabel={t("detail.spicy")}
            spicyString={spicyString}
            locale={locale}
            objectPositionMobile={objectPositionMobile}
            objectPositionDesktop={objectPositionDesktop}
          />

          {/* 콘텐츠 상세 영역 (Grid 1열 -> md:12열) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-16">
            {/* 좌측: 재료 (md:5열) */}
            <div className="md:col-span-5 space-y-6">
              {/* 재료 박스 (아코디언) */}
              <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg" open>
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <h3 className="text-lg font-bold text-amber-400 group-hover:text-amber-300 transition-colors">{t("detail.ingredients")}</h3>
                  </div>
                  <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-amber-600 group-open:text-white group-open:border-amber-500 transition-colors">
                    <span className="group-open:hidden">열기</span>
                    <span className="hidden group-open:inline">닫기</span>
                  </div>
                </summary>
                <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                  <ul className="text-sm text-slate-300 leading-relaxed font-medium pt-2 space-y-2 list-disc list-inside">
                    {banchan.ingredients && banchan.ingredients.length > 0 ? (
                      banchan.ingredients.map((ing, idx) => (
                        <li key={idx}>
                          <LinkedInlineText
                            text={ing}
                            linkClassName="text-amber-300 hover:text-amber-200 underline decoration-amber-500/50 underline-offset-4 font-semibold"
                          />
                        </li>
                      ))
                    ) : (
                      <p className="text-slate-400 text-sm">재료 정보가 없습니다.</p>
                    )}
                  </ul>
                </div>
              </details>
              
              {/* 조리 꿀팁 박스 (아코디언) */}
              {banchan.tips && banchan.tips.length > 0 && (
                <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg">
                  <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-amber-950/50 text-amber-400 group-hover:text-amber-300 transition-colors">
                        <Lightbulb size={20} />
                      </div>
                      <h3 className="text-lg font-bold text-slate-200 group-hover:text-white transition-colors">{t("detail.tips")}</h3>
                    </div>
                    <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-amber-600 group-open:text-white group-open:border-amber-500 transition-colors">
                      <span className="group-open:hidden">열기</span>
                      <span className="hidden group-open:inline">닫기</span>
                    </div>
                  </summary>
                  <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                    <ul className="text-sm text-slate-300 leading-relaxed font-medium pt-2 space-y-2 list-disc list-inside">
                      {banchan.tips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                </details>
              )}
            </div>

            {/* 우측: 조리법, 응용조리법 및 문화 배경 (md:7열) */}
            <div className="md:col-span-7 space-y-6">
              {/* 조리법 (아코디언) */}
              <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg" open>
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-950/50 text-emerald-400 group-hover:text-emerald-300 transition-colors">
                      <BookOpen size={20} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-200 group-hover:text-white transition-colors">{t("detail.cooking_summary")}</h3>
                  </div>
                  <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-emerald-600 group-open:text-white group-open:border-emerald-500 transition-colors">
                    <span className="group-open:hidden">열기</span>
                    <span className="hidden group-open:inline">닫기</span>
                  </div>
                </summary>
                <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                  <ol className="text-sm text-slate-300 leading-relaxed pt-2 space-y-4 list-decimal list-inside">
                    {banchan.instructions && banchan.instructions.length > 0 ? (
                      banchan.instructions.map((step, idx) => (
                        <li key={idx} className="pl-2">
                          {step.name && <span className="font-bold text-emerald-400 mr-2">[{step.name}]</span>}
                          <span>{step.text}</span>
                          {step.duration && <span className="text-xs text-slate-500 ml-2">({step.duration.replace('PT', '').replace('S', '초')})</span>}
                        </li>
                      ))
                    ) : (
                      <p className="text-slate-400 text-sm">조리법 정보가 없습니다.</p>
                    )}
                  </ol>
                </div>
              </details>

              {/* 응용 조리법 (아코디언) */}
              <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg">
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-950/50 text-blue-400 group-hover:text-blue-300 transition-colors">
                      <ListPlus size={20} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-200 group-hover:text-white transition-colors">응용 조리법</h3>
                  </div>
                  <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-blue-600 group-open:text-white group-open:border-blue-500 transition-colors">
                    <span className="group-open:hidden">열기</span>
                    <span className="hidden group-open:inline">닫기</span>
                  </div>
                </summary>
                <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                  <ul className="text-sm text-slate-300 leading-relaxed pt-2 space-y-2 list-disc list-inside">
                    {banchan.modified_recipe && banchan.modified_recipe.length > 0 ? (
                      banchan.modified_recipe.map((mod, idx) => (
                        <li key={idx}>{mod}</li>
                      ))
                    ) : (
                      <p className="text-slate-400 text-sm">응용 조리법 준비 중입니다.</p>
                    )}
                  </ul>
                </div>
              </details>

              {/* 반찬 스토리 (아코디언) */}
              <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg">
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-indigo-950/50 text-indigo-400 group-hover:text-indigo-300 transition-colors">
                      <BookOpen size={20} />
                    </div>
                    <h4 className="text-base font-bold text-slate-200 group-hover:text-white transition-colors">{t("detail.cultural_note")}</h4>
                  </div>
                  <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-indigo-600 group-open:text-white group-open:border-indigo-500 transition-colors">
                    <span className="group-open:hidden">열기</span>
                    <span className="hidden group-open:inline">닫기</span>
                  </div>
                </summary>
                <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                  <div className="text-sm text-slate-300 leading-relaxed font-light mt-2 prose prose-invert prose-p:text-slate-300 prose-headings:text-slate-200">
                    {banchan.summary ? (
                      <SimpleMarkdown text={banchan.summary} />
                    ) : (
                      <p className="text-slate-400 text-sm">상세 스토리를 준비 중입니다.</p>
                    )}
                  </div>
                </div>
              </details>

              {/* 언급된 글 (역참조) 아코디언 */}
              {(backRefsData as Record<string, { title: string; url: string; type: string }[]>)[slug] && 
               (backRefsData as Record<string, { title: string; url: string; type: string }[]>)[slug].filter(r => r.url.startsWith(`/${locale}/`)).length > 0 && (
                <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg">
                  <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-pink-950/50 text-pink-400 group-hover:text-pink-300 transition-colors">
                        <BookOpen size={20} />
                      </div>
                      <h4 className="text-base font-bold text-slate-200 group-hover:text-white transition-colors">이 반찬이 언급된 글</h4>
                    </div>
                    <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-pink-600 group-open:text-white group-open:border-pink-500 transition-colors">
                      <span className="group-open:hidden">열기</span>
                      <span className="hidden group-open:inline">닫기</span>
                    </div>
                  </summary>
                  <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                    <ul className="text-sm text-slate-300 leading-relaxed pt-2 space-y-2 list-disc list-inside">
                      {(backRefsData as Record<string, { title: string; url: string; type: string }[]>)[slug]
                        .filter(ref => ref.url.startsWith(`/${locale}/`))
                        .map((ref: { title: string; url: string; type: string }, idx: number) => (
                        <li key={idx}>
                          <Link href={toInternalPath(ref.url)} className="text-emerald-400 hover:underline">
                            {ref.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              )}

            </div>
          </div>


          {/* 하단: 관련 반찬 추천 3선 */}
          <div className="border-t border-slate-900 pt-12">
            <h3 className="text-2xl font-black text-white mb-8 text-center md:text-left">
              {t("detail.related_banchan")}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedBanchans.map((item) => (
                <BanchanCard
                  key={item.slug}
                  banchan={item}
                  locale={locale}
                  categoryLabel={`${getFoodGroupLabel(item.food_type.substring(0, 1), typedLocale)} › ${getFoodTypeLabel(item.food_type, typedLocale)}`}
                />
              ))}
            </div>
          </div>
        </div>
        
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              "itemListElement": [
                { "@type": "ListItem", "position": 1, "name": "Home", "item": `https://k-banchan.net/${locale}` },
                { "@type": "ListItem", "position": 2, "name": "Banchan", "item": `https://k-banchan.net/${locale}/banchan` },
                { "@type": "ListItem", "position": 3, "name": groupLabel, "item": `https://k-banchan.net/${locale}/banchan/group/${groupCode}` },
                { "@type": "ListItem", "position": 4, "name": typeLabel, "item": `https://k-banchan.net/${locale}/banchan/type/${typeCode}` },
                { "@type": "ListItem", "position": 5, "name": displayName, "item": `https://k-banchan.net/${locale}/banchan/${banchan.slug}` }
              ]
            })
          }}
        />
        
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getRecipeSchema({ banchan, locale: typedLocale }))
          }}
        />
      </main>

      <Footer />
    </>
  );
}
