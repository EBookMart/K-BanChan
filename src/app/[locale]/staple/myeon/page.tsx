import React from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { StapleGroupView, buildStapleGroupMetadata } from "@/components/staple/StapleGroupView";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  return buildStapleGroupMetadata(locale, "M");
}

export default async function StapleMyeonPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  return <StapleGroupView locale={locale} groupCode="M" />;
}
