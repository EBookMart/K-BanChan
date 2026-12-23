import banchanData from "../../data/generated/banchan_linked.json";
import foodTypesData from "../../data/generated/food_types_linked.json";
import foodGroupsData from "../../data/generated/food_groups.json";
import sectionsData from "../../data/generated/sections.json";
import type { Banchan, FoodType, FoodGroup, SectionInfo, Locale } from "../types/banchan-v2";

// Cast imported data to their respective types
const banchans = banchanData as unknown as Banchan[];
const foodTypes = foodTypesData as unknown as FoodType[];
const foodGroups = foodGroupsData as unknown as FoodGroup[];
const sections = sectionsData as unknown as SectionInfo[];

export const STAPLE_GROUP_SLUGS = {
  rice: "R",
  juk: "J",
  myeon: "M",
} as const;

export const STAPLE_CODE_TO_SLUG: Record<string, keyof typeof STAPLE_GROUP_SLUGS> = {
  R: "rice",
  J: "juk",
  M: "myeon",
};

export const DESSERT_GROUP_SLUGS = {
  tteok: "T",
  hangwa: "K",
  eumcheong: "W",
} as const;

export const DESSERT_CODE_TO_SLUG: Record<string, keyof typeof DESSERT_GROUP_SLUGS> = {
  T: "tteok",
  K: "hangwa",
  W: "eumcheong",
};

function isBanchanCourse(item: Banchan): boolean {
  return !item.course || item.course === "banchan";
}

function isStapleCourse(item: Banchan): boolean {
  return item.course === "staple";
}

function isDessertCourse(item: Banchan): boolean {
  return item.course === "dessert";
}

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
    .filter(b => isBanchanCourse(b) && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

// Get a specific banchan by slug (excludes staple/dessert slugs -> 404 on /banchan/[slug])
export function getBanchanBySlug(slug: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan | undefined {
  const item = banchans.find(b => isBanchanCourse(b) && b.slug === slug && isAvailableInLocale(b, locale, includeDrafts));
  return item ? localizeBanchan(item, locale) : undefined;
}

// Get banchan by a specific food type (e.g. A1, S1) - includes cross-classified items via also_in
export function getBanchanByFoodType(typeCode: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(
      b =>
        isAvailableInLocale(b, locale, includeDrafts) &&
        ((isBanchanCourse(b) && b.food_type === typeCode) || Boolean(b.also_in?.includes(typeCode)))
    )
    .map(b => localizeBanchan(b, locale));
}

// Get banchan by a specific food group (e.g. A, S) - includes cross-classified items via also_in
export function getBanchanByFoodGroup(groupCode: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(
      b =>
        isAvailableInLocale(b, locale, includeDrafts) &&
        ((isBanchanCourse(b) && b.food_type && b.food_type.startsWith(groupCode)) ||
          Boolean(b.also_in?.some(c => c.startsWith(groupCode))))
    )
    .map(b => localizeBanchan(b, locale));
}

// --- Staple (밥·죽·면) helpers ---
export function getAllStaples(locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => isStapleCourse(b) && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

export function getStapleBySlug(slug: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan | undefined {
  const item = banchans.find(b => isStapleCourse(b) && b.slug === slug && isAvailableInLocale(b, locale, includeDrafts));
  return item ? localizeBanchan(item, locale) : undefined;
}

export function getDishBySlug(slug: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan | undefined {
  const item = banchans.find(b => b.slug === slug && isAvailableInLocale(b, locale, includeDrafts));
  return item ? localizeBanchan(item, locale) : undefined;
}

export function getStaplesByFoodType(typeCode: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => isStapleCourse(b) && b.food_type === typeCode && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

export function getStaplesByFoodGroup(groupCode: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => isStapleCourse(b) && b.food_type && b.food_type.startsWith(groupCode) && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

export function getCountByStapleGroup(groupCode: string, locale: Locale): number {
  return getStaplesByFoodGroup(groupCode, locale).length;
}

export function getCountByStapleType(typeCode: string, locale: Locale): number {
  return getStaplesByFoodType(typeCode, locale).length;
}

export function getRelatedStaples(item: LocalizedBanchan, locale: Locale, limit: number = 3): LocalizedBanchan[] {
  const all = getAllStaples(locale);
  const sameType = all.filter(b => b.slug !== item.slug && b.food_type === item.food_type);
  if (sameType.length >= limit) return sameType.slice(0, limit);
  const groupCode = item.food_type ? item.food_type.substring(0, 1) : '';
  const sameGroup = all.filter(b => b.slug !== item.slug && b.food_type !== item.food_type && b.food_type?.startsWith(groupCode));
  return [...sameType, ...sameGroup].slice(0, limit);
}

// --- Dessert (후식류: 떡·한과·음청류) helpers ---
export function getAllDesserts(locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => isDessertCourse(b) && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

export function getDessertBySlug(slug: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan | undefined {
  const item = banchans.find(b => isDessertCourse(b) && b.slug === slug && isAvailableInLocale(b, locale, includeDrafts));
  return item ? localizeBanchan(item, locale) : undefined;
}

export function getDessertsByFoodType(typeCode: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => isDessertCourse(b) && b.food_type === typeCode && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

export function getDessertsByFoodGroup(groupCode: string, locale: Locale, includeDrafts: boolean = false): LocalizedBanchan[] {
  return banchans
    .filter(b => isDessertCourse(b) && b.food_type && b.food_type.startsWith(groupCode) && isAvailableInLocale(b, locale, includeDrafts))
    .map(b => localizeBanchan(b, locale));
}

export function getCountByDessertGroup(groupCode: string, locale: Locale): number {
  return getDessertsByFoodGroup(groupCode, locale).length;
}

export function getCountByDessertType(typeCode: string, locale: Locale): number {
  return getDessertsByFoodType(typeCode, locale).length;
}

export function getRelatedDesserts(item: LocalizedBanchan, locale: Locale, limit: number = 3): LocalizedBanchan[] {
  const all = getAllDesserts(locale);
  const sameType = all.filter(b => b.slug !== item.slug && b.food_type === item.food_type);
  if (sameType.length >= limit) return sameType.slice(0, limit);
  const groupCode = item.food_type ? item.food_type.substring(0, 1) : '';
  const sameGroup = all.filter(b => b.slug !== item.slug && b.food_type !== item.food_type && b.food_type?.startsWith(groupCode));
  return [...sameType, ...sameGroup].slice(0, limit);
}

// Get the list of banchan food groups (A~H, S)
export function getFoodGroups(locale: Locale): FoodGroup[] {
  return foodGroups.filter(
    g => /^[A-HS]$/.test(g.id) && g.translations && g.translations[locale] && g.translations[locale].description !== ""
  );
}

// Get the list of banchan food types (A~H, S)
export function getFoodTypes(locale: Locale, groupCode?: string): FoodType[] {
  let types = foodTypes.filter(t => /^[A-HS]/.test(t.id) && t.translations && t.translations[locale]);
  if (groupCode) {
    types = types.filter(t => t.id.startsWith(groupCode));
  }
  return types;
}

export function getStapleFoodGroups(): FoodGroup[] {
  return foodGroups.filter(g => /^[RJM]$/.test(g.id));
}

export function getStapleFoodTypes(groupCode?: string): FoodType[] {
  let types = foodTypes.filter(t => /^[RJM]/.test(t.id));
  if (groupCode) {
    types = types.filter(t => t.id.startsWith(groupCode));
  }
  return types;
}

export function getDessertFoodGroups(): FoodGroup[] {
  return foodGroups.filter(g => /^[TKW]$/.test(g.id));
}

export function getDessertFoodTypes(groupCode?: string): FoodType[] {
  let types = foodTypes.filter(t => /^[TKW]/.test(t.id));
  if (groupCode) {
    types = types.filter(t => t.id.startsWith(groupCode));
  }
  return types;
}

export function getSectionInfo(sectionId: string, locale: Locale): { name: string; description: string; metaDescription: string } {
  const s = sections.find(x => x.id === sectionId);
  if (!s) return { name: sectionId, description: '', metaDescription: '' };
  const tr = s.translations?.[locale] || s.translations?.ko || s.translations?.en;
  return {
    name: tr?.name || s.translations?.ko?.name || sectionId,
    description: tr?.description || s.translations?.ko?.description || '',
    metaDescription: tr?.meta_description || s.translations?.ko?.meta_description || '',
  };
}

// Get localized food group label
export function getFoodGroupLabel(groupCode: string, locale: Locale): string {
  const g = foodGroups.find(x => x.id === groupCode);
  if (!g) return groupCode;
  return g.translations?.[locale]?.label || g.group_name || groupCode;
}

// Get localized food type label
export function getFoodTypeLabel(typeCode: string, locale: Locale): string {
  const t = foodTypes.find(x => x.id === typeCode);
  if (!t) return typeCode;
  return t.translations?.[locale]?.label || t.type_name || typeCode;
}

export function truncateAtSentenceBoundary(text: string, maxLen: number = 155): string {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean || clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const lastPeriod = Math.max(
    slice.lastIndexOf(". "),
    slice.lastIndexOf("."),
    slice.lastIndexOf("!"),
    slice.lastIndexOf("?")
  );
  if (lastPeriod >= Math.floor(maxLen * 0.4)) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > 0 ? slice.slice(0, lastSpace) : slice).trim();
}

export function getFoodGroupInfo(groupCode: string, locale: Locale): { label: string, description: string, metaDescription: string } {
  const g = foodGroups.find(x => x.id === groupCode);
  if (!g) return { label: groupCode, description: '', metaDescription: '' };
  
  const trans = g.translations?.[locale] || g.translations?.['en'] || {};
  const label = g.translations?.[locale]?.label || g.group_name || groupCode;
  return {
    label,
    description: trans.description || '',
    metaDescription: g.translations?.[locale]?.meta_description || ''
  };
}

export function getFoodTypeInfo(typeCode: string, locale: Locale): { label: string, nameRoman: string, criteria: string, examples: string, description: string, metaDescription: string } {
  const t = foodTypes.find(x => x.id === typeCode);
  if (!t) return { label: typeCode, nameRoman: '', criteria: '', examples: '', description: '', metaDescription: '' };
  
  const trans = t.translations?.[locale];
  const fallbackTrans = t.translations?.['en'];
  const label = trans?.label || t.type_name || typeCode;
  return {
    label,
    nameRoman: t.name_roman || '',
    criteria: trans?.criteria || fallbackTrans?.criteria || '',
    examples: trans?.examples || fallbackTrans?.examples || '',
    description: trans?.description || '',
    metaDescription: trans?.meta_description || ''
  };
}

export function getAllFoodGroups(): FoodGroup[] {
  return foodGroups.filter(g => /^[A-HS]$/.test(g.id));
}

export function getAllFoodTypes(): FoodType[] {
  return foodTypes.filter(t => /^[A-HS]/.test(t.id));
}

export function getAllUkscFoodGroups(): FoodGroup[] {
  return foodGroups;
}

export function getAllUkscFoodTypes(): FoodType[] {
  return foodTypes;
}

export function getVerifiedImageUrl(item: Pick<Banchan, 'image_file' | 'has_image'>): string | null {
  if (item.has_image && item.image_file) {
    return `/images/banchan/${item.image_file}`;
  }
  return null;
}

export function getImageUrl(item: Pick<Banchan, 'image_file' | 'has_image'>): string {
  return getVerifiedImageUrl(item) || "";
}

/**
 * <meta name="description">, og:description, Recipe.description 전용 요약문 반환:
 * - ko.description이 있으면 그대로 사용 (155자 이내 권장)
 * - description이 비어 있으면 summary 앞부분을 문장 단위로 155자 안에서 자름
 */
export function getBanchanMetaDescription(
  item: Pick<LocalizedBanchan, 'description' | 'summary'>,
  maxLength: number = 155
): string {
  const desc = (item.description || "").trim();
  if (desc) {
    return desc;
  }

  const rawSummary = (item.summary || "").trim();
  if (!rawSummary) return "";

  // 마크다운 기호 및 줄바꿈 정리
  const plain = rawSummary
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_`>~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (plain.length <= maxLength) return plain;

  // 문장 단위로 분리해 maxLength 이내로 최대한 포함
  const sentences = plain.match(/[^.!?。！？]+[.!?。！？]+|[^.!?。！？]+$/g) || [plain];
  let acc = "";
  for (const s of sentences) {
    const piece = s.trim();
    if (!piece) continue;
    const candidate = acc ? `${acc} ${piece}` : piece;
    if (candidate.length <= maxLength) {
      acc = candidate;
    } else {
      break;
    }
  }
  if (acc) return acc;

  // 첫 문장 자체가 maxLength를 초과하는 경우 단어 경계에서 155자 이내로 절단
  const slice = plain.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > Math.floor(maxLength * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.trim()}…`;
}

/**
 * ISO 8601 소요 시간(예: PT45S, PT180S, PT4500S)을 화면 표시용 한국어 시간으로 변환
 * - 60초 미만: "N초"
 * - 60초 이상 ~ 1시간 미만: "N분" (나머지 초가 있으면 "N분 M초")
 * - 1시간 이상: "N시간" 또는 "N시간 M분"
 */
export function formatStepDuration(
  duration?: string,
  units: { hour: string; minute: string; second: string } = { hour: "시간", minute: "분", second: "초" }
): string {
  if (!duration) return "";
  const secMatch = duration.match(/^PT(\d+)S$/i);
  if (secMatch) {
    const totalSec = Number(secMatch[1]);
    if (totalSec < 60) return `${totalSec}${units.second}`;
    if (totalSec < 3600) {
      const mins = Math.floor(totalSec / 60);
      const remSec = totalSec % 60;
      return remSec > 0 ? `${mins}${units.minute} ${remSec}${units.second}` : `${mins}${units.minute}`;
    }
    const hours = Math.floor(totalSec / 3600);
    const remMins = Math.floor((totalSec % 3600) / 60);
    return remMins > 0 ? `${hours}${units.hour} ${remMins}${units.minute}` : `${hours}${units.hour}`;
  }
  const minMatch = duration.match(/^PT(\d+)M$/i);
  if (minMatch) {
    const totalMin = Number(minMatch[1]);
    if (totalMin < 60) return `${totalMin}${units.minute}`;
    const hours = Math.floor(totalMin / 60);
    const remMins = totalMin % 60;
    return remMins > 0 ? `${hours}${units.hour} ${remMins}${units.minute}` : `${hours}${units.hour}`;
  }
  return duration
    .replace(/^PT/i, "")
    .replace(/H/i, `${units.hour} `)
    .replace(/M/i, `${units.minute} `)
    .replace(/S/i, `${units.second}`)
    .trim();
}

export function getTopBanchan(locale: Locale, count: number = 8): LocalizedBanchan[] {
  return getAllBanchan(locale)
    .filter(b => b.rank && b.rank > 0)
    .sort((a, b) => (a.rank || 0) - (b.rank || 0))
    .slice(0, count);
}

export function getRelatedBanchan(item: LocalizedBanchan, locale: Locale, limit: number = 3): LocalizedBanchan[] {
  const result: LocalizedBanchan[] = [];
  const addedIds = new Set<string>([item.id]);

  // 1순위: 같은 food_type (세부유형)
  const sameType = getBanchanByFoodType(item.food_type, locale).filter(b => !addedIds.has(b.id));
  for (const b of sameType) {
    if (result.length < limit) {
      result.push(b);
      addedIds.add(b.id);
    }
  }

  // 2순위: 같은 food_group (찬품군) - 부족분 보충
  if (result.length < limit) {
    const groupCode = item.food_type.substring(0, 1);
    const sameGroup = getBanchanByFoodGroup(groupCode, locale).filter(b => !addedIds.has(b.id));
    for (const b of sameGroup) {
      if (result.length < limit) {
        result.push(b);
        addedIds.add(b.id);
      }
    }
  }

  // 3순위: rank 상위 (추천 반찬) - 그래도 부족할 경우 보충
  if (result.length < limit) {
    const topBanchan = getTopBanchan(locale, 50).filter(b => !addedIds.has(b.id));
    for (const b of topBanchan) {
      if (result.length < limit) {
        result.push(b);
        addedIds.add(b.id);
      }
    }
  }

  return result;
}

// Get count of available banchan for a specific food type
export function getCountByFoodType(typeCode: string, locale: Locale = 'ko', includeDrafts: boolean = false): number {
  return getBanchanByFoodType(typeCode, locale, includeDrafts).length;
}

// Get count of available banchan for a specific food group
export function getCountByFoodGroup(groupCode: string, locale: Locale = 'ko', includeDrafts: boolean = false): number {
  return getBanchanByFoodGroup(groupCode, locale, includeDrafts).length;
}
