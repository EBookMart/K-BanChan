import { BreadcrumbList, CollectionPage, DefinedTerm, ListItem, ThingLeaf } from "schema-dts";
import type { Locale } from "@/types/banchan-v2";
import {
  getCategoryLabel,
  getObangsaekMeta,
  getSectionLabel,
  type LocalizedIngredient,
} from "@/lib/ingredients-v2";
import type { IngredientSection } from "@/types/ingredients-v2";
import { SCHEMA_IDS } from "./ids";
import { SITE_URL } from "@/lib/site";

const BASE_URL = SITE_URL;

export interface BreadcrumbItemInput {
  name: string;
  url: string;
}

export function buildBreadcrumbListSchema(items: BreadcrumbItemInput[]): BreadcrumbList {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function getIngredientCollectionSchema(params: {
  url: string;
  name: string;
  description: string;
  items: { url: string; name: string }[];
}): CollectionPage {
  const itemListElement: ListItem[] = params.items.map((item, idx) => ({
    "@type": "ListItem",
    position: idx + 1,
    url: item.url,
    name: item.name,
  }));

  return {
    "@type": "CollectionPage",
    "@id": `${params.url}#webpage`,
    url: params.url,
    name: params.name,
    description: params.description,
    publisher: { "@id": SCHEMA_IDS.ORGANIZATION },
    isPartOf: { "@id": SCHEMA_IDS.WEBSITE },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: params.items.length,
      itemListElement,
    },
  };
}

export function getIngredientSchemaGraph(params: {
  ingredient: LocalizedIngredient;
  locale: Locale;
  homeLabel: string;
  hubLabel: string;
}) {
  const { ingredient, locale, homeLabel, hubLabel } = params;
  const pageUrl = `${BASE_URL}/${locale}/ingredients/${ingredient.section}/${ingredient.slug}`;
  const sectionLabel = getSectionLabel(ingredient.section as IngredientSection, locale);
  const categoryLabel = getCategoryLabel(ingredient.category, locale);

  const breadcrumbs = buildBreadcrumbListSchema([
    { name: homeLabel, url: `${BASE_URL}/${locale}` },
    { name: hubLabel, url: `${BASE_URL}/${locale}/ingredients` },
    { name: sectionLabel, url: `${BASE_URL}/${locale}/ingredients/${ingredient.section}` },
    {
      name: categoryLabel,
      url: `${BASE_URL}/${locale}/ingredients/${ingredient.section}?category=${encodeURIComponent(ingredient.category)}`,
    },
    { name: ingredient.name, url: pageUrl },
  ]);

  const obangsaekMeta = getObangsaekMeta(ingredient.obangsaek);
  const obangsaekTerm: DefinedTerm | undefined = obangsaekMeta
    ? {
        "@type": "DefinedTerm",
        "@id": `${BASE_URL}/#concept-obangsaek`,
        name: obangsaekMeta.labels[locale] || obangsaekMeta.labels.en,
        termCode: `obangsaek-${obangsaekMeta.color}`,
        url: `${BASE_URL}/${locale}/articles/obangsaek`,
        inDefinedTermSet: {
          "@id": `${BASE_URL}/#philosophy`,
        },
      }
    : undefined;

  const thingSchema: ThingLeaf & {
    inLanguage?: string;
    citation?: string[];
    about?: DefinedTerm;
  } = {
    "@type": "Thing",
    "@id": `${pageUrl}#ingredient`,
    name: ingredient.name,
    url: pageUrl,
    inLanguage: locale,
    ...(ingredient.alt_names.length > 0 ? { alternateName: ingredient.alt_names } : {}),
    ...(ingredient.description
      ? { description: ingredient.description }
      : { description: `${ingredient.name} (${categoryLabel})` }),
    ...(ingredient.image_url ? { image: `${BASE_URL}${ingredient.image_url}` } : {}),
    ...(ingredient.refs.length > 0 ? { citation: ingredient.refs } : {}),
    ...(obangsaekTerm ? { about: obangsaekTerm } : {}),
  };

  return {
    "@context": "https://schema.org",
    "@graph": obangsaekTerm
      ? [breadcrumbs, thingSchema, obangsaekTerm]
      : [breadcrumbs, thingSchema],
  };
}
