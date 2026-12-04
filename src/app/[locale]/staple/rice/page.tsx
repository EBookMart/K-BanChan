import React from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { StapleGroupView, buildStapleGroupMetadata } from "@/components/staple/StapleGroupView";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  return buildStapleGroupMetadata(locale, "R");
}

export default async function StapleRicePage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  return <StapleGroupView locale={locale} groupCode="R" />;
}
