import React from "react";
import { Link } from "@/i18n/routing";
import { toInternalPath } from "@/lib/locale-url";
import { getTranslations } from "next-intl/server";
import {
  DESSERT_CODE_TO_SLUG,
  LocalizedBanchan,
  STAPLE_CODE_TO_SLUG,
  getFoodTypeLabel,
  getFoodTypeInfo,
  getFoodGroupLabel,
  getVerifiedImageUrl,
  getRelatedBanchan,
  getRelatedDesserts,
  getRelatedStaples,
  getSectionInfo,
  formatStepDuration,
} from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";
import { getRecipeSchema } from "@/lib/schema/recipe";
import { buildBreadcrumbListSchema } from "@/lib/schema/ingredient";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BanchanCard from "@/components/BanchanCard";
import ArchiveBreadcrumb from "@/components/ArchiveBreadcrumb";
import ReferencesBlock from "@/components/basic-cooking/ReferencesBlock";
import { ArrowLeft, BookOpen, Lightbulb, ListPlus } from "lucide-react";
import BanchanDetailHero from "@/components/banchan/BanchanDetailHero";
import SimpleMarkdown from "@/components/SimpleMarkdown";
import LinkedInlineText from "@/components/LinkedInlineText";
import { getStoryBySlug } from "@/lib/stories";
import { getCollectionsForDish } from "@/lib/collections";
import backRefsData from "../../../data/generated/back_references.json";

interface DishDetailViewProps {
  dish: LocalizedBanchan;
  locale: string;
}

export default async function DishDetailView({ dish, locale }: DishDetailViewProps) {
  const typedLocale = locale as Locale;
  const t = await getTranslations("banchan");
  const tNav = await getTranslations("nav");
  const tFooter = await getTranslations("footer");

  const isStaple = dish.course === "staple";
  const isDessert = dish.course === "dessert";
  const baseHref = isStaple ? "/staple" : isDessert ? "/dessert" : "/banchan";
  const displayName = dish.name;
  const showSpicy = !isDessert && typeof dish.spicy_level === "number";
  const spicyString = showSpicy && dish.spicy_level && dish.spicy_level > 0 ? "🌶️".repeat(dish.spicy_level) : "";
  const imageUrl = getVerifiedImageUrl(dish);
  const imageAlt = displayName;
  const storyText = (dish.summary || "").trim() || (dish.description || "").trim();

  const typeCode = dish.food_type;
  const groupCode = typeCode ? typeCode.substring(0, 1) : "";
  const groupLabel = groupCode ? getFoodGroupLabel(groupCode, typedLocale) : "";
  const typeLabel = typeCode ? getFoodTypeLabel(typeCode, typedLocale) : "";
  const typeInfo = typeCode ? getFoodTypeInfo(typeCode, typedLocale) : null;
  const typeFirstPara = typeInfo?.description
    ? typeInfo.description.split(/\n\n+/)[0].trim()
    : "";

  const groupHref = isStaple
    ? `/staple/${STAPLE_CODE_TO_SLUG[groupCode] || "rice"}`
    : isDessert
      ? `/dessert/${DESSERT_CODE_TO_SLUG[groupCode] || "tteok"}`
      : `/banchan/group/${groupCode}`;
  const typeHref = isStaple
    ? `/staple/type/${typeCode}`
    : isDessert
      ? `/dessert/type/${typeCode}`
      : `/banchan/type/${typeCode}`;

  const categoryLabel = (
    <span className="inline-flex items-center gap-1.5">
      <Link href={groupHref} className="hover:underline">
        {groupLabel}
      </Link>
      <span className="text-slate-400">›</span>
      <Link href={typeHref} className="hover:underline">
        {typeLabel}
      </Link>
    </span>
  );

  const timeUnits = {
    hour: t("detail.time_hour"),
    minute: t("detail.time_minute"),
    second: t("detail.time_second"),
  };
  const totalTimeText = dish.total_time ? formatStepDuration(dish.total_time, timeUnits) : "";

  const relatedDishes = isStaple
    ? getRelatedStaples(dish, typedLocale, 3)
    : isDessert
      ? getRelatedDesserts(dish, typedLocale, 3)
      : getRelatedBanchan(dish, typedLocale, 3);

  const relatedStory = dish.related_story
    ? getStoryBySlug(dish.related_story, typedLocale)
    : null;
  const relatedCollections = getCollectionsForDish(dish.slug, typedLocale);

  const banchanArchiveLabel = tNav("banchan");
  const stapleSectionName = locale === "ko" ? "주식" : getSectionInfo("staple", typedLocale).name;
  const dessertSectionName = locale === "ko" ? "후식류" : getSectionInfo("dessert", typedLocale).name;
  const groupBreadItem = `${SITE_URL}/${locale}${groupHref}`;
  const typeBreadItem = `${SITE_URL}/${locale}${typeHref}`;
  const detailBreadItem = `${SITE_URL}/${locale}${baseHref}/${dish.slug}`;

  const visualBreadcrumbs = isStaple
    ? [
        { label: tFooter("home"), href: "/" },
        { label: banchanArchiveLabel, href: "/banchan" },
        { label: stapleSectionName, href: "/staple" },
        { label: groupLabel, href: groupHref },
        { label: typeLabel, href: typeHref },
        { label: displayName },
      ]
    : isDessert
      ? [
          { label: tFooter("home"), href: "/" },
          { label: banchanArchiveLabel, href: "/banchan" },
          { label: dessertSectionName, href: "/dessert" },
          { label: groupLabel, href: groupHref },
          { label: typeLabel, href: typeHref },
          { label: displayName },
        ]
      : [
          { label: tFooter("home"), href: "/" },
          { label: banchanArchiveLabel, href: "/banchan" },
          { label: groupLabel, href: groupHref },
          { label: typeLabel, href: typeHref },
          { label: displayName },
        ];

  const schemaBreadcrumbItems = isStaple
    ? [
        { name: tFooter("home"), url: `${SITE_URL}/${locale}` },
        { name: banchanArchiveLabel, url: `${SITE_URL}/${locale}/banchan` },
        { name: stapleSectionName, url: `${SITE_URL}/${locale}/staple` },
        { name: groupLabel, url: groupBreadItem },
        { name: typeLabel, url: typeBreadItem },
        { name: displayName, url: detailBreadItem },
      ]
    : isDessert
      ? [
          { name: tFooter("home"), url: `${SITE_URL}/${locale}` },
          { name: banchanArchiveLabel, url: `${SITE_URL}/${locale}/banchan` },
          { name: dessertSectionName, url: `${SITE_URL}/${locale}/dessert` },
          { name: groupLabel, url: groupBreadItem },
          { name: typeLabel, url: typeBreadItem },
          { name: displayName, url: detailBreadItem },
        ]
      : [
          { name: tFooter("home"), url: `${SITE_URL}/${locale}` },
          { name: banchanArchiveLabel, url: `${SITE_URL}/${locale}/banchan` },
          { name: groupLabel, url: groupBreadItem },
          { name: typeLabel, url: typeBreadItem },
          { name: displayName, url: detailBreadItem },
        ];

  return (
    <>
      <Header />

      <main className="flex-grow pt-24 pb-20 bg-slate-950 text-slate-100 min-h-screen relative overflow-hidden">
        <div className="absolute top-20 left-10 w-[500px] h-[500px] bg-red-950/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-40 right-10 w-[400px] h-[400px] bg-blue-950/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-20 left-1/3 w-[300px] h-[300px] bg-amber-950/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="container mx-auto px-4 max-w-5xl relative z-10">
          <ArchiveBreadcrumb items={visualBreadcrumbs} className="mb-4" />
          <Link
            href={baseHref}
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-amber-400 mb-8 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform" />
            <span>{t("detail.back_to_list")}</span>
          </Link>

          <BanchanDetailHero
            imageUrl={imageUrl}
            imageAlt={imageAlt}
            displayName={displayName}
            subName={dish.alt_names && dish.alt_names.length > 0 ? dish.alt_names.join(", ") : undefined}
            categoryLabel={categoryLabel}
            vegan={dish.is_vegan || false}
            veganLabel={t("detail.vegan")}
            vegetarian={dish.is_vegetarian || false}
            vegetarianLabel={t("detail.vegetarian")}
            glutenFree={dish.is_gluten_free || false}
            glutenFreeLabel={t("detail.gluten_free")}
            halalPossible={dish.is_halal_possible || false}
            halalLabel={t("detail.halal_possible")}
            halalTooltip={t("detail.halal_tooltip")}
            spicyLevel={showSpicy ? dish.spicy_level : undefined}
            spicyLabel={t("detail.spicy")}
            spicyString={spicyString}
            locale={locale}
            imageCredit={dish.image_credit}
            imageLicense={dish.image_license}
            imageSourceUrl={dish.image_source_url}
            totalTimeLabel={t("detail.total_time_label")}
            totalTimeText={totalTimeText}
            yieldText={dish.yield_description?.trim() || undefined}
          />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-16">
            <div className="md:col-span-5 space-y-6">
              <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg" open>
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <h2 className="text-lg font-bold text-amber-400 group-hover:text-amber-300 transition-colors">{t("detail.ingredients")}</h2>
                  </div>
                  <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-amber-400 group-open:text-slate-950 group-open:border-amber-400 transition-colors">
                    <span className="group-open:hidden">열기</span>
                    <span className="hidden group-open:inline">닫기</span>
                  </div>
                </summary>
                <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                  <ul className="text-sm text-slate-300 leading-relaxed font-medium pt-2 space-y-2 list-disc list-inside">
                    {dish.ingredients && dish.ingredients.length > 0 ? (
                      dish.ingredients.map((ing, idx) => (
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

              {dish.tips && dish.tips.length > 0 && (
                <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg">
                  <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-amber-950/50 text-amber-400 group-hover:text-amber-300 transition-colors">
                        <Lightbulb size={20} />
                      </div>
                      <h2 className="text-lg font-bold text-slate-200 group-hover:text-white transition-colors">{t("detail.tips")}</h2>
                    </div>
                    <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-amber-400 group-open:text-slate-950 group-open:border-amber-400 transition-colors">
                      <span className="group-open:hidden">열기</span>
                      <span className="hidden group-open:inline">닫기</span>
                    </div>
                  </summary>
                  <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                    <ul className="text-sm text-slate-300 leading-relaxed font-medium pt-2 space-y-2 list-disc list-inside">
                      {dish.tips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                </details>
              )}
            </div>

            <div className="md:col-span-7 space-y-6">
              <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg" open>
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-950/50 text-emerald-400 group-hover:text-emerald-300 transition-colors">
                      <BookOpen size={20} />
                    </div>
                    <h2 className="text-lg font-bold text-slate-200 group-hover:text-white transition-colors">{t("detail.cooking_summary")}</h2>
                  </div>
                  <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-emerald-400 group-open:text-slate-950 group-open:border-emerald-400 transition-colors">
                    <span className="group-open:hidden">열기</span>
                    <span className="hidden group-open:inline">닫기</span>
                  </div>
                </summary>
                <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                  <ol className="text-sm text-slate-300 leading-relaxed pt-2 space-y-4 list-decimal list-inside">
                    {dish.instructions && dish.instructions.length > 0 ? (
                      dish.instructions.map((step, idx) => (
                        <li key={idx} className="pl-2">
                          {step.name && <span className="font-bold text-emerald-400 mr-2">[{step.name}]</span>}
                          <span>{step.text}</span>
                          {step.duration && (
                            <span className="text-xs text-slate-400 ml-2">
                              ({formatStepDuration(step.duration, timeUnits)})
                            </span>
                          )}
                        </li>
                      ))
                    ) : (
                      <p className="text-slate-400 text-sm">조리법 정보가 없습니다.</p>
                    )}
                  </ol>
                </div>
              </details>

              <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg">
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-950/50 text-blue-400 group-hover:text-blue-300 transition-colors">
                      <ListPlus size={20} />
                    </div>
                    <h2 className="text-lg font-bold text-slate-200 group-hover:text-white transition-colors">응용 조리법</h2>
                  </div>
                  <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-blue-400 group-open:text-slate-950 group-open:border-blue-400 transition-colors">
                    <span className="group-open:hidden">열기</span>
                    <span className="hidden group-open:inline">닫기</span>
                  </div>
                </summary>
                <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                  <ul className="text-sm text-slate-300 leading-relaxed pt-2 space-y-2 list-disc list-inside">
                    {dish.modified_recipe && dish.modified_recipe.length > 0 ? (
                      dish.modified_recipe.map((mod, idx) => (
                        <li key={idx}>{mod}</li>
                      ))
                    ) : (
                      <p className="text-slate-400 text-sm">응용 조리법 준비 중입니다.</p>
                    )}
                  </ul>
                </div>
              </details>

              <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg">
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-indigo-950/50 text-indigo-400 group-hover:text-indigo-300 transition-colors">
                      <BookOpen size={20} />
                    </div>
                    <h3 className="text-base font-bold text-slate-200 group-hover:text-white transition-colors">{t("detail.cultural_note")}</h3>
                  </div>
                  <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-indigo-400 group-open:text-slate-950 group-open:border-indigo-400 transition-colors">
                    <span className="group-open:hidden">열기</span>
                    <span className="hidden group-open:inline">닫기</span>
                  </div>
                </summary>
                <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                  <div className="text-sm text-slate-300 leading-relaxed font-light mt-2 prose prose-invert prose-p:text-slate-300 prose-headings:text-slate-200">
                    {storyText ? (
                      <SimpleMarkdown text={storyText} />
                    ) : (
                      <p className="text-slate-400 text-sm">상세 스토리를 준비 중입니다.</p>
                    )}
                  </div>
                </div>
              </details>

              {relatedStory && (
                <div className="border border-indigo-500/30 bg-indigo-950/20 rounded-2xl p-5 shadow-lg">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase tracking-wider mb-2">
                    <BookOpen size={15} />
                    <span>이 음식의 이야기 읽기</span>
                  </div>
                  <Link href={`/story/${relatedStory.slug}`} className="group block">
                    <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors mb-1.5">
                      {relatedStory.title}
                    </h3>
                    {relatedStory.description && (
                      <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">
                        {relatedStory.description}
                      </p>
                    )}
                  </Link>
                </div>
              )}

              {typeFirstPara && typeHref && (
                <div className="border border-emerald-500/30 bg-emerald-950/10 rounded-2xl p-5 shadow-lg">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                      {typeLabel}
                    </span>
                    <Link
                      href={typeHref}
                      className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap"
                    >
                      더 보기 →
                    </Link>
                  </div>
                  <div className="text-sm text-slate-300 leading-relaxed font-light">
                    <SimpleMarkdown text={typeFirstPara} />
                  </div>
                </div>
              )}

              {relatedCollections.map((col) => (
                <Link
                  key={col.slug}
                  href={`/hot/${col.slug}`}
                  className="group flex items-center justify-between border border-amber-500/30 bg-amber-950/20 hover:border-amber-400/50 rounded-2xl p-5 shadow-lg transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-amber-300 uppercase tracking-wider mb-1">
                      에디터 큐레이션
                    </div>
                    <div className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
                      {col.slug === "dongji" ? "동지 상차림 모아 보기" : col.title}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-amber-400 group-hover:translate-x-1 transition-transform">→</span>
                </Link>
              ))}

              {(backRefsData as Record<string, { title: string; url: string; type: string }[]>)[dish.slug] &&
                (backRefsData as Record<string, { title: string; url: string; type: string }[]>)[dish.slug].filter(r => r.url.startsWith(`/${locale}/`)).length > 0 && (
                <details className="group border border-slate-800 bg-slate-900/40 rounded-2xl overflow-hidden open:bg-slate-900/60 transition-colors shadow-lg">
                  <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-pink-950/50 text-pink-400 group-hover:text-pink-300 transition-colors">
                        <BookOpen size={20} />
                      </div>
                      <h3 className="text-base font-bold text-slate-200 group-hover:text-white transition-colors">
                        {isStaple ? "이 음식이 언급된 글" : "이 반찬이 언급된 글"}
                      </h3>
                    </div>
                    <div className="text-slate-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 group-open:bg-pink-400 group-open:text-slate-950 group-open:border-pink-400 transition-colors">
                      <span className="group-open:hidden">열기</span>
                      <span className="hidden group-open:inline">닫기</span>
                    </div>
                  </summary>
                  <div className="p-5 pt-0 border-t border-slate-800/50 mt-2">
                    <ul className="text-sm text-slate-300 leading-relaxed pt-2 space-y-2 list-disc list-inside">
                      {(backRefsData as Record<string, { title: string; url: string; type: string }[]>)[dish.slug]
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

          {dish.refs && dish.refs.length > 0 && (
            <div className="mb-12">
              <ReferencesBlock locale={locale} refIds={dish.refs} />
            </div>
          )}

          {relatedDishes.length > 0 && (
            <div className="border-t border-slate-900 pt-12">
              <h2 className="text-2xl font-black text-white mb-8 text-center md:text-left">
                {t("detail.related_banchan")}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {relatedDishes.map((item) => (
                  <BanchanCard
                    key={item.slug}
                    banchan={item}
                    locale={locale}
                    categoryLabel={`${getFoodGroupLabel(item.food_type.substring(0, 1), typedLocale)} › ${getFoodTypeLabel(item.food_type, typedLocale)}`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              ...buildBreadcrumbListSchema(schemaBreadcrumbItems),
            })
          }}
        />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getRecipeSchema({ banchan: dish, locale: typedLocale }))
          }}
        />
      </main>

      <Footer />
    </>
  );
}
