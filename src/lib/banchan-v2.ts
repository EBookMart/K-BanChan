import banchanData from "../../data/generated/banchan.json";
import foodTypesData from "../../data/generated/food_types.json";
import foodGroupsData from "../../data/generated/food_groups.json";
import type { Banchan, FoodType, FoodGroup, Locale } from "../types/banchan-v2";

// Cast imported data to their respective types
const banchans = banchanData as unknown as Banchan[];
const foodTypes = foodTypesData as unknown as FoodType[];
const foodGroups = foodGroupsData as unknown as FoodGroup[];

export interface LocalizedBanchan extends Omit<Banchan, 'translations' | 'availableLocales'> {
  name: string;
  alt_names: string[];
  description: string;
  summary: string;
  modified_recipe: string[];
  yield_description: string;
  ingredients: string[];
  instructions: { name?: string; text: string; duration?: string; }[];
  tips: string[];
  keywords: string[];
}

// 1. Helper to flatten the translated fields for a specific locale
function localizeBanchan(b: Banchan, locale: Locale): LocalizedBanchan {
  const trans = b.translations[locale] || {};
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { translations: _translations, availableLocales: _availableLocales, ...rest } = b;
  
  return {
    ...rest,
    name: trans.name || '',
    alt_names: trans.alt_names || [],
    description: trans.description || '',
    summary: trans.summary || '',
    modified_recipe: trans.modified_recipe || [],
    yield_description: trans.yield_description || '',
    ingredients: trans.ingredients || [],
    instructions: trans.instructions || [],
    tips: trans.tips || [],
    keywords: trans.keywords || []
  };
}

// Check if a banchan is published and available in the given locale
export function isAvailableInLocale(item: Banchan, locale: Locale, includeDrafts: boolean = false): boolean {
  if (!item.availableLocales.includes(locale)) {
    return false;
  }
  if (includeDrafts || process.env.NODE_ENV === 'development') {
    return true;
  }
  return item.is_published === true;
}

// Get all banchan available in a specific locale, flattened
export function getAllBanchan(locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

// Get a specific banchan by slug
export function getBanchanBySlug(slug: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan | undefined {
  const item = banchans.find(b => b.slug === slug && isAvailableInLocale(b, locale, includeDrafts));
  return item ? localizeBanchan(item, locale) : undefined;
}

// Get banchan by a specific food type (e.g. UKSC-A1)
export function getBanchanByFoodType(typeCode: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => b.food_type === typeCode && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

// Get banchan by a specific food group (e.g. UKSC-A)
export function getBanchanByFoodGroup(groupCode: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => b.food_type && b.food_type.startsWith(groupCode) && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

// Get the list of all food groups
export function getFoodGroups(locale: Locale): FoodGroup[] {
  return foodGroups.filter(g => g.translations && g.translations[locale] && g.translations[locale].description !== "");
}

// Get the list of all food types, optionally filtered by group
export function getFoodTypes(locale: Locale, groupCode?: string): FoodType[] {
  let types = foodTypes.filter(t => t.translations && t.translations[locale]);
  if (groupCode) {
    types = types.filter(t => t.id.startsWith(groupCode));
  }
  return types;
}

// Get localized food group label
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function getFoodGroupLabel(groupCode: string, _locale: Locale): string {
  const g = foodGroups.find(x => x.id === groupCode);
  if (!g) return groupCode;
  const name = g.group_name || groupCode;
  return name.replace(new RegExp(`^${groupCode}\\s+`), '');
}

// Get localized food type label
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function getFoodTypeLabel(typeCode: string, _locale: Locale): string {
  const t = foodTypes.find(x => x.id === typeCode);
  if (!t) return typeCode;
  const name = t.type_name || typeCode;
  return name.replace(new RegExp(`^${typeCode}\\s+`), '');
}

export function getImageUrl(item: Pick<Banchan, 'image_file'>): string {
  return item.image_file ? `/images/banchan/${item.image_file}` : "/images/placeholder.webp";
}

export function getRelatedBanchan(item: LocalizedBanchan, locale: Locale, limit: number = 3): LocalizedBanchan[] {
  const sameType = getBanchanByFoodType(item.food_type, locale).filter(b => b.id !== item.id);
  return sameType.slice(0, limit);
}

// Get count of available banchan for a specific food type
export function getCountByFoodType(typeCode: string, locale: Locale = 'ko', includeDrafts: boolean = false): number {
  return getBanchanByFoodType(typeCode, locale, includeDrafts).length;
}

// Get count of available banchan for a specific food group
export function getCountByFoodGroup(groupCode: string, locale: Locale = 'ko', includeDrafts: boolean = false): number {
  return getBanchanByFoodGroup(groupCode, locale, includeDrafts).length;
}
