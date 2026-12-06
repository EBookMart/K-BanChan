import React from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { DessertGroupView, buildDessertGroupMetadata } from "@/components/dessert/DessertGroupView";

type Props = { params: { locale: string } };

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  return buildDessertGroupMetadata(locale, "K");
}

export default async function DessertHangwaPage({ params: { locale } }: Props) {
  setRequestLocale(locale);
  return <DessertGroupView locale={locale} groupCode="K" />;
}
