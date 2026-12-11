import React from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SimpleMarkdown from "@/components/SimpleMarkdown";
import BanchanCard from "@/components/BanchanCard";
import ReferencesBlock from "@/components/basic-cooking/ReferencesBlock";
import { getPublishedStories, getStoryBySlug, getLinkedStoryBody } from "@/lib/stories";
import { getCollectionsForStory } from "@/lib/collections";
import { stripDuplicateLeadingHeading, stripMarkdownLinks } from "@/lib/markdown-utils";
import { getDishBySlug, getFoodGroupLabel, getFoodTypeLabel, type LocalizedBanchan } from "@/lib/banchan-v2";
import {
  getIngredientBySlugAnySection,
  getSectionLabel,
  type LocalizedIngredient,
} from "@/lib/ingredients-v2";
import type { Locale } from "@/types/banchan-v2";
import { BookOpen, Clock, ArrowLeft, Sprout } from "lucide-react";
import { Link } from "@/i18n/routing";

type Props = {
  params: { locale: string; slug: string };
};

export const dynamicParams = false;

export function generateStaticParams() {
  const paths: { locale: string; slug: string }[] = [];
  routing.locales.forEach((locale) => {
    const published = getPublishedStories(locale as Locale);
    published.forEach((s) => {
      paths.push({ locale, slug: s.slug });
    });
  });
  return paths;
}

export async function generateMetadata({ params: { locale, slug } }: Props) {
  const story = getStoryBySlug(slug, locale as Locale);
  if (!story) return {};

  const title = `${story.title} | K-BanChan`;
  return {
    title,
    description: story.description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/story/${slug}`,
    },
    openGraph: {
      title,
      description: story.description,
      url: `${SITE_URL}/${locale}/story/${slug}`,
      images: [{ url: `${SITE_URL}/logos/kbanchan-logo.png`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: story.description,
      images: [`${SITE_URL}/logos/kbanchan-logo.png`],
    },
  };
}

export default async function StoryDetailPage({ params: { locale, slug } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  const story = getStoryBySlug(slug, typedLocale);
  if (!story) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "story" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const isRtl = locale === "ar";
  const linkedBody = stripDuplicateLeadingHeading(
    getLinkedStoryBody(slug, typedLocale),
    story.title
  );

  const relatedDishes: LocalizedBanchan[] = story.related_dishes
    .map((dishSlug) => getDishBySlug(dishSlug, typedLocale))
    .filter((d): d is LocalizedBanchan => Boolean(d));

  const relatedIngredients: LocalizedIngredient[] = story.related_ingredients
    .map((ingSlug) => getIngredientBySlugAnySection(ingSlug, typedLocale, { publishedOnly: true }))
    .filter((ing): ing is LocalizedIngredient => Boolean(ing));

  const RELATED_INGREDIENTS_LABEL: Record<Locale, string> = {
    ko: "관련 식재료",
    en: "Related Ingredients",
    ja: "関連食材",
    zh: "相关食材",
    es: "Ingredientes relacionados",
    fr: "Ingrédients associés",
    ar: "المكونات ذات الصلة",
    ru: "Связанные ингредиенты",
  };
  const RELATED_DISHES_LABEL: Record<Locale, string> = {
    ko: "관련 요리 레시피",
    en: "Related Dish Recipes",
    ja: "関連料理レシピ",
    zh: "相关料理食谱",
    es: "Recetas relacionadas",
    fr: "Recettes associées",
    ar: "وصفات ذات صلة",
    ru: "Связанные рецепты",
  };

  const storyUrl = `${SITE_URL}/${locale}/story/${slug}`;

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/${locale}` },
          { "@type": "ListItem", position: 2, name: tNav("story"), item: `${SITE_URL}/${locale}/story` },
          { "@type": "ListItem", position: 3, name: story.title, item: storyUrl },
        ],
      },
      {
        "@type": "Article",
        "@id": `${storyUrl}#article`,
        headline: stripMarkdownLinks(story.title),
        description: stripMarkdownLinks(story.description),
        inLanguage: locale,
        author: {
          "@type": "Organization",
          name: story.author || "K-BanChan 편집부",
        },
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
        isPartOf: {
          "@id": `${SITE_URL}/#website`,
        },
        mainEntityOfPage: storyUrl,
        datePublished: story.published_date || "2026-12-05",
        ...(story.modified_date ? { dateModified: story.modified_date } : {}),
        ...(story.refs.length > 0
          ? { citation: story.refs.map((code) => `${storyUrl}#ref-${code}`) }
          : {}),
        ...(relatedDishes.length > 0
          ? {
              about: relatedDishes.map((d) => ({
                "@id": `${SITE_URL}/${locale}/${d.course === "staple" ? "staple" : "banchan"}/${d.slug}#recipe`,
              })),
            }
          : {}),
      },
    ],
  };

  return (
    <>
      <Header />
      <main
        className="flex-grow pt-8 pb-20 bg-slate-950 text-slate-100 min-h-screen relative overflow-hidden"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-20 right-1/4 w-72 h-72 bg-violet-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="container mx-auto px-4 max-w-3xl relative z-10">
          <div className="mb-8">
            <Link
              href="/story"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-400 transition-colors text-sm font-medium group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              {t("back_to_list")}
            </Link>
          </div>

          <header className="mb-10 border-b border-slate-800 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-5">
              <BookOpen className="w-3.5 h-3.5" />
              {t("title")}
            </div>
            <h1 className="text-2xl md:text-4xl font-black text-white leading-snug mb-4 tracking-tight">
              {story.title}
            </h1>
            {story.description && (
              <p className="text-base md:text-lg text-slate-400 font-medium mb-6 leading-relaxed">
                {story.description}
              </p>
            )}
            <div className="flex items-center gap-3 text-slate-400 text-sm">
              <span className="font-semibold text-slate-400">{story.author}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {story.published_date || "2026-12-05"}
              </span>
            </div>
          </header>

          <article className="mb-14">
            <SimpleMarkdown text={linkedBody} />
          </article>

          {story.refs.length > 0 && (
            <div className="mb-14">
              <ReferencesBlock locale={locale} refIds={story.refs} />
            </div>
          )}

          {relatedIngredients.length > 0 && (
            <section className="border-t border-slate-800 pt-10 mb-10">
              <h2 className="text-xl font-black text-white mb-5 flex items-center gap-2">
                <Sprout className="w-5 h-5 text-emerald-400" />
                <span>{RELATED_INGREDIENTS_LABEL[typedLocale] || RELATED_INGREDIENTS_LABEL.en}</span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {relatedIngredients.map((ing) => (
                  <Link
                    key={ing.slug}
                    href={`/ingredients/${ing.section}/${ing.slug}`}
                    className="group rounded-xl border border-slate-800 bg-slate-900/50 hover:border-emerald-500/50 px-4 py-3 transition-colors"
                  >
                    <div className="text-xs text-slate-400 mb-0.5">
                      {getSectionLabel(ing.section, typedLocale)}
                    </div>
                    <div className="font-bold text-emerald-300 group-hover:text-emerald-200 transition-colors">
                      {ing.name}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {relatedDishes.length > 0 && (
            <section className="border-t border-slate-800 pt-10">
              <h2 className="text-xl font-black text-white mb-6">
                {RELATED_DISHES_LABEL[typedLocale] || RELATED_DISHES_LABEL.en}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {relatedDishes.map((dish) => (
                  <BanchanCard
                    key={dish.slug}
                    banchan={dish}
                    locale={locale}
                    categoryLabel={`${getFoodGroupLabel(dish.food_type.substring(0, 1), typedLocale)} › ${getFoodTypeLabel(dish.food_type, typedLocale)}`}
                  />
                ))}
              </div>
            </section>
          )}

          {getCollectionsForStory(story.slug, typedLocale).map((col) => (
            <section key={col.slug} className="mt-10 border-t border-slate-800 pt-8">
              <Link
                href={`/hot/${col.slug}`}
                className="group flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-950/20 hover:border-amber-400/50 p-5 transition-colors"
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
            </section>
          ))}
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      </main>
      <Footer />
    </>
  );
}
