const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '../../');
const GENERATED_DIR = path.join(ROOT_DIR, 'data/generated');

console.log("=== Start Auto-Linking Engine ===");
const startTime = Date.now();

const banchanData = JSON.parse(fs.readFileSync(path.join(GENERATED_DIR, 'banchan.json'), 'utf-8'));
const ingredientsPath = path.join(GENERATED_DIR, 'ingredients.json');
const ingredientsData = fs.existsSync(ingredientsPath)
  ? JSON.parse(fs.readFileSync(ingredientsPath, 'utf-8'))
  : [];
const basicCookingPath = path.join(GENERATED_DIR, 'basic-cooking.json');
const basicCookingData = fs.existsSync(basicCookingPath)
  ? JSON.parse(fs.readFileSync(basicCookingPath, 'utf-8'))
  : null;
const philosophyConcepts = require('../generated/philosophy_concepts').default;
const { articles: originalArticles } = require('../../src/data/articles');

interface DictEntry {
  term: string;
  url: string;
  targetId: string;
  kind: 'banchan' | 'concept' | 'ingredient' | 'dish' | 'story';
  dishCategory?: 'banchan' | 'main_dish' | 'dessert';
}

interface LinkSourceInfo {
  id: string;
  title: string;
  url: string;
  type: 'dish' | 'banchan' | 'article' | 'story' | 'cooking_method' | 'ingredient';
  dishCategory?: 'banchan' | 'main_dish' | 'dessert';
  section?: string;
}

const locales = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

const dict: Record<string, DictEntry[]> = {
  ko: [], en: [], ja: [], zh: [], es: [], ar: [], ru: [], fr: []
};
const ingredientDict: Record<string, DictEntry[]> = {
  ko: [], en: [], ja: [], zh: [], es: [], ar: [], ru: [], fr: []
};

function buildLocaleUrl(locale: string, internalPath: string): string {
  const clean = internalPath.startsWith('/') ? internalPath : `/${internalPath}`;
  return `/${locale}${clean}`;
}

function getDishInternalPath(b: any): string {
  if (b?.course === 'staple') return `/staple/${b.slug}`;
  if (b?.course === 'dessert') return `/dessert/${b.slug}`;
  return `/banchan/${b.slug}`;
}

function getDishCategory(b: any): 'main_dish' | 'dessert' | 'banchan' {
  if (b?.course === 'staple') return 'main_dish';
  if (b?.course === 'dessert') return 'dessert';
  return 'banchan';
}

const KO_DISH_LINK_EXCLUDED_TERMS: Record<string, Set<string>> = {
  gimbap: new Set(['김쌈밥']),
};

// 1. Build Dictionary from Banchan & Staple (only for published dishes & locales where the dish page exists)
banchanData.forEach((b: any) => {
  if (b.is_published !== true) return;
  const avail = Array.isArray(b.availableLocales) ? b.availableLocales : [];
  locales.forEach((lang) => {
    if (!avail.includes(lang)) return;
    if (b.translations[lang]?.name) {
      const mainTerm = b.translations[lang].name;
      const targetUrl = buildLocaleUrl(lang, getDishInternalPath(b));
      if (mainTerm.length >= 2) {
        dict[lang].push({
          term: mainTerm,
          url: targetUrl,
          targetId: b.slug,
          kind: 'banchan'
        });
      }
      if (b.translations[lang].alt_names) {
        b.translations[lang].alt_names.forEach((alt: string) => {
          // 한국어 본문에서 로마자/영어 별명(예: Gim-bugak, Patjuk)이 일반 영문자·경로에 오탐되지 않도록 제외
          if (lang === 'ko' && !/[가-힣]/.test(alt)) return;
          if (lang === 'ko' && KO_DISH_LINK_EXCLUDED_TERMS[b.slug]?.has(alt)) return;
          if (alt.length >= 2) {
            dict[lang].push({
              term: alt,
              url: targetUrl,
              targetId: b.slug,
              kind: 'banchan'
            });
          }
        });
      }
    }
  });
});

// 2. Build Dictionary from Philosophy Concepts
Object.values(philosophyConcepts).forEach((concept: any) => {
  locales.forEach((lang) => {
    const term =
      lang === 'ko'
        ? concept.name_ko
        : lang === 'en'
          ? concept.name_en
          : concept[`name_${lang}`] || concept.name_en;
    if (term && term.length >= 2) {
      dict[lang].push({
        term,
        url: buildLocaleUrl(lang, `/articles/${concept.code}`),
        targetId: concept.code,
        kind: 'concept'
      });
    }
  });
});

// 3. Build Dictionary from Ingredients (all 116 items, supporting 1-char Korean ingredients)
const KO_CULINARY_ALIASES: Record<string, string[]> = {
  radish: ['무말랭이'],
  pollack: ['북어채'],
  'red-chili-pepper': ['고추'],
};

const KO_LINK_EXCLUDED_TERMS: Record<string, Set<string>> = {
  'razor-clam': new Set(['맛']),
  'oyster': new Set(['꿀']),
  'green-onion': new Set(['실파']),
  'wheat': new Set(['진말(眞末)']),
  'bok-choy': new Set(['숭채(菘菜)']),
  'dolnamul': new Set(['돌미나리']),
  'green-laver': new Set(['파래김']),
  'whole-sesame': new Set(['깨']),
  'egg-yolk-jidan': new Set(['황백지단(黃白)', '황백지단']),
  'egg-white-jidan': new Set(['황백지단(黃白)', '황백지단']),
  'sseumbagwi': new Set(['고채(苦菜)', '고채']),
  'godeulppaegi': new Set(['고채(苦菜)', '고채']),
};

const KO_EXCLUDED_SINGLE_CHAR_ALIASES = new Set([
  '솔', '졸', '외', '알', '짐', '톨', '섭', '심', '삼', '돔', '취'
]);

ingredientsData.forEach((ing: any) => {
  if (ing.is_published !== true) return;
  // '물'(water)은 name과 alt_names 모두 자동 링크 대상에서 제외
  if (ing.slug === 'water') return;
  const avail = Array.isArray(ing.availableLocales) ? ing.availableLocales : [];
  locales.forEach((lang) => {
    if (!avail.includes(lang)) return;
    const trans = ing.translations?.[lang];
    if (!trans?.name) return;

    const targetUrl = buildLocaleUrl(lang, `/ingredients/${ing.section}/${ing.slug}`);
    const terms = new Set<string>();
    terms.add(trans.name);
    if (Array.isArray(trans.alt_names)) {
      trans.alt_names.forEach((a: string) => {
        if (a && a.trim()) terms.add(a.trim());
      });
    }
    if (lang === 'ko' && KO_CULINARY_ALIASES[ing.slug]) {
      KO_CULINARY_ALIASES[ing.slug].forEach((a) => terms.add(a));
    }

    terms.forEach((term) => {
      if (lang === 'ko' && KO_LINK_EXCLUDED_TERMS[ing.slug]?.has(term)) return;
      if (lang === 'ko' && term !== trans.name && KO_EXCLUDED_SINGLE_CHAR_ALIASES.has(term)) return;
      const entry: DictEntry = {
        term,
        url: targetUrl,
        targetId: ing.slug,
        kind: 'ingredient'
      };
      ingredientDict[lang].push(entry);
      // 일반 본문(요약/철학 글) 자동 링크에서는 2글자 이상만 사용해 오탐 방지
      if (term.length >= 2) {
        dict[lang].push(entry);
      }
    });
  });
});

// Sort dictionaries by term length descending (Longer matches first; on ties, ingredient beats dish/banchan)
locales.forEach((lang) => {
  dict[lang].sort((a, b) => {
    const lenDiff = b.term.length - a.term.length;
    if (lenDiff !== 0) return lenDiff;
    if (a.kind === 'ingredient' && b.kind !== 'ingredient') return -1;
    if (a.kind !== 'ingredient' && b.kind === 'ingredient') return 1;
    return 0;
  });
  ingredientDict[lang].sort((a, b) => b.term.length - a.term.length);
});

console.log(`Dictionary built. KO general=${dict.ko.length}, ingredients=${ingredientDict.ko.length} terms.`);

// Back References Tracker
const backRefs: Record<string, LinkSourceInfo[]> = {};

function addBackRef(targetId: string, sourceInfo: LinkSourceInfo) {
  if (!backRefs[targetId]) backRefs[targetId] = [];
  if (!backRefs[targetId].find((r) => r.url === sourceInfo.url)) {
    backRefs[targetId].push(sourceInfo);
  }
}

function applyLinks(
  text: string,
  locale: string,
  sourceInfo: LinkSourceInfo,
  entries: DictEntry[],
  options?: { maxLinks?: number; allowCulinaryPrefix?: boolean; skipBackRef?: boolean }
): string {
  if (!text) return text;

  const maxLinks = options?.maxLinks ?? 10;
  const allowCulinaryPrefix = options?.allowCulinaryPrefix ?? false;
  const skipBackRef = options?.skipBackRef ?? false;
  let linkedTermsCount = 0;

  const parts: { text: string; linkable: boolean }[] = [];
  // 마크다운 링크 [...](...), 코드 블록/인라인 코드, http(s) URL, /로 시작하는 경로, 마크다운 제목은 자동 링크 제외
  const skipRegex = /```[\s\S]*?```|`[^`\n]*`|\[[^\]\n]*\]\([^)\n]*\)|https?:\/\/[^\s)>\]"']+|(?<=^|[\s(\["'=:>])\/[a-zA-Z0-9_-][a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*|^#+ .*$/gm;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = skipRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ text: text.substring(lastIdx, match.index), linkable: true });
    }
    parts.push({ text: match[0], linkable: false });
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < text.length) {
    parts.push({ text: text.substring(lastIdx), linkable: true });
  }

  for (const entry of entries) {
    if (linkedTermsCount >= maxLinks) break;
    if (entry.targetId === sourceInfo.id && !(sourceInfo.type === 'dish' && entry.kind === 'ingredient')) continue;
    if (entry.term === sourceInfo.title && !(sourceInfo.type === 'dish' && entry.kind === 'ingredient')) continue;

    const escapedTerm = entry.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isSingleChar = entry.term.length === 1;

    // 1글자 식재료(무, 파, 배, 김, 굴, 톳 등)는 앞뒤가 한글이 아닌 경우에만 매칭해 오탐 방지
    // 2글자 이상 재료 목록에서는 잔멸치, 건새우, 통마늘 등 요리 접두어 뒤 매칭 허용
    const prefix =
      allowCulinaryPrefix && !isSingleChar && locale === 'ko'
        ? `(^|[^a-zA-Z0-9가-힣]|잔|건|생|통)`
        : `(^|[^a-zA-Z0-9가-힣])`;

    const suffix = isSingleChar
      ? `(?=[^a-zA-Z0-9가-힣]|$|은|는|이|가|을|를|과|와|의|로|으로|에|에서|도|만)`
      : `(?=[^a-zA-Z0-9가-힣]|$|은|는|이|가|을|를|과|와|의|로|으로|에|에서|에게|도|만|까지|마저|조차|부터|이나|나|다|라는|라고|면|서|며|고|채)`;

    const termRegex = new RegExp(`${prefix}(${escapedTerm})${suffix}`, 'ig');

    let matchedThisTerm = false;
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].linkable && !matchedThisTerm) {
        termRegex.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = termRegex.exec(parts[i].text)) !== null) {
          const beforeText = parts[i].text.substring(0, m.index) + m[1];
          const afterText = parts[i].text.substring(m.index + m[0].length);

          // 한국어 '가지'(eggplant) 동음이의어 오탐 방지: 수량사/관형어 뒤 또는 동사 '가지다' 활용형 제외
          if (locale === 'ko' && entry.targetId === 'eggplant') {
            const isCountOrModifier = /(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|서른|마흔|쉰|예순|일흔|여든|아흔|백|천|만|여러|몇|이|그|저|무슨|어떤|모든|각|온갖|별|수십|수백|나누어|함께|\d+)\s+$/.test(beforeText);
            const isVerbConjugation = /^(?:며|고|게|지|면|서|려|던|니|자)/.test(afterText);
            if (isCountOrModifier || isVerbConjugation) {
              continue;
            }
          }

          // 한국어 '고추'(red-chili-pepper) 링크 전용 별칭: 복합어(고추가루, 고추기름, 고추장, 고추냉이 등) 오탐 방지
          if (locale === 'ko' && entry.targetId === 'red-chili-pepper' && m[2] === '고추') {
            const isCompound = /^(?:장|가루|기름|냉이|부각|장아찌|잎|씨|모종)/.test(afterText);
            if (isCompound) {
              continue;
            }
          }

          // 한국어 '석이'(seogi-mushroom) 오탐 방지: 숫자나 수량어 뒤의 곡식 단위 '석' 제외 (예: "1천 석이", "몇 석이")
          if (locale === 'ko' && entry.targetId === 'seogi-mushroom' && m[2] === '석이') {
            const isGrainUnit = /(?:천|만|백|억|조|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|서른|마흔|쉰|예순|일흔|여든|아흔|여러|몇|\d)\s+$/.test(beforeText);
            if (isGrainUnit) {
              continue;
            }
          }

          const before = beforeText;
          const link = `[${m[2]}](${entry.url})`;
          const after = afterText;

          matchedThisTerm = true;
          linkedTermsCount++;
          if (!skipBackRef) {
            addBackRef(entry.targetId, sourceInfo);
          }

          const subParts: { text: string; linkable: boolean }[] = [];
          if (before) subParts.push({ text: before, linkable: true });
          subParts.push({ text: link, linkable: false });
          if (after) subParts.push({ text: after, linkable: true });
          parts.splice(i, 1, ...subParts);
          i += subParts.length - 1;
          break;
        }
      }
    }
  }

  return parts.map((p) => p.text).join('');
}

// 1. Process Banchan (summary + ingredients[] -> ingredient pages + dish backRefs)
const linkedBanchanData = JSON.parse(JSON.stringify(banchanData));
linkedBanchanData.forEach((b: any) => {
  const avail = Array.isArray(b.availableLocales) ? b.availableLocales : [];
  locales.forEach((lang) => {
    if (!avail.includes(lang)) return;
    const trans = b.translations?.[lang];
    if (!trans) return;

    const dishSource: LinkSourceInfo = {
      id: b.slug,
      title: trans.name,
      url: buildLocaleUrl(lang, getDishInternalPath(b)),
      type: 'dish',
      dishCategory: getDishCategory(b)
    };

    const skipBackRef = b.is_published !== true;

    if (trans.summary) {
      trans.summary = applyLinks(trans.summary, lang, dishSource, dict[lang], {
        maxLinks: 10,
        allowCulinaryPrefix: false,
        skipBackRef
      });
    }

    if (Array.isArray(trans.ingredients) && trans.ingredients.length > 0) {
      trans.ingredients = trans.ingredients.map((line: string) =>
        applyLinks(line, lang, dishSource, ingredientDict[lang], {
          maxLinks: 20,
          allowCulinaryPrefix: true,
          skipBackRef
        })
      );
    }
  });
});

// 2. Process Articles
const linkedArticlesContent: Record<string, Record<string, string>> = {};
originalArticles.forEach((art: any) => {
  linkedArticlesContent[art.slug] = {};
  locales.forEach((lang) => {
    const originalContent = (art.content as any)[lang] || (art.content as any)['en'];
    if (originalContent) {
      linkedArticlesContent[art.slug][lang] = applyLinks(
        originalContent,
        lang,
        {
          id: art.slug,
          title: (art.title as any)[lang] || (art.title as any)['en'],
          url: buildLocaleUrl(lang, `/articles/${art.slug}`),
          type: 'article'
        },
        dict[lang],
        { maxLinks: 10, allowCulinaryPrefix: false }
      );
    }
  });
});

fs.writeFileSync(path.join(GENERATED_DIR, 'banchan_linked.json'), JSON.stringify(linkedBanchanData, null, 2));
fs.writeFileSync(path.join(GENERATED_DIR, 'articles_linked.json'), JSON.stringify(linkedArticlesContent, null, 2));

// 3. Process Basic Cooking Methods (bidirectional ingredient backrefs, seasoning table links, published dish links)
if (basicCookingData) {
  const linkedBasicCooking = JSON.parse(JSON.stringify(basicCookingData));

  // Build published-only dish dictionary (abstracted by dishCategory for future main_dish / dessert expansion)
  const publishedDishDict: Record<string, DictEntry[]> = {
    ko: [], en: [], ja: [], zh: [], es: [], ar: [], ru: [], fr: []
  };
  banchanData.forEach((b: any) => {
    if (b.is_published !== true) return;
    const avail = Array.isArray(b.availableLocales) ? b.availableLocales : [];
    locales.forEach((lang) => {
      if (!avail.includes(lang)) return;
      const tr = b.translations?.[lang];
      if (!tr?.name) return;
      const targetUrl = buildLocaleUrl(lang, getDishInternalPath(b));
      publishedDishDict[lang].push({
        term: tr.name,
        url: targetUrl,
        targetId: b.slug,
        kind: 'dish',
        dishCategory: getDishCategory(b),
      });
      if (Array.isArray(tr.alt_names)) {
        tr.alt_names.forEach((alt: string) => {
          if (lang === 'ko' && !/[가-힣]/.test(alt)) return;
          if (alt && alt.length >= 2) {
            publishedDishDict[lang].push({
              term: alt,
              url: targetUrl,
              targetId: b.slug,
              kind: 'dish',
              dishCategory: getDishCategory(b),
            });
          }
        });
      }
    });
  });
  locales.forEach((lang) => {
    publishedDishDict[lang].sort((a, b) => b.term.length - a.term.length);
  });

  // 3-A. Register cooking_method back-references for every related_ingredients slug
  (linkedBasicCooking.items || []).forEach((item: any) => {
    const relIngs: string[] = Array.isArray(item.related_ingredients) ? item.related_ingredients : [];
    locales.forEach((lang) => {
      const tr = item.translations?.[lang] || {};
      const koTr = item.translations?.ko || {};
      const enTr = item.translations?.en || {};
      const title =
        tr.name ||
        (lang !== 'ko' ? (enTr.aka?.[0] || koTr.name) : koTr.name) ||
        item.slug;
      const sourceInfo: LinkSourceInfo = {
        id: item.slug,
        title,
        url: buildLocaleUrl(lang, `/cooking-methods/${item.section}/${item.slug}`),
        type: 'cooking_method',
        section: item.section,
      };
      relIngs.forEach((ingSlug) => {
        addBackRef(ingSlug, sourceInfo);
      });

      // 3-B. Link published dishes in `uses` field (only is_published=true dishes!)
      if (tr.uses && publishedDishDict[lang].length > 0) {
        tr.uses = applyLinks(tr.uses, lang, sourceInfo, publishedDishDict[lang], {
          maxLinks: 10,
          allowCulinaryPrefix: false,
        });
      }
    });
  });

  // 3-C. Link 4-1 기본 양념 이해하기 table rows to /ingredients/seasoning/{slug}
  const SEASONING_TABLE_LINKS: [string, string][] = [
    ['국간장', '/ko/ingredients/seasoning/ganjang'],
    ['양조간장', '/ko/ingredients/seasoning/ganjang'],
    ['진간장', '/ko/ingredients/seasoning/ganjang'],
    ['된장', '/ko/ingredients/seasoning/doenjang'],
    ['고추장', '/ko/ingredients/seasoning/gochujang'],
    ['고춧가루', '/ko/ingredients/seasoning/chili-powder'],
    ['설탕', '/ko/ingredients/seasoning/sugar'],
    ['물엿·조청', '/ko/ingredients/seasoning/jocheong'],
    ['꿀', '/ko/ingredients/seasoning/honey'],
    ['참기름', '/ko/ingredients/seasoning/sesame-oil'],
    ['들기름', '/ko/ingredients/seasoning/perilla-oil'],
    ['깨소금', '/ko/ingredients/seasoning/sesame-seed'],
    ['마늘', '/ko/ingredients/seasoning/garlic'],
    ['생강', '/ko/ingredients/seasoning/ginger'],
  ];

  const publishedIngredientUrls = new Set<string>();
  ingredientsData.forEach((ing: any) => {
    if (ing.is_published === true) {
      publishedIngredientUrls.add(`/ko/ingredients/${ing.section}/${ing.slug}`);
    }
  });

  (linkedBasicCooking.tables || []).forEach((tbl: any) => {
    if (tbl.table_id === 'TBL-SAU-01' && tbl.locale === 'ko' && tbl.markdown) {
      const rows = tbl.markdown.split('\n');
      tbl.markdown = rows
        .map((line: string, idx: number) => {
          if (idx < 2 || !line.startsWith('|')) return line;
          const cells = line.split('|');
          if (cells.length < 4) return line;
          let col1 = cells[1];
          // Special case: 향신채(파·마늘·생강) -> link only published ingredients
          if (col1.includes('향신채(파·마늘·생강)')) {
            const pa = publishedIngredientUrls.has('/ko/ingredients/seasoning/green-onion')
              ? '[파](/ko/ingredients/seasoning/green-onion)'
              : '파';
            const ma = publishedIngredientUrls.has('/ko/ingredients/seasoning/garlic')
              ? '[마늘](/ko/ingredients/seasoning/garlic)'
              : '마늘';
            const sa = publishedIngredientUrls.has('/ko/ingredients/seasoning/ginger')
              ? '[생강](/ko/ingredients/seasoning/ginger)'
              : '생강';
            col1 = col1.replace('향신채(파·마늘·생강)', `향신채(${pa}·${ma}·${sa})`);
          } else {
            for (const [term, url] of SEASONING_TABLE_LINKS) {
              if (publishedIngredientUrls.has(url) && col1.includes(term) && !col1.includes(`[${term}](`)) {
                col1 = col1.replace(term, `[${term}](${url})`);
              }
            }
          }
          cells[1] = col1;
          return cells.join('|');
        })
        .join('\n');
    }
  });

  // 3-D. Link Obangsaek garnishes mentioned in garnish-prep section tips
  const garnishSec = (linkedBasicCooking.sections || []).find((s: any) => s.section_id === 'garnish-prep');
  if (garnishSec?.translations?.ko?.tips?.length) {
    const GARNISH_LINKS: [string, string][] = [
      ['실고추', '/ko/ingredients/garnish/shredded-red-chili'],
      ['잣', '/ko/ingredients/garnish/pine-nut'],
      ['석이버섯', '/ko/ingredients/main/seogi-mushroom'],
      ['석이채', '/ko/ingredients/main/seogi-mushroom'],
      ['미나리', '/ko/ingredients/main/water-dropwort'],
      ['대추', '/ko/ingredients/main/jujube'],
      ['은행', '/ko/ingredients/garnish/ginkgo-nut'],
    ];
    garnishSec.translations.ko.tips = garnishSec.translations.ko.tips.map((t: string) => {
      let out = t;
      for (const [term, url] of GARNISH_LINKS) {
        if (publishedIngredientUrls.has(url) && out.includes(term) && !out.includes(`[${term}](`)) {
          out = out.replace(term, `[${term}](${url})`);
        }
      }
      return out;
    });
  }

  fs.writeFileSync(
    path.join(GENERATED_DIR, 'basic-cooking_linked.json'),
    JSON.stringify(linkedBasicCooking, null, 2)
  );
  console.log(`Saved: basic-cooking_linked.json (published dish terms KO=${publishedDishDict.ko.length})`);
}

// 4. Process Stories
const storiesFile = path.join(GENERATED_DIR, 'stories.json');
const publishedStories: any[] = [];
if (fs.existsSync(storiesFile)) {
  const rawStories = JSON.parse(fs.readFileSync(storiesFile, 'utf8'));
  const linkedStories: Record<string, Record<string, string>> = {};
  for (const story of rawStories) {
    if (story.status !== 'published' || story.is_published !== true) continue;
    publishedStories.push(story);
    linkedStories[story.slug] = {};
    const relIngs: string[] = Array.isArray(story.related_ingredients) ? story.related_ingredients : [];
    for (const lang of Object.keys(story.translations || {})) {
      const tr = story.translations[lang];
      if (!tr || !tr.body) continue;
      const storySource: LinkSourceInfo = {
        id: story.id,
        title: tr.title || '',
        url: buildLocaleUrl(lang, `/story/${story.slug}`),
        type: 'story',
      };
      linkedStories[story.slug][lang] = applyLinks(
        tr.body,
        lang,
        storySource,
        dict[lang] || [],
        { maxLinks: 12 }
      );
      relIngs.forEach((ingSlug) => {
        if (ingSlug) addBackRef(ingSlug, storySource);
      });
    }
  }
  fs.writeFileSync(path.join(GENERATED_DIR, 'stories_linked.json'), JSON.stringify(linkedStories, null, 2));
}

// 5. Process Ingredients (summary auto-linking -> ingredients_linked.json)
const STORY_LINK_PHRASES: Record<string, Record<string, string[]>> = {
  'gochu-when-did-chili-arrive': {
    ko: ['전래 시기는 아직 논쟁 중입니다', '전래 시기'],
  },
};

const linkedIngredientsSummary: Record<string, Record<string, string>> = {};
for (const ing of ingredientsData) {
  if (ing.is_published !== true) continue;
  const avail = Array.isArray(ing.availableLocales) ? ing.availableLocales : [];
  linkedIngredientsSummary[ing.slug] = {};
  for (const lang of avail) {
    const tr = ing.translations?.[lang];
    if (!tr?.summary) continue;

    // Include related published story triggers first, then general dictionary
    const storyEntries: DictEntry[] = [];
    for (const story of publishedStories) {
      const relIngs: string[] = Array.isArray(story.related_ingredients) ? story.related_ingredients : [];
      if (!relIngs.includes(ing.slug)) continue;
      const str = story.translations?.[lang];
      if (!str?.title || !str?.body) continue;
      const sUrl = buildLocaleUrl(lang, `/story/${story.slug}`);
      const phrases = STORY_LINK_PHRASES[story.slug]?.[lang] || [];
      for (const phrase of phrases) {
        storyEntries.push({
          term: phrase,
          url: sUrl,
          targetId: story.slug,
          kind: 'story',
        });
      }
      if (str.title.length >= 2) {
        storyEntries.push({
          term: str.title,
          url: sUrl,
          targetId: story.slug,
          kind: 'story',
        });
      }
    }

    const combinedDict = [...storyEntries, ...(dict[lang] || [])];
    const ingSource: LinkSourceInfo = {
      id: ing.slug,
      title: tr.name || ing.slug,
      url: buildLocaleUrl(lang, `/ingredients/${ing.section}/${ing.slug}`),
      type: 'ingredient',
    };
    linkedIngredientsSummary[ing.slug][lang] = applyLinks(tr.summary, lang, ingSource, combinedDict, {
      maxLinks: 10,
      allowCulinaryPrefix: false,
    });
  }
}
fs.writeFileSync(
  path.join(GENERATED_DIR, 'ingredients_linked.json'),
  JSON.stringify(linkedIngredientsSummary, null, 2)
);

// 6. Process Collections
const collectionsFile = path.join(GENERATED_DIR, 'collections.json');
if (fs.existsSync(collectionsFile)) {
  const rawCollections = JSON.parse(fs.readFileSync(collectionsFile, 'utf8'));
  const linkedCollections: Record<string, Record<string, { body: string; faqs: { question: string; answer: string }[] }>> = {};
  for (const col of rawCollections) {
    if (col.status !== 'published') continue;
    linkedCollections[col.slug] = {};
    for (const lang of Object.keys(col.translations || {})) {
      const tr = col.translations[lang];
      if (!tr) continue;
      const sourceInfo: LinkSourceInfo = {
        id: col.id,
        title: tr.title || '',
        url: buildLocaleUrl(lang, `/hot/${col.slug}`),
        type: 'article',
      };
      const linkedBody = tr.body
        ? applyLinks(tr.body, lang, sourceInfo, dict[lang] || [], { maxLinks: 12 })
        : '';
      const linkedFaqs = Array.isArray(tr.faqs)
        ? tr.faqs.map((faq: { question: string; answer: string }) => ({
            question: faq.question,
            answer: applyLinks(faq.answer, lang, sourceInfo, dict[lang] || [], { maxLinks: 4 }),
          }))
        : [];
      linkedCollections[col.slug][lang] = {
        body: linkedBody,
        faqs: linkedFaqs,
      };
    }
  }
  fs.writeFileSync(path.join(GENERATED_DIR, 'collections_linked.json'), JSON.stringify(linkedCollections, null, 2));
}

// 7. Process Food Types (description auto-linking -> food_types_linked.json)
const foodTypesFile = path.join(GENERATED_DIR, 'food_types.json');
if (fs.existsSync(foodTypesFile)) {
  const rawFoodTypes = JSON.parse(fs.readFileSync(foodTypesFile, 'utf8'));
  const linkedFoodTypes = rawFoodTypes.map((ft: any) => {
    const nextTranslations: Record<string, any> = {};
    for (const lang of Object.keys(ft.translations || {})) {
      const tr = ft.translations[lang];
      if (!tr) continue;
      if (tr.description) {
        const ftSource: LinkSourceInfo = {
          id: ft.id,
          title: tr.label || ft.type_name || ft.id,
          url: buildLocaleUrl(lang, `/banchan/type/${ft.id}`),
          type: 'article',
        };
        // 세부유형 본문에서는 '가지'(eggplant) 자동 링크를 차단한다 ('두 가지', '여러 가지' 등 오탐 방지)
        const ftDict = (dict[lang] || []).filter((e) => e.targetId !== 'eggplant');
        nextTranslations[lang] = {
          ...tr,
          description: applyLinks(tr.description, lang, ftSource, ftDict, {
            maxLinks: 15,
            allowCulinaryPrefix: false,
            skipBackRef: true,
          }),
        };
      } else {
        nextTranslations[lang] = tr;
      }
    }
    return { ...ft, translations: nextTranslations };
  });
  fs.writeFileSync(path.join(GENERATED_DIR, 'food_types_linked.json'), JSON.stringify(linkedFoodTypes, null, 2));
}

fs.writeFileSync(path.join(GENERATED_DIR, 'back_references.json'), JSON.stringify(backRefs, null, 2));

const duration = Date.now() - startTime;
console.log(`=== Auto-Linking Completed in ${duration}ms ===`);
console.log(`Saved: banchan_linked.json, articles_linked.json, basic-cooking_linked.json, back_references.json`);
