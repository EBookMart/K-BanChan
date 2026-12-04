import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

const locales = ['ko', 'en', 'ja', 'zh', 'es', 'fr', 'ar', 'ru'];
const baseUrl = SITE_URL;

import { getAllBanchan, getAllFoodGroups, getAllFoodTypes, getCountByFoodGroup, getCountByFoodType } from '@/lib/banchan-v2';
import { getAllIngredients } from '@/lib/ingredients-v2';
import {
  BASIC_COOKING_SECTION_IDS,
  getAllBasicCookingItems,
  getBasicCookingHub,
  getBasicCookingSection,
} from '@/lib/basic-cooking-v2';
import type { Locale } from '@/types/banchan-v2';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = [
    '',
    '/contact',
    '/ingredients',
    '/hot/summer-korean-foods-10',
  ];

  const sitemapEntries: MetadataRoute.Sitemap = [];

  // 기본 라우트들 처리
  routes.forEach((route) => {
    const alternates: { languages: Record<string, string> } = {
      languages: {},
    };

    locales.forEach((locale) => {
      alternates.languages[locale] = `${baseUrl}/${locale}${route}`;
    });
    
    alternates.languages['x-default'] = `${baseUrl}/ko${route}`;

    locales.forEach((locale) => {
      sitemapEntries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: route === '' ? 1 : 0.8,
        alternates,
      });
    });
  });

  // /banchan 라우트 특별 처리 (번역된 반찬이 있는 언어만)
  const banchanAlternates: { languages: Record<string, string> } = {
    languages: {},
  };

  const banchanAvailableLocales = locales.filter(locale => {
    return getAllBanchan(locale as Locale).length > 0;
  });

  banchanAvailableLocales.forEach((locale) => {
    banchanAlternates.languages[locale] = `${baseUrl}/${locale}/banchan`;
  });
  
  if (banchanAvailableLocales.includes('ko')) {
    banchanAlternates.languages['x-default'] = `${baseUrl}/ko/banchan`;
  } else if (banchanAvailableLocales.length > 0) {
    banchanAlternates.languages['x-default'] = `${baseUrl}/${banchanAvailableLocales[0]}/banchan`;
  }

  banchanAvailableLocales.forEach((locale) => {
    sitemapEntries.push({
      url: `${baseUrl}/${locale}/banchan`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
      alternates: banchanAlternates,
    });
  });

  // Food Group 라우트 특별 처리
  const foodGroups = getAllFoodGroups();
  foodGroups.forEach((group) => {
    const groupAlternates: { languages: Record<string, string> } = { languages: {} };
    const groupAvailableLocales = locales.filter(locale => getCountByFoodGroup(group.id, locale as Locale) > 0);
    
    if (groupAvailableLocales.length > 0) {
      groupAvailableLocales.forEach((locale) => {
        groupAlternates.languages[locale] = `${baseUrl}/${locale}/banchan/group/${group.id}`;
      });
      if (groupAvailableLocales.includes('ko')) groupAlternates.languages['x-default'] = `${baseUrl}/ko/banchan/group/${group.id}`;
      else groupAlternates.languages['x-default'] = `${baseUrl}/${groupAvailableLocales[0]}/banchan/group/${group.id}`;
      
      groupAvailableLocales.forEach((locale) => {
        sitemapEntries.push({
          url: `${baseUrl}/${locale}/banchan/group/${group.id}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.7,
          alternates: groupAlternates,
        });
      });
    }
  });

  // Food Type 라우트 특별 처리
  const foodTypes = getAllFoodTypes();
  foodTypes.forEach((type) => {
    const typeAlternates: { languages: Record<string, string> } = { languages: {} };
    const typeAvailableLocales = locales.filter(locale => getCountByFoodType(type.id, locale as Locale) > 0);
    
    if (typeAvailableLocales.length > 0) {
      typeAvailableLocales.forEach((locale) => {
        typeAlternates.languages[locale] = `${baseUrl}/${locale}/banchan/type/${type.id}`;
      });
      if (typeAvailableLocales.includes('ko')) typeAlternates.languages['x-default'] = `${baseUrl}/ko/banchan/type/${type.id}`;
      else typeAlternates.languages['x-default'] = `${baseUrl}/${typeAvailableLocales[0]}/banchan/type/${type.id}`;
      
      typeAvailableLocales.forEach((locale) => {
        sitemapEntries.push({
          url: `${baseUrl}/${locale}/banchan/type/${type.id}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.6,
          alternates: typeAlternates,
        });
      });
    }
  });

  // 공개된 반찬 개별 페이지 (번역·공개된 언어만 포함)
  const publishedBanchansKo = getAllBanchan('ko');
  publishedBanchansKo.forEach((banchan) => {
    const availableLocales = locales.filter((loc) =>
      getAllBanchan(loc as Locale).some((x) => x.slug === banchan.slug)
    );
    if (availableLocales.length > 0) {
      const itemAlternates: { languages: Record<string, string> } = { languages: {} };
      availableLocales.forEach((loc) => {
        itemAlternates.languages[loc] = `${baseUrl}/${loc}/banchan/${banchan.slug}`;
      });
      availableLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/banchan/${banchan.slug}`,
          lastModified: new Date(),
          changeFrequency: 'monthly',
          priority: 0.7,
          alternates: itemAlternates,
        });
      });
    }
  });

  // 공개된 식재료 개별 페이지 (is_published=TRUE만 포함)
  const publishedIngredientsKo = getAllIngredients('ko', { publishedOnly: true });
  publishedIngredientsKo.forEach((ing) => {
    const ingAlternates: { languages: Record<string, string> } = { languages: {} };
    const availableLocales = locales.filter((loc) =>
      getAllIngredients(loc as Locale, { publishedOnly: true }).some((x) => x.slug === ing.slug)
    );
    if (availableLocales.length > 0) {
      availableLocales.forEach((loc) => {
        ingAlternates.languages[loc] = `${baseUrl}/${loc}/ingredients/${ing.section}/${ing.slug}`;
      });
      ingAlternates.languages['x-default'] = `${baseUrl}/${availableLocales[0]}/ingredients/${ing.section}/${ing.slug}`;
      availableLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/ingredients/${ing.section}/${ing.slug}`,
          lastModified: new Date(),
          changeFrequency: 'monthly',
          priority: 0.6,
          alternates: ingAlternates,
        });
      });
    }
  });

  // 공개된 기본 조리법 허브·섹션·항목 (is_published=TRUE && 본문이 있는 언어만, 미번역 언어 hreflang 제외)
  const hubKo = getBasicCookingHub('ko');
  if (hubKo.is_published) {
    const hubLocales = locales.filter((loc) => getBasicCookingHub(loc as Locale).hasBody);
    if (hubLocales.length > 0) {
      const hubAlternates: { languages: Record<string, string> } = { languages: {} };
      hubLocales.forEach((loc) => {
        hubAlternates.languages[loc] = `${baseUrl}/${loc}/cooking-methods`;
      });
      hubLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/cooking-methods`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.8,
          alternates: hubAlternates,
        });
      });
    }
  }

  BASIC_COOKING_SECTION_IDS.forEach((secId) => {
    const secKo = getBasicCookingSection(secId, 'ko');
    if (!secKo?.is_published) return;
    const secLocales = locales.filter((loc) => {
      const s = getBasicCookingSection(secId, loc as Locale);
      return Boolean(s?.is_published && s.hasBody);
    });
    if (secLocales.length > 0) {
      const secAlternates: { languages: Record<string, string> } = { languages: {} };
      secLocales.forEach((loc) => {
        secAlternates.languages[loc] = `${baseUrl}/${loc}/cooking-methods/${secId}`;
      });
      secLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/cooking-methods/${secId}`,
          lastModified: new Date(),
          changeFrequency: 'weekly',
          priority: 0.7,
          alternates: secAlternates,
        });
      });
    }
  });

  const publishedMethodsKo = getAllBasicCookingItems('ko', { publishedOnly: true });
  publishedMethodsKo.forEach((item) => {
    const itemLocales = locales.filter((loc) =>
      (item.availableBodyLocales as string[]).includes(loc)
    );
    if (itemLocales.length > 0) {
      const itemAlternates: { languages: Record<string, string> } = { languages: {} };
      itemLocales.forEach((loc) => {
        itemAlternates.languages[loc] = `${baseUrl}/${loc}/cooking-methods/${item.section}/${item.slug}`;
      });
      itemLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/cooking-methods/${item.section}/${item.slug}`,
          lastModified: new Date(),
          changeFrequency: 'monthly',
          priority: 0.6,
          alternates: itemAlternates,
        });
      });
    }
  });

  return sitemapEntries;
}
