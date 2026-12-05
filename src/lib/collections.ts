import collectionsRaw from "../../data/generated/collections.json";
import collectionsLinkedRaw from "../../data/generated/collections_linked.json";
import type { Locale } from "@/types/banchan-v2";

export interface CollectionFaq {
  question: string;
  answer: string;
}

export interface CollectionTranslation {
  title: string;
  description: string;
  body?: string;
  faqs?: CollectionFaq[];
  extraNotes?: string[];
  keywords?: string[];
}

export interface CollectionItem {
  id: string;
  slug: string;
  status: "planned" | "published";
  is_published: boolean;
  season?: string;
  months?: string;
  feature_from?: string;
  feature_to?: string;
  published_date?: string;
  modified_date?: string;
  items?: string[];
  stories?: string[];
  refs?: string[];
  author?: string;
  translations: Partial<Record<Locale, CollectionTranslation>>;
}

export interface LocalizedCollection {
  id: string;
  slug: string;
  status: "planned" | "published";
  is_published: boolean;
  season?: string;
  months?: string;
  feature_from?: string;
  feature_to?: string;
  published_date?: string;
  modified_date?: string;
  items: string[];
  stories: string[];
  refs: string[];
  author: string;
  title: string;
  description: string;
  body: string;
  faqs: CollectionFaq[];
  extraNotes: string[];
  keywords: string[];
}

const allCollections = collectionsRaw as unknown as CollectionItem[];
const linkedMap = collectionsLinkedRaw as Record<
  string,
  Record<string, { body?: string; faqs?: CollectionFaq[] }>
>;

function isAvailableCollection(item: CollectionItem, locale: Locale, strictProd = false): boolean {
  if (item.status !== "published") return false;
  const allowDev = !strictProd && process.env.NODE_ENV === "development";
  if (!item.is_published && !allowDev) return false;
  const tr = item.translations?.[locale];
  return Boolean(tr && tr.title?.trim() && tr.body?.trim());
}

function toLocalized(item: CollectionItem, locale: Locale): LocalizedCollection {
  const tr = item.translations?.[locale] || item.translations?.ko || { title: "", description: "" };
  const linked = linkedMap?.[item.slug]?.[locale];
  return {
    id: item.id,
    slug: item.slug,
    status: item.status,
    is_published: item.is_published,
    season: item.season,
    months: item.months,
    feature_from: item.feature_from,
    feature_to: item.feature_to,
    published_date: item.published_date,
    modified_date: item.modified_date,
    items: item.items || [],
    stories: item.stories || [],
    refs: item.refs || [],
    author: item.author || "K-BanChan 편집부",
    title: tr.title || "",
    description: tr.description || "",
    body: linked?.body || tr.body || "",
    faqs: linked?.faqs || tr.faqs || [],
    extraNotes: tr.extraNotes || [],
    keywords: tr.keywords || [],
  };
}

export function getAllCollections(locale: Locale, strictProd = false): LocalizedCollection[] {
  return allCollections
    .filter((item) => isAvailableCollection(item, locale, strictProd))
    .map((item) => toLocalized(item, locale));
}

export function getCollectionBySlug(
  slug: string,
  locale: Locale,
  strictProd = false
): LocalizedCollection | null {
  const found = allCollections.find((item) => item.slug === slug);
  if (!found || !isAvailableCollection(found, locale, strictProd)) return null;
  return toLocalized(found, locale);
}

export function getCollectionsForDish(
  dishSlug: string,
  locale: Locale,
  strictProd = false
): LocalizedCollection[] {
  return getAllCollections(locale, strictProd).filter((col) => col.items.includes(dishSlug));
}

export function getCollectionsForStory(
  storySlug: string,
  locale: Locale,
  strictProd = false
): LocalizedCollection[] {
  return getAllCollections(locale, strictProd).filter((col) => col.stories.includes(storySlug));
}

export function isMonthDayInRange(mmdd: string, from: string, to: string): boolean {
  if (!mmdd || !from || !to) return false;
  if (from <= to) {
    return mmdd >= from && mmdd <= to;
  }
  // Year-wrap range (e.g., 12-01 ~ 02-29)
  return mmdd >= from || mmdd <= to;
}
