import React from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import {
  getAllDesserts,
  getBanchanMetaDescription,
  getDessertBySlug,
  getVerifiedImageUrl,
} from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";
import { SITE_URL } from "@/lib/site";
import DishDetailView from "@/components/dish/DishDetailView";

type Props = {
  params: { locale: string; slug: string };
};

export const dynamicParams = false;

export function generateStaticParams() {
  const paths: { locale: string; slug: string }[] = [];
  routing.locales.forEach((locale) => {
    const desserts = getAllDesserts(locale as Locale);
    desserts.forEach((item) => {
      paths.push({
        locale,
        slug: item.slug,
      });
    });
  });
  return paths;
}

export async function generateMetadata({ params: { locale, slug } }: Props) {
  const dessert = getDessertBySlug(slug, locale as Locale);
  if (!dessert) return {};

  const name = dessert.name;
  const title =
    locale === "ko"
      ? `${name} 만드는 법과 유래 | K-BanChan`
      : `${name} | K-BanChan Recipe`;
  const mainIng =
    dessert.ingredients && dessert.ingredients.length > 0 ? dessert.ingredients[0] : "Various ingredients";
  const description =
    getBanchanMetaDescription(dessert) ||
    `Learn how to make ${name}, featuring ${mainIng}. Authentic Korean traditional dessert recipe.`;

  const verifiedImage = getVerifiedImageUrl(dessert);
  const ogImageUrl = verifiedImage
    ? `${SITE_URL}${verifiedImage}`
    : `${SITE_URL}/logos/kbanchan-logo.png`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/dessert/${slug}`,
    },
    openGraph: {
      title,
      description,
      images: [{ url: ogImageUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function DessertDetailPage({ params: { locale, slug } }: Props) {
  setRequestLocale(locale);
  const dessert = getDessertBySlug(slug, locale as Locale);

  if (!dessert) {
    notFound();
  }

  return <DishDetailView dish={dessert} locale={locale} />;
}
