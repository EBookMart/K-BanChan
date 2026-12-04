import { DefinedTerm, Recipe } from "schema-dts";
import type { Locale } from "@/types/banchan-v2";
import type {
  LocalizedBasicCookingItem,
  LocalizedBasicCookingSection,
} from "@/lib/basic-cooking-v2";
import { buildBreadcrumbListSchema } from "@/lib/schema/ingredient";
import { getCollectionPageSchema } from "@/lib/schema/collectionPage";
import { buildCitationSchemas } from "@/lib/references";
import { SCHEMA_IDS } from "@/lib/schema/ids";
import { SITE_URL } from "@/lib/site";

const BASE_URL = SITE_URL;

/**
 * 공개 승인 후 is_published=TRUE 전환 시 공개 날짜(YYYY-MM-DD)를 설정합니다.
 * 미공개(is_published=FALSE) 상태에서는 Article의 datePublished/dateModified/author를 비워 둡니다.
 */
export const BASIC_COOKING_PUBLISHED_DATE = "2026-12-05";

const CUTTING_TERM_SET_NAMES: Record<Locale, string> = {
  ko: "한식 썰기 용어",
  en: "Korean Culinary Knife Cuts",
  ja: "韓国料理の切り方用語",
  zh: "韩食刀工术语",
  es: "Términos de corte de la cocina coreana",
  fr: "Termes de découpe de la cuisine coréenne",
  ar: "مصطلحات التقطيع في المطبخ الكوري",
  ru: "Термины нарезки корейской кухни",
};

export function getCuttingTermSetName(locale: Locale): string {
  return CUTTING_TERM_SET_NAMES[locale] || CUTTING_TERM_SET_NAMES.en;
}

export function getBasicCookingCollectionGraph(params: {
  locale: Locale;
  url: string;
  name: string;
  description: string;
  breadcrumbs: { name: string; url: string }[];
  items: { url: string; name: string }[];
  refIds: string[];
  webRefs?: { title: string; url: string }[];
  cuttingTermIds?: string[];
}) {
  const breadcrumbSchema = buildBreadcrumbListSchema(params.breadcrumbs);
  const collectionSchema = getCollectionPageSchema({
    idUrl: params.url,
    name: params.name,
    description: params.description,
    items: params.items,
  });
  const citations = buildCitationSchemas(params.refIds, params.webRefs);

  const enrichedCollection = {
    ...collectionSchema,
    url: params.url,
    inLanguage: params.locale,
    ...(citations.length > 0 ? { citation: citations } : {}),
  };

  const graph: unknown[] = [breadcrumbSchema, enrichedCollection];

  // 썰기(/cutting) 섹션 페이지: DefinedTermSet 정의 노드 추가
  if (params.cuttingTermIds && params.cuttingTermIds.length > 0) {
    graph.push({
      "@type": "DefinedTermSet",
      "@id": SCHEMA_IDS.CUTTING_METHODS,
      name: getCuttingTermSetName(params.locale),
      url: params.url,
      hasDefinedTerm: params.cuttingTermIds.map((termId) => ({ "@id": termId })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

/**
 * 육수·양념장용 Recipe 스키마 골격 (현재 비활성 — 이미지 확보 후 활성화 예정)
 */
export function buildBasicCookingRecipeSkeleton(params: {
  item: LocalizedBasicCookingItem;
  locale: Locale;
  pageUrl: string;
}): Recipe {
  const { item, pageUrl } = params;
  const effectiveModifiedDate = item.modified_date || BASIC_COOKING_PUBLISHED_DATE;
  return {
    "@type": "Recipe",
    "@id": `${pageUrl}#recipe`,
    name: item.name,
    recipeCuisine: "Korean",
    ...(item.is_published && effectiveModifiedDate
      ? { dateModified: effectiveModifiedDate }
      : {}),
    ...(item.description ? { description: item.description } : {}),
    ...(item.image_url ? { image: [`${BASE_URL}${item.image_url}`] } : {}),
    ...(item.ingredients_amount.length > 0
      ? { recipeIngredient: item.ingredients_amount }
      : {}),
    ...(item.method.length > 0
      ? {
          recipeInstructions: item.method.map((step) => ({
            "@type": "HowToStep" as const,
            text: step,
          })),
        }
      : {}),
  };
}

export function getBasicCookingItemGraph(params: {
  item: LocalizedBasicCookingItem;
  section: LocalizedBasicCookingSection;
  locale: Locale;
  homeLabel: string;
  categoryTitle: string;
  hubLabel: string;
}) {
  const { item, section, locale, homeLabel, categoryTitle, hubLabel } = params;
  const pageUrl = `${BASE_URL}/${locale}/cooking-methods/${item.section}/${item.slug}`;

  const breadcrumbs = buildBreadcrumbListSchema([
    { name: homeLabel, url: `${BASE_URL}/${locale}` },
    { name: categoryTitle, url: `${BASE_URL}/${locale}/ingredients` },
    { name: hubLabel, url: `${BASE_URL}/${locale}/cooking-methods` },
    {
      name: section.name,
      url: `${BASE_URL}/${locale}/cooking-methods/${item.section}`,
    },
    { name: item.name, url: pageUrl },
  ]);

  const citations = buildCitationSchemas(item.refs, item.web_refs);

  // 썰기(cutting): DefinedTerm (용어 사전형) + WebPage(inLanguage·citation·publisher·isPartOf 담당)
  if (item.section === "cutting") {
    const termId = `${pageUrl}#term`;
    const cuttingTerm: DefinedTerm = {
      "@type": "DefinedTerm",
      "@id": termId,
      name: item.name,
      url: pageUrl,
      inDefinedTermSet: {
        "@id": SCHEMA_IDS.CUTTING_METHODS,
      },
      ...(item.aka.length > 0 ? { alternateName: item.aka } : {}),
      ...(item.description ? { description: item.description } : {}),
    };

    const webPageNode: Record<string, unknown> = {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: item.name,
      inLanguage: locale,
      publisher: { "@id": SCHEMA_IDS.ORGANIZATION },
      isPartOf: { "@id": SCHEMA_IDS.WEBSITE },
      mainEntity: { "@id": termId },
    };
    if (item.description) webPageNode.description = item.description;
    if (citations.length > 0) webPageNode.citation = citations;

    return {
      "@context": "https://schema.org",
      "@graph": [breadcrumbs, webPageNode, cuttingTerm],
    };
  }

  // 도구·고명·육수·양념장: Article (공개 시점에 author=#organization, datePublished/dateModified 자동 출력)
  const articleSchema: Record<string, unknown> = {
    "@type": "Article",
    "@id": `${pageUrl}#article`,
    headline: item.name,
    url: pageUrl,
    inLanguage: locale,
    publisher: { "@id": SCHEMA_IDS.ORGANIZATION },
    isPartOf: { "@id": SCHEMA_IDS.WEBSITE },
    about: {
      "@type": "Thing",
      name: item.name,
    },
  };

  if (item.is_published) {
    const effectiveModifiedDate = item.modified_date || BASIC_COOKING_PUBLISHED_DATE;
    articleSchema.author = { "@id": SCHEMA_IDS.ORGANIZATION };
    if (BASIC_COOKING_PUBLISHED_DATE) {
      articleSchema.datePublished = BASIC_COOKING_PUBLISHED_DATE;
    }
    if (effectiveModifiedDate) {
      articleSchema.dateModified = effectiveModifiedDate;
    }
  }
  if (item.description) articleSchema.description = item.description;
  if (item.image_url) articleSchema.image = `${BASE_URL}${item.image_url}`;
  if (citations.length > 0) articleSchema.citation = citations;

  return {
    "@context": "https://schema.org",
    "@graph": [breadcrumbs, articleSchema],
  };
}
