import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

const locales = ['ko', 'en', 'ja', 'zh', 'es', 'fr', 'ar', 'ru'];
const baseUrl = SITE_URL;

import {
  DESSERT_CODE_TO_SLUG,
  STAPLE_CODE_TO_SLUG,
  getAllBanchan,
  getAllDesserts,
  getAllFoodGroups,
  getAllFoodTypes,
  getAllStaples,
  getBanchanByFoodGroup,
  getBanchanByFoodType,
  getCountByDessertGroup,
  getCountByDessertType,
  getCountByFoodGroup,
  getCountByFoodType,
  getCountByStapleGroup,
  getCountByStapleType,
  getDessertFoodGroups,
  getDessertFoodTypes,
  getDessertsByFoodGroup,
  getDessertsByFoodType,
  getStapleFoodGroups,
  getStapleFoodTypes,
  getStaplesByFoodGroup,
  getStaplesByFoodType,
} from '@/lib/banchan-v2';
import { getAllIngredients } from '@/lib/ingredients-v2';
import {
  BASIC_COOKING_SECTION_IDS,
  getAllBasicCookingItems,
  getBasicCookingHub,
  getBasicCookingItemsBySection,
  getBasicCookingSection,
} from '@/lib/basic-cooking-v2';
import { BASIC_COOKING_PUBLISHED_DATE } from '@/lib/schema/basic-cooking';
import { getPublishedStories } from '@/lib/stories';
import { getAllCurations, getBanchansForCuration } from '@/data/hot-curations';
import { getAllCollections } from '@/lib/collections';
import { getAllArticles } from '@/data/articles';
import { BANCHAN_GUIDE_ARTICLES } from '@/data/banchan-guide';
import { festivalsData, academicEventsData, culinaryToursData } from '@/data/experience';
import type { Locale } from '@/types/banchan-v2';

function latestDate(dates: (string | undefined)[], fallback?: string): string | undefined {
  const valid = dates
    .filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}/.test(d)))
    .map((d) => d.slice(0, 10))
    .sort();
  if (valid.length > 0) return valid[valid.length - 1];
  return fallback || undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 수정일 데이터가 없는 고정 페이지 (32개 = 4경로 x 8언어): lastModified 생략
  const routes = [
    '',
    '/contact',
    '/ingredients',
    '/hot/summer-korean-foods-10',
  ];

  const sitemapEntries: MetadataRoute.Sitemap = [];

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
        changeFrequency: 'weekly',
        priority: route === '' ? 1 : 0.8,
        alternates,
      });
    });
  });

  // /banchan 목록 페이지 (번역·공개된 반찬이 있는 언어만, 소속 반찬 중 최신 modified_date)
  const banchanAlternates: { languages: Record<string, string> } = {
    languages: {},
  };

  const banchanAvailableLocales = locales.filter((locale) => {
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
    const banchansInLocale = getAllBanchan(locale as Locale);
    const lastMod = latestDate(banchansInLocale.map((b) => b.modified_date));
    sitemapEntries.push({
      url: `${baseUrl}/${locale}/banchan`,
      ...(lastMod ? { lastModified: lastMod } : {}),
      changeFrequency: 'weekly',
      priority: 0.8,
      alternates: banchanAlternates,
    });
  });

  // Food Group 라우트 (소속 반찬 중 최신 modified_date)
  const foodGroups = getAllFoodGroups();
  foodGroups.forEach((group) => {
    const groupAlternates: { languages: Record<string, string> } = { languages: {} };
    const groupAvailableLocales = locales.filter(
      (locale) => getCountByFoodGroup(group.id, locale as Locale) > 0
    );

    if (groupAvailableLocales.length > 0) {
      groupAvailableLocales.forEach((locale) => {
        groupAlternates.languages[locale] = `${baseUrl}/${locale}/banchan/group/${group.id}`;
      });
      if (groupAvailableLocales.includes('ko')) {
        groupAlternates.languages['x-default'] = `${baseUrl}/ko/banchan/group/${group.id}`;
      } else {
        groupAlternates.languages['x-default'] = `${baseUrl}/${groupAvailableLocales[0]}/banchan/group/${group.id}`;
      }

      groupAvailableLocales.forEach((locale) => {
        const items = getBanchanByFoodGroup(group.id, locale as Locale);
        const lastMod = latestDate(items.map((b) => b.modified_date));
        sitemapEntries.push({
          url: `${baseUrl}/${locale}/banchan/group/${group.id}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'weekly',
          priority: 0.7,
          alternates: groupAlternates,
        });
      });
    }
  });

  // Food Type 라우트 (소속 반찬 중 최신 modified_date)
  const foodTypes = getAllFoodTypes();
  foodTypes.forEach((type) => {
    const typeAlternates: { languages: Record<string, string> } = { languages: {} };
    const typeAvailableLocales = locales.filter(
      (locale) => getCountByFoodType(type.id, locale as Locale) > 0
    );

    if (typeAvailableLocales.length > 0) {
      typeAvailableLocales.forEach((locale) => {
        typeAlternates.languages[locale] = `${baseUrl}/${locale}/banchan/type/${type.id}`;
      });
      if (typeAvailableLocales.includes('ko')) {
        typeAlternates.languages['x-default'] = `${baseUrl}/ko/banchan/type/${type.id}`;
      } else {
        typeAlternates.languages['x-default'] = `${baseUrl}/${typeAvailableLocales[0]}/banchan/type/${type.id}`;
      }

      typeAvailableLocales.forEach((locale) => {
        const items = getBanchanByFoodType(type.id, locale as Locale);
        const lastMod = latestDate(items.map((b) => b.modified_date));
        sitemapEntries.push({
          url: `${baseUrl}/${locale}/banchan/type/${type.id}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'weekly',
          priority: 0.6,
          alternates: typeAlternates,
        });
      });
    }
  });

  // 공개된 반찬 개별 페이지 (각 항목의 modified_date)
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
      const lastMod = latestDate([banchan.modified_date]);
      availableLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/banchan/${banchan.slug}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'monthly',
          priority: 0.7,
          alternates: itemAlternates,
        });
      });
    }
  });

  // 공개된 식재료 개별 페이지 (is_published=TRUE만 포함, 항목별 modified_date)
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
      const lastMod = latestDate([ing.modified_date]);
      availableLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/ingredients/${ing.section}/${ing.slug}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'monthly',
          priority: 0.6,
          alternates: ingAlternates,
        });
      });
    }
  });

  // 공개된 기본 조리법 허브·섹션·항목 (항목별 modified_date, 없으면 BASIC_COOKING_PUBLISHED_DATE)
  const publishedMethodsKo = getAllBasicCookingItems('ko', { publishedOnly: true });
  const hubKo = getBasicCookingHub('ko');
  if (hubKo.is_published) {
    const hubLocales = locales.filter((loc) => getBasicCookingHub(loc as Locale).hasBody);
    if (hubLocales.length > 0) {
      const hubAlternates: { languages: Record<string, string> } = { languages: {} };
      hubLocales.forEach((loc) => {
        hubAlternates.languages[loc] = `${baseUrl}/${loc}/cooking-methods`;
      });
      const sectionDates = BASIC_COOKING_SECTION_IDS.map(
        (id) => getBasicCookingSection(id, 'ko')?.modified_date
      );
      const hubLastMod = latestDate(
        [hubKo.modified_date, ...sectionDates, ...publishedMethodsKo.map((i) => i.modified_date)],
        BASIC_COOKING_PUBLISHED_DATE
      );
      hubLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/cooking-methods`,
          ...(hubLastMod ? { lastModified: hubLastMod } : {}),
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
      const secItems = getBasicCookingItemsBySection(secId, 'ko', { publishedOnly: true });
      const secLastMod = latestDate(
        [secKo.modified_date, ...secItems.map((i) => i.modified_date)],
        BASIC_COOKING_PUBLISHED_DATE
      );
      secLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/cooking-methods/${secId}`,
          ...(secLastMod ? { lastModified: secLastMod } : {}),
          changeFrequency: 'weekly',
          priority: 0.7,
          alternates: secAlternates,
        });
      });
    }
  });

  publishedMethodsKo.forEach((item) => {
    const itemLocales = locales.filter((loc) =>
      (item.availableBodyLocales as string[]).includes(loc)
    );
    if (itemLocales.length > 0) {
      const itemAlternates: { languages: Record<string, string> } = { languages: {} };
      itemLocales.forEach((loc) => {
        itemAlternates.languages[loc] = `${baseUrl}/${loc}/cooking-methods/${item.section}/${item.slug}`;
      });
      const itemLastMod = latestDate([item.modified_date], BASIC_COOKING_PUBLISHED_DATE);
      itemLocales.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/cooking-methods/${item.section}/${item.slug}`,
          ...(itemLastMod ? { lastModified: itemLastMod } : {}),
          changeFrequency: 'monthly',
          priority: 0.6,
          alternates: itemAlternates,
        });
      });
    }
  });

  // 공개된 주식(밥·죽·면) 허브 · 대분류 · 세부유형 · 개별 페이지 (공개 항목이 있는 경우만 포함)
  const stapleAvailableLocales = locales.filter(
    (locale) => getAllStaples(locale as Locale).length > 0
  );
  if (stapleAvailableLocales.length > 0) {
    const stapleHubAlternates: { languages: Record<string, string> } = { languages: {} };
    stapleAvailableLocales.forEach((loc) => {
      stapleHubAlternates.languages[loc] = `${baseUrl}/${loc}/staple`;
    });
    stapleHubAlternates.languages['x-default'] = `${baseUrl}/${stapleAvailableLocales.includes('ko') ? 'ko' : stapleAvailableLocales[0]}/staple`;

    stapleAvailableLocales.forEach((loc) => {
      const items = getAllStaples(loc as Locale);
      const lastMod = latestDate(items.map((b) => b.modified_date));
      sitemapEntries.push({
        url: `${baseUrl}/${loc}/staple`,
        ...(lastMod ? { lastModified: lastMod } : {}),
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: stapleHubAlternates,
      });
    });

    getStapleFoodGroups().forEach((group) => {
      const groupSlug = STAPLE_CODE_TO_SLUG[group.id] || 'rice';
      const avail = locales.filter((loc) => getCountByStapleGroup(group.id, loc as Locale) > 0);
      if (avail.length === 0) return;
      const alts: { languages: Record<string, string> } = { languages: {} };
      avail.forEach((loc) => {
        alts.languages[loc] = `${baseUrl}/${loc}/staple/${groupSlug}`;
      });
      alts.languages['x-default'] = `${baseUrl}/${avail.includes('ko') ? 'ko' : avail[0]}/staple/${groupSlug}`;
      avail.forEach((loc) => {
        const items = getStaplesByFoodGroup(group.id, loc as Locale);
        const lastMod = latestDate(items.map((b) => b.modified_date));
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/staple/${groupSlug}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'weekly',
          priority: 0.7,
          alternates: alts,
        });
      });
    });

    getStapleFoodTypes().forEach((type) => {
      const avail = locales.filter((loc) => getCountByStapleType(type.id, loc as Locale) > 0);
      if (avail.length === 0) return;
      const alts: { languages: Record<string, string> } = { languages: {} };
      avail.forEach((loc) => {
        alts.languages[loc] = `${baseUrl}/${loc}/staple/type/${type.id}`;
      });
      alts.languages['x-default'] = `${baseUrl}/${avail.includes('ko') ? 'ko' : avail[0]}/staple/type/${type.id}`;
      avail.forEach((loc) => {
        const items = getStaplesByFoodType(type.id, loc as Locale);
        const lastMod = latestDate(items.map((b) => b.modified_date));
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/staple/type/${type.id}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'weekly',
          priority: 0.6,
          alternates: alts,
        });
      });
    });

    const publishedStaplesKo = getAllStaples('ko');
    publishedStaplesKo.forEach((item) => {
      const avail = locales.filter((loc) =>
        getAllStaples(loc as Locale).some((x) => x.slug === item.slug)
      );
      if (avail.length === 0) return;
      const alts: { languages: Record<string, string> } = { languages: {} };
      avail.forEach((loc) => {
        alts.languages[loc] = `${baseUrl}/${loc}/staple/${item.slug}`;
      });
      const lastMod = latestDate([item.modified_date]);
      avail.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/staple/${item.slug}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'monthly',
          priority: 0.7,
          alternates: alts,
        });
      });
    });
  }

  // 공개된 후식류(떡·한과·음청류) 허브 · 대분류 · 세부유형 · 개별 페이지 (공개 항목이 있는 경우만 포함)
  const dessertAvailableLocales = locales.filter(
    (locale) => getAllDesserts(locale as Locale).length > 0
  );
  if (dessertAvailableLocales.length > 0) {
    const dessertHubAlternates: { languages: Record<string, string> } = { languages: {} };
    dessertAvailableLocales.forEach((loc) => {
      dessertHubAlternates.languages[loc] = `${baseUrl}/${loc}/dessert`;
    });
    dessertHubAlternates.languages['x-default'] = `${baseUrl}/${dessertAvailableLocales.includes('ko') ? 'ko' : dessertAvailableLocales[0]}/dessert`;

    dessertAvailableLocales.forEach((loc) => {
      const items = getAllDesserts(loc as Locale);
      const lastMod = latestDate(items.map((b) => b.modified_date));
      sitemapEntries.push({
        url: `${baseUrl}/${loc}/dessert`,
        ...(lastMod ? { lastModified: lastMod } : {}),
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: dessertHubAlternates,
      });
    });

    getDessertFoodGroups().forEach((group) => {
      const groupSlug = DESSERT_CODE_TO_SLUG[group.id] || 'tteok';
      const avail = locales.filter((loc) => getCountByDessertGroup(group.id, loc as Locale) > 0);
      if (avail.length === 0) return;
      const alts: { languages: Record<string, string> } = { languages: {} };
      avail.forEach((loc) => {
        alts.languages[loc] = `${baseUrl}/${loc}/dessert/${groupSlug}`;
      });
      alts.languages['x-default'] = `${baseUrl}/${avail.includes('ko') ? 'ko' : avail[0]}/dessert/${groupSlug}`;
      avail.forEach((loc) => {
        const items = getDessertsByFoodGroup(group.id, loc as Locale);
        const lastMod = latestDate(items.map((b) => b.modified_date));
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/dessert/${groupSlug}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'weekly',
          priority: 0.7,
          alternates: alts,
        });
      });
    });

    getDessertFoodTypes().forEach((type) => {
      const avail = locales.filter((loc) => getCountByDessertType(type.id, loc as Locale) > 0);
      if (avail.length === 0) return;
      const alts: { languages: Record<string, string> } = { languages: {} };
      avail.forEach((loc) => {
        alts.languages[loc] = `${baseUrl}/${loc}/dessert/type/${type.id}`;
      });
      alts.languages['x-default'] = `${baseUrl}/${avail.includes('ko') ? 'ko' : avail[0]}/dessert/type/${type.id}`;
      avail.forEach((loc) => {
        const items = getDessertsByFoodType(type.id, loc as Locale);
        const lastMod = latestDate(items.map((b) => b.modified_date));
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/dessert/type/${type.id}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'weekly',
          priority: 0.6,
          alternates: alts,
        });
      });
    });

    const publishedDessertsKo = getAllDesserts('ko');
    publishedDessertsKo.forEach((item) => {
      const avail = locales.filter((loc) =>
        getAllDesserts(loc as Locale).some((x) => x.slug === item.slug)
      );
      if (avail.length === 0) return;
      const alts: { languages: Record<string, string> } = { languages: {} };
      avail.forEach((loc) => {
        alts.languages[loc] = `${baseUrl}/${loc}/dessert/${item.slug}`;
      });
      const lastMod = latestDate([item.modified_date]);
      avail.forEach((loc) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/dessert/${item.slug}`,
          ...(lastMod ? { lastModified: lastMod } : {}),
          changeFrequency: 'monthly',
          priority: 0.7,
          alternates: alts,
        });
      });
    });
  }

  // /story 목록 & 상세 (published + is_published=true 글이 있는 언어만 포함)
  const storyAvailableLocales = locales.filter(
    (loc) => getPublishedStories(loc as Locale, true).length > 0
  );
  if (storyAvailableLocales.length > 0) {
    const storyListAlts: { languages: Record<string, string> } = { languages: {} };
    storyAvailableLocales.forEach((loc) => {
      storyListAlts.languages[loc] = `${baseUrl}/${loc}/story`;
    });
    storyListAlts.languages['x-default'] = `${baseUrl}/${
      storyAvailableLocales.includes('ko') ? 'ko' : storyAvailableLocales[0]
    }/story`;

    storyAvailableLocales.forEach((loc) => {
      const items = getPublishedStories(loc as Locale, true);
      const lastMod = latestDate(items.map((s) => s.modified_date));
      sitemapEntries.push({
        url: `${baseUrl}/${loc}/story`,
        ...(lastMod ? { lastModified: lastMod } : {}),
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: storyListAlts,
      });

      items.forEach((story) => {
        const detailAlts: { languages: Record<string, string> } = { languages: {} };
        const availForSlug = storyAvailableLocales.filter((l) =>
          getPublishedStories(l as Locale, true).some((x) => x.slug === story.slug)
        );
        availForSlug.forEach((l) => {
          detailAlts.languages[l] = `${baseUrl}/${l}/story/${story.slug}`;
        });
        const detailLastMod = latestDate([story.modified_date]);
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/story/${story.slug}`,
          ...(detailLastMod ? { lastModified: detailLastMod } : {}),
          changeFrequency: 'monthly',
          priority: 0.8,
          alternates: detailAlts,
        });
      });
    });
  }

  // /hot 목록 및 하위 /[locale]/hot/[slug] (공개·번역된 언어만, 현재 ko만)
  const hotAvailableLocales = locales.filter((loc) => {
    const validCurations = getAllCurations().filter(
      (c) => getBanchansForCuration(c, loc as Locale).length >= 2
    );
    const validCollections = getAllCollections(loc as Locale, true);
    return validCurations.length > 0 || validCollections.length > 0;
  });

  if (hotAvailableLocales.length > 0) {
    const hotListAlts: { languages: Record<string, string> } = { languages: {} };
    hotAvailableLocales.forEach((l) => {
      hotListAlts.languages[l] = `${baseUrl}/${l}/hot`;
    });
    hotListAlts.languages['x-default'] = `${baseUrl}/${hotAvailableLocales.includes('ko') ? 'ko' : hotAvailableLocales[0]}/hot`;

    hotAvailableLocales.forEach((loc) => {
      sitemapEntries.push({
        url: `${baseUrl}/${loc}/hot`,
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: hotListAlts,
      });

      const validCurations = getAllCurations().filter(
        (c) => getBanchansForCuration(c, loc as Locale).length >= 2
      );
      validCurations.forEach((cur) => {
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/hot/${cur.slug}`,
          changeFrequency: 'monthly',
          priority: 0.8,
        });
      });

      getAllCollections(loc as Locale, true).forEach((col) => {
        const detailLastMod = latestDate([col.modified_date]);
        sitemapEntries.push({
          url: `${baseUrl}/${loc}/hot/${col.slug}`,
          ...(detailLastMod ? { lastModified: detailLastMod } : {}),
          changeFrequency: 'monthly',
          priority: 0.8,
        });
      });
    });
  }

  // /articles (한식의 철학): 본문 번역이 완료된 ko, en, ja, zh만 포함
  const articleLocales = ['ko', 'en', 'ja', 'zh'];
  const articlesList = getAllArticles();
  const articleHubAlts: { languages: Record<string, string> } = { languages: {} };
  articleLocales.forEach((l) => {
    articleHubAlts.languages[l] = `${baseUrl}/${l}/articles`;
  });
  articleHubAlts.languages['x-default'] = `${baseUrl}/ko/articles`;

  articleLocales.forEach((loc) => {
    sitemapEntries.push({
      url: `${baseUrl}/${loc}/articles`,
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: articleHubAlts,
    });
    articlesList.forEach((art) => {
      const alts: { languages: Record<string, string> } = { languages: {} };
      articleLocales.forEach((l) => {
        alts.languages[l] = `${baseUrl}/${l}/articles/${art.slug}`;
      });
      alts.languages['x-default'] = `${baseUrl}/ko/articles/${art.slug}`;
      sitemapEntries.push({
        url: `${baseUrl}/${loc}/articles/${art.slug}`,
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: alts,
      });
    });
  });

  // /banchan-guide (반찬의 이해): 8개 언어 모두 메타·본문 번역 완료
  const guideHubAlts: { languages: Record<string, string> } = { languages: {} };
  locales.forEach((l) => {
    guideHubAlts.languages[l] = `${baseUrl}/${l}/banchan-guide`;
  });
  guideHubAlts.languages['x-default'] = `${baseUrl}/ko/banchan-guide`;

  locales.forEach((loc) => {
    sitemapEntries.push({
      url: `${baseUrl}/${loc}/banchan-guide`,
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: guideHubAlts,
    });
    BANCHAN_GUIDE_ARTICLES.forEach((art) => {
      const alts: { languages: Record<string, string> } = { languages: {} };
      locales.forEach((l) => {
        alts.languages[l] = `${baseUrl}/${l}/banchan-guide/${art.slug}`;
      });
      alts.languages['x-default'] = `${baseUrl}/ko/banchan-guide/${art.slug}`;
      sitemapEntries.push({
        url: `${baseUrl}/${loc}/banchan-guide/${art.slug}`,
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: alts,
      });
    });
  });

  // /experience (한식 체험): 번역이 완성된 ko, en만 포함
  const expLocales = ['ko', 'en'];
  const expHubAlts: { languages: Record<string, string> } = { languages: {} };
  expLocales.forEach((l) => {
    expHubAlts.languages[l] = `${baseUrl}/${l}/experience`;
  });
  expHubAlts.languages['x-default'] = `${baseUrl}/ko/experience`;

  const expSubPaths = [
    ...festivalsData.map((f) => `/experience/festivals/${f.slug}`),
    ...culinaryToursData.map((t) => `/experience/tours/${t.slug}`),
    ...academicEventsData.map((e) => `/experience/events/${e.slug}`),
  ];

  expLocales.forEach((loc) => {
    sitemapEntries.push({
      url: `${baseUrl}/${loc}/experience`,
      changeFrequency: 'weekly',
      priority: 0.7,
      alternates: expHubAlts,
    });
    expSubPaths.forEach((sub) => {
      const alts: { languages: Record<string, string> } = { languages: {} };
      expLocales.forEach((l) => {
        alts.languages[l] = `${baseUrl}/${l}${sub}`;
      });
      alts.languages['x-default'] = `${baseUrl}/ko${sub}`;
      sitemapEntries.push({
        url: `${baseUrl}/${loc}${sub}`,
        changeFrequency: 'monthly',
        priority: 0.6,
        alternates: alts,
      });
    });
  });

  return sitemapEntries;
}
