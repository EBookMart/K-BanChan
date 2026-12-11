import storiesRaw from "../../data/generated/stories.json";
import storiesLinkedRaw from "../../data/generated/stories_linked.json";
import type { Locale } from "@/types/banchan-v2";

export interface StoryTranslation {
  title: string;
  description: string;
  body?: string;
  keywords?: string[];
}

export interface StoryItem {
  id: string;
  slug: string;
  status: "planned" | "published";
  is_published: boolean;
  published_date?: string;
  modified_date?: string;
  related_dishes?: string[];
  related_ingredients?: string[];
  refs?: string[];
  author?: string;
  translations: Partial<Record<Locale, StoryTranslation>>;
}

export interface LocalizedStory {
  id: string;
  slug: string;
  status: "planned" | "published";
  is_published: boolean;
  published_date?: string;
  modified_date?: string;
  related_dishes: string[];
  related_ingredients: string[];
  refs: string[];
  author: string;
  title: string;
  description: string;
  body: string;
  keywords: string[];
}

const allStories = storiesRaw as unknown as StoryItem[];
const linkedMap = storiesLinkedRaw as Record<string, Record<string, string>>;

function isAvailableStory(item: StoryItem, locale: Locale, strictProd = false): boolean {
  if (item.status !== "published") return false;
  const allowDev = !strictProd && process.env.NODE_ENV === "development";
  if (!item.is_published && !allowDev) return false;
  const tr = item.translations?.[locale];
  return Boolean(tr && tr.title?.trim() && tr.body?.trim());
}

function toLocalized(item: StoryItem, locale: Locale): LocalizedStory {
  const tr = item.translations?.[locale] || item.translations?.ko || { title: "", description: "" };
  return {
    id: item.id,
    slug: item.slug,
    status: item.status,
    is_published: item.is_published,
    published_date: item.published_date,
    modified_date: item.modified_date,
    related_dishes: item.related_dishes || [],
    related_ingredients: item.related_ingredients || [],
    refs: item.refs || [],
    author: item.author || "K-BanChan 편집부",
    title: tr.title || "",
    description: tr.description || "",
    body: tr.body || "",
    keywords: tr.keywords || [],
  };
}

export function getPublishedStories(locale: Locale, strictProd = false): LocalizedStory[] {
  return allStories
    .filter((item) => isAvailableStory(item, locale, strictProd))
    .map((item) => toLocalized(item, locale));
}

export function getPlannedStories(locale: Locale): LocalizedStory[] {
  return allStories
    .filter((item) => item.status === "planned")
    .map((item) => {
      const tr = item.translations?.[locale] || item.translations?.en || item.translations?.ko || { title: "", description: "" };
      return {
        ...toLocalized(item, locale),
        status: "planned",
        title: tr.title || item.slug,
        description: tr.description || "",
      };
    });
}

export function getStoryBySlug(slug: string, locale: Locale, strictProd = false): LocalizedStory | null {
  const item = allStories.find((s) => s.slug === slug);
  if (!item || !isAvailableStory(item, locale, strictProd)) return null;
  return toLocalized(item, locale);
}

export function getLinkedStoryBody(slug: string, locale: Locale): string {
  const linked = linkedMap[slug]?.[locale];
  if (linked) return linked;
  const item = allStories.find((s) => s.slug === slug);
  return item?.translations?.[locale]?.body || "";
}
