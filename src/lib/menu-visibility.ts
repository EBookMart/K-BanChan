import banchanLocales from "../../data/generated/banchan_locales.json";
import stapleLocales from "../../data/generated/staple_locales.json";
import collectionLocales from "../../data/generated/collection_locales.json";
import storyLocales from "../../data/generated/story_locales.json";
import { articles } from "@/data/articles";

/**
 * Returns section visibility flags for the given locale based on published content counts.
 */
export function getMenuVisibility(locale: string) {
  return {
    showBanchan: ((banchanLocales as Record<string, number>)[locale] ?? 0) > 0,
    showStaple: ((stapleLocales as Record<string, number>)[locale] ?? 0) > 0,
    showArticles: articles.some((a) => Boolean(a.content?.[locale]?.trim())),
    showHot: ((collectionLocales as Record<string, number>)[locale] ?? 0) > 0,
    showStory: ((storyLocales as Record<string, number>)[locale] ?? 0) > 0,
  };
}
