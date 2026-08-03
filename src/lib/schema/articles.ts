import type { Article } from "@/data/articles";
import type { Locale } from "@/types/banchan-v2";
import conceptsData from "../../../data/generated/philosophy_concepts";

export function generatePhilosophyConcept(slug: string, article: Article, locale: Locale) {
  // Extract concept from generated JSON, fallback if not found
  const concept = conceptsData[slug as keyof typeof conceptsData] || {
    code: slug,
    name_ko: slug,
    name_en: slug,
    romanization: slug,
    name_hanja: '',
    definition_ko: article.summary['ko'] || '',
    definition_en: article.summary['en'] || ''
  };

  const nameMap = {
    ko: concept.name_ko,
    en: concept.name_en,
    ja: concept.name_en, // You could add more languages in Excel if needed
    zh: concept.name_hanja || concept.name_ko,
    es: concept.name_en,
    fr: concept.name_en,
    ar: concept.name_en,
    ru: concept.name_en
  };

  const definitionMap = {
    ko: concept.definition_ko,
    en: concept.definition_en,
    ja: concept.definition_en,
    zh: concept.definition_en,
    es: concept.definition_en,
    fr: concept.definition_en,
    ar: concept.definition_en,
    ru: concept.definition_en
  };
  
  const mappedName = nameMap[locale] || concept.name_en;
  const mappedDesc = definitionMap[locale] || concept.definition_en;
  
  const altNames = [];
  if (concept.name_hanja) altNames.push(concept.name_hanja);
  if (concept.romanization) altNames.push(concept.romanization);

  return {
    "@type": "DefinedTerm",
    "@id": `https://k-banchan.net/#concept-${slug}`,
    "name": mappedName,
    "alternateName": altNames.length > 0 ? altNames : undefined,
    "description": mappedDesc,
    "inDefinedTermSet": {
      "@id": "https://k-banchan.net/#philosophy"
    }
  };
}

export function generatePhilosophyTermSet(articles: Article[], locale: Locale) {
  return {
    "@type": "DefinedTermSet",
    "@id": "https://k-banchan.net/#philosophy",
    "name": locale === 'ko' ? "한식 미학·철학 개념" : "Korean Food Philosophy Concepts",
    "description": locale === 'ko' ? "한식을 관통하는 5대 철학 체계" : "The 5 core philosophical systems of Korean cuisine",
    "inLanguage": locale,
    "url": `https://k-banchan.net/${locale}/articles`,
    "hasDefinedTerm": articles.map(art => generatePhilosophyConcept(art.slug, art, locale))
  };
}

export function generateArticleSchema(article: Article, locale: Locale) {
  const headline = article.title[locale] || article.title['en'] || article.slug;
  const description = article.summary[locale] || article.summary['en'] || '';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const schema: any = {
    "@type": "Article",
    "@id": `https://k-banchan.net/${locale}/articles/${article.slug}#article`,
    "headline": headline,
    "description": description,
    "inLanguage": locale,
    "publisher": {
      "@id": "https://k-banchan.net/#organization"
    },
    "isPartOf": {
      "@id": "https://k-banchan.net/#website"
    },
    "about": {
      "@id": `https://k-banchan.net/#concept-${article.slug}`
    }
  };

  if (article.datePublished) {
    schema.datePublished = article.datePublished;
  }
  
  if (article.dateModified) {
    schema.dateModified = article.dateModified;
  }

  // 실명이 확보된 contributor가 있을 경우에만 출력
  if (article.contributors && article.contributors.length > 0) {
    schema.contributor = article.contributors.map(name => ({
      "@type": "Person",
      "name": name
    }));
  }

  if (article.citations && article.citations.length > 0) {
    schema.citation = article.citations;
  }

  return schema;
}
