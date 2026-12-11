const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { loadContentHashStore, saveContentHashStore, resolveModifiedDate } = require('./lib/content-hash');

const STORIES_XLSX = path.join(process.cwd(), 'data/source/stories.xlsx');
const REFS_XLSX = path.join(process.cwd(), 'data/source/references.xlsx');
const GENERATED_DIR = path.join(process.cwd(), 'data/generated');
const ALL_LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

function parseBool(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.trim().toUpperCase() === 'TRUE';
  return false;
}

function loadValidKbcIds(): Set<string> {
  if (!fs.existsSync(REFS_XLSX)) {
    throw new Error(`[오류] references.xlsx 파일을 찾을 수 없습니다: ${REFS_XLSX}`);
  }
  const wb = xlsx.readFile(REFS_XLSX);
  const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }) as any[];
  const set = new Set<string>();
  for (const r of rows) {
    const code = String(r['식별기호'] || '').trim();
    if (code) set.add(code);
  }
  return set;
}

function main() {
  if (!fs.existsSync(STORIES_XLSX)) {
    console.warn(`[경고] stories.xlsx가 없어 빈 stories.json을 생성합니다: ${STORIES_XLSX}`);
    fs.writeFileSync(path.join(GENERATED_DIR, 'stories.json'), '[]');
    const emptyLocales: Record<string, number> = {};
    ALL_LANGS.forEach((l) => (emptyLocales[l] = 0));
    fs.writeFileSync(path.join(GENERATED_DIR, 'story_locales.json'), JSON.stringify(emptyLocales, null, 2));
    return;
  }

  const validKbcIds = loadValidKbcIds();
  const hashStore = loadContentHashStore();

  const wb = xlsx.readFile(STORIES_XLSX);
  const metaRows = xlsx.utils.sheet_to_json(wb.Sheets['_meta'], { defval: '' }) as any[];

  const langMaps: Record<string, Map<string, any>> = {};
  for (const lang of ALL_LANGS) {
    const m = new Map<string, any>();
    if (wb.Sheets[lang]) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets[lang], { defval: '' }) as any[];
      for (const r of rows) {
        const id = String(r.id || '').trim();
        if (id) m.set(id, r);
      }
    }
    langMaps[lang] = m;
  }

  const stories: any[] = [];
  const localePublishedCounts: Record<string, number> = {};
  ALL_LANGS.forEach((l) => (localePublishedCounts[l] = 0));

  for (const row of metaRows) {
    const id = String(row.id || '').trim();
    const slug = String(row.slug || '').trim();
    if (!id || !slug) continue;

    const status = String(row.status || 'planned').trim().toLowerCase() === 'published' ? 'published' : 'planned';
    const is_published = parseBool(row.is_published);
    const published_date = String(row.published_date || '').trim() || undefined;
    const author = String(row.author || 'K-BanChan 편집부').trim() || 'K-BanChan 편집부';

    const related_dishes = String(row.related_dishes || '')
      .split(/[;,]/)
      .map((s: string) => s.trim())
      .filter(Boolean);

    const related_ingredients = String(row.related_ingredients || '')
      .split(/[;,]/)
      .map((s: string) => s.trim())
      .filter(Boolean);

    const refs = String(row.refs || '')
      .split(';')
      .map((s: string) => s.trim())
      .filter(Boolean);

    const invalidRefs = refs.filter((code: string) => !validKbcIds.has(code));
    if (invalidRefs.length > 0) {
      throw new Error(
        `[오류] stories.xlsx (${id} / ${slug}): references.xlsx에 없는 KBC 식별기호 발견 -> ${invalidRefs.join(', ')}`
      );
    }

    const translations: Record<string, any> = {};
    for (const lang of ALL_LANGS) {
      const tRow = langMaps[lang].get(id);
      if (!tRow) continue;
      const title = String(tRow.title || '').trim();
      const description = String(tRow.description || '').trim();
      const body = String(tRow.body || '').trim();
      const keywords = String(tRow.keywords || '')
        .split(/[\n,]/)
        .map((s: string) => s.trim())
        .filter(Boolean);

      if (title || description || body) {
        if (description.length > 155) {
          console.warn(`[경고] stories.xlsx ${id} (${lang}): description이 155자를 초과합니다 (${description.length}자)`);
        }
        translations[lang] = {
          title,
          description,
          ...(body ? { body } : {}),
          ...(keywords.length > 0 ? { keywords } : {}),
        };
      }

      if (status === 'published' && is_published && title && body) {
        localePublishedCounts[lang] = (localePublishedCounts[lang] || 0) + 1;
      }
    }

    const hashPayload = {
      slug,
      status,
      related_dishes,
      related_ingredients,
      refs,
      author,
      translations,
    };

    const { modifiedDate } = resolveModifiedDate({
      store: hashStore,
      key: `story:${id}`,
      payload: hashPayload,
      excelModifiedDate: String(row.modified_date || '').trim() || undefined,
    });

    stories.push({
      id,
      slug,
      status,
      is_published,
      ...(published_date ? { published_date } : {}),
      modified_date: modifiedDate,
      ...(related_dishes.length > 0 ? { related_dishes } : {}),
      ...(related_ingredients.length > 0 ? { related_ingredients } : {}),
      ...(refs.length > 0 ? { refs } : {}),
      author,
      translations,
    });
  }

  saveContentHashStore(hashStore);
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  fs.writeFileSync(path.join(GENERATED_DIR, 'stories.json'), JSON.stringify(stories, null, 2));
  fs.writeFileSync(path.join(GENERATED_DIR, 'story_locales.json'), JSON.stringify(localePublishedCounts, null, 2));
  console.log(`stories.json 빌드 완료 (${stories.length}개 항목, 공개 언어별: ${JSON.stringify(localePublishedCounts)})`);
}

main();
