import React from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import {
  getAllStaples,
  getStapleBySlug,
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
    const staples = getAllStaples(locale as Locale);
    staples.forEach((item) => {
      paths.push({
        locale,
        slug: item.slug,
      });
    });
  });
  return paths;
}

export async function generateMetadata({ params: { locale, slug } }: Props) {
  const staple = getStapleBySlug(slug, locale as Locale);
  if (!staple) return {};

  const name = staple.name;
  const title =
    locale === "ko"
      ? `${name} 만드는 법과 유래 | K-BanChan`
      : `${name} | K-BanChan Recipe`;
  const mainIng = staple.ingredients && staple.ingredients.length > 0 ? staple.ingredients[0] : "Various ingredients";
  const description =
    getBanchanMetaDescription(staple) ||
    `Learn how to make ${name}, featuring ${mainIng}. Authentic Korean staple dish recipe.`;

  const verifiedImage = getVerifiedImageUrl(staple);

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/staple/${slug}`,
    },
    openGraph: {
      title,
      description,
      ...(verifiedImage ? { images: [`${SITE_URL}${verifiedImage}`] } : {}),
    },
  };
}

export default async function StapleDetailPage({ params: { locale, slug } }: Props) {
  setRequestLocale(locale);
  const staple = getStapleBySlug(slug, locale as Locale);

  if (!staple) {
    notFound();
  }

  return <DishDetailView dish={staple} locale={locale} />;
}
