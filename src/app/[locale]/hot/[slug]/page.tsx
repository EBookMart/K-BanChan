import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link, routing } from "@/i18n/routing";
import { getCurationBySlug, getBanchansForCuration, getAllCurations } from "@/data/hot-curations";
import {
  getBanchanBySlug,
  getStapleBySlug,
  getFoodGroupLabel,
  getFoodTypeLabel,
  type LocalizedBanchan,
} from "@/lib/banchan-v2";
import { getAllCollections, getCollectionBySlug } from "@/lib/collections";
import { stripDuplicateLeadingHeading, stripMarkdownLinks } from "@/lib/markdown-utils";
import { getStoryBySlug } from "@/lib/stories";
import { getTranslations, setRequestLocale } from "next-intl/server";
import BanchanCard from "@/components/BanchanCard";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SimpleMarkdown from "@/components/SimpleMarkdown";
import ReferencesBlock from "@/components/basic-cooking/ReferencesBlock";
import { ArrowLeft, BookOpen, Flame, HelpCircle, Sparkles } from "lucide-react";
import { getCollectionPageSchema } from "@/lib/schema/collectionPage";
import { generatePhilosophyConcept } from "@/lib/schema/articles";
import { getAllArticles } from "@/data/articles";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";

interface Props {
  params: {
    locale: string;
    slug: string;
  };
}

export async function generateStaticParams() {
  const curations = getAllCurations();
  const params: { locale: string; slug: string }[] = [];

  routing.locales.forEach((locale) => {
    curations.forEach((curation) => {
      params.push({
        locale,
        slug: curation.slug,
      });
    });

    getAllCollections(locale as Locale, true).forEach((col) => {
      params.push({
        locale,
        slug: col.slug,
      });
    });
  });

  return params;
}

export async function generateMetadata({ params: { locale, slug } }: Props): Promise<Metadata> {
  const curation = getCurationBySlug(slug);
  if (curation) {
    const title = curation.title[locale] || curation.title["en"];
    const description = curation.description[locale] || curation.description["en"];
    return {
      title: `${title} | K-BanChan`,
      description,
      alternates: {
        canonical: `${SITE_URL}/${locale}/hot/${slug}`,
      },
      openGraph: {
        title: `${title} | K-BanChan`,
        description,
        url: `${SITE_URL}/${locale}/hot/${slug}`,
        images: [{ url: "/logos/kbanchan-logo.png", width: 1200, height: 630 }],
      },
    };
  }

  const collection = getCollectionBySlug(slug, locale as Locale);
  if (collection) {
    const title = `${collection.title} | K-BanChan`;
    const description = collection.description;
    return {
      title,
      description,
      ...(collection.keywords.length > 0 ? { keywords: collection.keywords } : {}),
      alternates: {
        canonical: `${SITE_URL}/${locale}/hot/${slug}`,
      },
      openGraph: {
        title,
        description,
        url: `${SITE_URL}/${locale}/hot/${slug}`,
        images: [{ url: "/logos/kbanchan-logo.png", width: 1200, height: 630 }],
      },
    };
  }

  return {};
}

export default async function HotCurationDetailPage({ params: { locale, slug } }: Props) {
  setRequestLocale(locale);
  const typedLocale = locale as Locale;
  const curation = getCurationBySlug(slug);

  if (!curation) {
    const collection = getCollectionBySlug(slug, typedLocale);
    if (!collection) {
      notFound();
    }

    const t = await getTranslations("banchan");
    const dishes = collection.items
      .map((itemSlug) => getStapleBySlug(itemSlug, typedLocale) || getBanchanBySlug(itemSlug, typedLocale))
      .filter((d): d is LocalizedBanchan => Boolean(d));

    const stories = collection.stories
      .map((sSlug) => getStoryBySlug(sSlug, typedLocale))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));

    const pageUrl = `${SITE_URL}/${locale}/hot/${slug}`;
    const itemListElements = dishes.map((d, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url: `${SITE_URL}/${locale}/${d.course === "staple" ? "staple" : "banchan"}/${d.slug}`,
      name: d.name,
    }));

    const collectionSchema = {
      "@type": "CollectionPage",
      "@id": `${pageUrl}#collection`,
      url: pageUrl,
      name: collection.title,
      description: stripMarkdownLinks(collection.description),
      inLanguage: locale,
      ...(collection.published_date ? { datePublished: collection.published_date } : {}),
      ...(collection.modified_date ? { dateModified: collection.modified_date } : {}),
      mainEntity: { "@id": `${pageUrl}#itemlist` },
    };

    const itemListSchema = {
      "@type": "ItemList",
      "@id": `${pageUrl}#itemlist`,
      name: collection.title,
      numberOfItems: itemListElements.length,
      itemListElement: itemListElements,
    };

    const breadcrumbSchema = {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/${locale}` },
        { "@type": "ListItem", position: 2, name: "에디터 큐레이션", item: `${SITE_URL}/${locale}/hot` },
        { "@type": "ListItem", position: 3, name: collection.title, item: pageUrl },
      ],
    };

    const faqSchema =
      collection.faqs.length > 0
        ? {
            "@type": "FAQPage",
            mainEntity: collection.faqs.map((faq) => ({
              "@type": "Question",
              name: stripMarkdownLinks(faq.question),
              acceptedAnswer: {
                "@type": "Answer",
                text: stripMarkdownLinks(faq.answer),
              },
            })),
          }
        : null;

    const cleanBody = stripDuplicateLeadingHeading(collection.body, collection.title);

    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        collectionSchema,
        itemListSchema,
        breadcrumbSchema,
        ...(faqSchema ? [faqSchema] : []),
      ],
    };

    return (
      <>
        <Header />
        <main className="min-h-screen bg-slate-950 text-slate-100 py-16 md:py-24 px-4 relative overflow-hidden">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-amber-500/10 rounded-full blur-[150px] pointer-events-none" />

          <div className="max-w-5xl mx-auto relative z-10">
            <Link
              href="/hot"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-white font-medium text-sm mb-10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t("detail.back_to_list")}</span>
            </Link>

            {/* 1. 소개 본문 */}
            <header className="mb-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Seasonal Curation</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-4 leading-tight">
                {collection.title}
              </h1>
              {collection.description && (
                <p className="text-slate-300 text-base md:text-lg leading-relaxed">
                  {collection.description}
                </p>
              )}
            </header>

            <article className="mb-14">
              <SimpleMarkdown text={cleanBody} />
            </article>

            {/* 2. 요리 카드 */}
            {dishes.length > 0 && (
              <section className="mb-14 border-t border-slate-800 pt-10">
                <h2 className="text-2xl font-black text-white mb-6">추천 상차림 요리</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {dishes.map((dish) => (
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

            {/* 3. 스토리 카드 */}
            {stories.length > 0 && (
              <section className="mb-14 border-t border-slate-800 pt-10">
                <h2 className="text-2xl font-black text-white mb-6">함께 읽는 음식 이야기</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {stories.map((story) => (
                    <Link
                      key={story.slug}
                      href={`/story/${story.slug}`}
                      className="group block rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-6 hover:border-indigo-400/50 transition-colors shadow-lg"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase tracking-wider mb-2">
                        <BookOpen size={15} />
                        <span>스토리 한식</span>
                      </div>
                      <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors mb-2">
                        {story.title}
                      </h3>
                      {story.description && (
                        <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">
                          {story.description}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 4. 자주 묻는 질문 */}
            {collection.faqs.length > 0 && (
              <section className="mb-14 border-t border-slate-800 pt-10">
                <div className="flex items-center gap-2.5 mb-6">
                  <HelpCircle className="w-6 h-6 text-amber-400" />
                  <h2 className="text-2xl font-black text-white">자주 묻는 질문</h2>
                </div>
                <div className="space-y-4">
                  {collection.faqs.map((faq, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6"
                    >
                      <h3 className="text-base md:text-lg font-bold text-amber-300 mb-2">
                        {faq.question}
                      </h3>
                      <div className="text-sm md:text-base text-slate-300 leading-relaxed">
                        <SimpleMarkdown text={faq.answer} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 5. 참고문헌 */}
            {(collection.refs.length > 0 || collection.extraNotes.length > 0) && (
              <section className="border-t border-slate-800 pt-10">
                {collection.refs.length > 0 && (
                  <ReferencesBlock locale={locale} refIds={collection.refs} />
                )}
                {collection.extraNotes.length > 0 && (
                  <ul className="mt-4 space-y-1 text-xs text-slate-400 pl-4 list-disc">
                    {collection.extraNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const banchans = getBanchansForCuration(curation, typedLocale);

  if (banchans.length < 2) {
    notFound();
  }

  const t = await getTranslations("banchan");

  const titleText = curation.title[locale] || curation.title["en"];
  const descText = curation.description[locale] || curation.description["en"];

  let aboutSchema = null;
  let conceptSlug = null;
  if (slug === "vegan-wellness") conceptSlug = "yaksik-dongwon";
  else if (slug === "home-essentials") conceptSlug = "nanum";

  if (conceptSlug) {
    const articles = getAllArticles();
    const art = articles.find((a) => a.slug === conceptSlug);
    if (art) {
      aboutSchema = generatePhilosophyConcept(conceptSlug, art, typedLocale);
    }
  }

  const collectionSchema = getCollectionPageSchema({
    idUrl: `${SITE_URL}/${locale}/hot/${slug}`,
    name: titleText,
    description: descText,
    aboutId: aboutSchema ? aboutSchema["@id"] : undefined,
    items: banchans.map((b) => ({
      url: `${SITE_URL}/${locale}/banchan/${b.slug}`,
      name: b.name,
    })),
  });

  const graph = {
    "@context": "https://schema.org",
    "@graph": [collectionSchema, ...(aboutSchema ? [aboutSchema] : [])],
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-16 md:py-24 px-4 relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
      />
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] opacity-10 rounded-full blur-[150px] pointer-events-none"
        style={{ backgroundColor: curation.colorHex }}
      />

      <div className="max-w-7xl mx-auto relative z-10">
        <Link
          href="/hot"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white font-medium text-sm mb-12 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t("detail.back_to_list")}</span>
        </Link>

        <div className="mb-16">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4"
            style={{
              backgroundColor: `${curation.colorHex}20`,
              border: `1px solid ${curation.colorHex}40`,
              color: curation.colorHex,
            }}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{banchans.length} Premium Curation</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-4">
            {titleText}
          </h1>
          <p className="text-slate-400 text-base md:text-lg max-w-3xl leading-relaxed font-light">
            {descText}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {banchans.map((banchan) => {
            const categoryLabel = `${getFoodGroupLabel(banchan.food_type.substring(0, 1), typedLocale)} › ${getFoodTypeLabel(banchan.food_type, typedLocale)}`;

            return (
              <div key={banchan.slug} className="relative">
                <BanchanCard
                  banchan={banchan}
                  locale={locale}
                  categoryLabel={categoryLabel}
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
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/${locale}` },
                  { "@type": "ListItem", position: 2, name: "Hot", item: `${SITE_URL}/${locale}/hot` },
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: titleText,
                    item: `${SITE_URL}/${locale}/hot/${slug}`,
                  },
                ],
              },
              getCollectionPageSchema({
                idUrl: `${SITE_URL}/${locale}/hot/${slug}`,
                name: titleText,
                description: descText,
                items: banchans.map((b) => ({
                  url: `${SITE_URL}/${locale}/banchan/${b.slug}`,
                  name: b.name,
                })),
              }),
            ],
          }),
        }}
      />
    </main>
  );
}
