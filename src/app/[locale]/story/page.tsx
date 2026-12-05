import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SeasonalThemeBanner from "@/components/SeasonalThemeBanner";
import { getPublishedStories, getPlannedStories } from "@/lib/stories";
import StoryClient from "@/components/StoryClient";
import type { Locale } from "@/types/banchan-v2";

type Props = {
  params: { locale: string };
};

export async function generateMetadata({ params: { locale } }: Props) {
  const t = await getTranslations({ locale, namespace: "story" });
  const published = getPublishedStories(locale as Locale);

  return {
    title: `${t("title")} | K-BanChan`,
    description: t("subtitle"),
    ...(published.length === 0 ? { robots: { index: false, follow: true } } : {}),
    alternates: {
      canonical: `${SITE_URL}/${locale}/story`,
    },
  };
}

export default async function StoryPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "story" });
  const typedLocale = locale as Locale;
  const publishedStories = getPublishedStories(typedLocale);
  const plannedStories = getPlannedStories(typedLocale);

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/${locale}` },
          { "@type": "ListItem", position: 2, name: t("title"), item: `${SITE_URL}/${locale}/story` },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}/${locale}/story#collection`,
        name: t("title"),
        description: t("subtitle"),
        url: `${SITE_URL}/${locale}/story`,
        inLanguage: locale,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: publishedStories.length,
          itemListElement: publishedStories.map((s, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: s.title,
            url: `${SITE_URL}/${locale}/story/${s.slug}`,
          })),
        },
      },
    ],
  };

  return (
    <>
      <Header />
      <main className="flex-grow pt-8 pb-16 bg-slate-950 text-slate-100 min-h-screen relative overflow-hidden">
        <div className="w-full max-w-5xl mx-auto px-4 mb-8 relative z-20">
          <SeasonalThemeBanner locale={locale} />
        </div>

        <div className="absolute top-10 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="container mx-auto px-4 max-w-5xl relative z-10 pt-4">
          <StoryClient
            publishedStories={publishedStories}
            plannedStories={plannedStories}
            title={t("title")}
            subtitle={t("subtitle")}
          />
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
