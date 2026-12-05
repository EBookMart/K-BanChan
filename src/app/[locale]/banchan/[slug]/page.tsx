import React from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import {
  getAllBanchan,
  getBanchanBySlug,
  getVerifiedImageUrl,
  getBanchanMetaDescription,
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
  const description =
    getBanchanMetaDescription(banchan) ||
    `Learn how to make ${name}, featuring ${mainIng}. Authentic Korean side dish recipe.`;

  const verifiedImage = getVerifiedImageUrl(banchan);

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/banchan/${slug}`,
    },
    openGraph: {
      title,
      description,
      ...(verifiedImage ? { images: [`${SITE_URL}${verifiedImage}`] } : {}),
    },
  };
}

export default async function BanchanDetailPage({ params: { locale, slug } }: Props) {
  setRequestLocale(locale);
  const banchan = getBanchanBySlug(slug, locale as Locale);

  if (!banchan) {
    notFound();
  }

  return <DishDetailView dish={banchan} locale={locale} />;
}
