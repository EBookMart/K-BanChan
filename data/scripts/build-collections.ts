const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { loadContentHashStore, saveContentHashStore, resolveModifiedDate } = require('./lib/content-hash');

const COLLECTIONS_XLSX = path.join(process.cwd(), 'data/source/collections.xlsx');
const REFS_XLSX = path.join(process.cwd(), 'data/source/references.xlsx');
const HOT_CURATIONS_JSON = path.join(process.cwd(), 'public/data/hot-curations.json');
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

function loadReservedHotSlugs(): Set<string> {
  const reserved = new Set<string>(['summer-korean-foods-10']);
  if (fs.existsSync(HOT_CURATIONS_JSON)) {
    const curations = JSON.parse(fs.readFileSync(HOT_CURATIONS_JSON, 'utf8'));
    for (const c of curations) {
      if (c.slug) reserved.add(String(c.slug).trim());
    }
  }
  return reserved;
}

function splitCollectionBody(rawBody: string): {
  introBody: string;
  faqs: { question: string; answer: string }[];
  extraNotes: string[];
} {
  const normalized = rawBody.replace(/\r\n/g, '\n').trim();
  const lines = normalized.split('\n');

  let mode: 'intro' | 'faq' | 'refs' = 'intro';
  const introLines: string[] = [];
  const faqLines: string[] = [];
  const refLines: string[] = [];

  for (const line of lines) {
    if (/^##\s+.*자주 묻는 질문/.test(line)) {
      mode = 'faq';
      continue;
    }
    if (/^##\s+(참고 자료|참고문헌)/.test(line)) {
      mode = 'refs';
      continue;
    }
    if (mode === 'intro') {
      introLines.push(line);
    } else if (mode === 'faq') {
      if (line.trim() === '---') continue;
      faqLines.push(line);
    } else if (mode === 'refs') {
      refLines.push(line);
    }
  }

  // Trim trailing --- from introLines
  while (introLines.length > 0 && (introLines[introLines.length - 1].trim() === '' || introLines[introLines.length - 1].trim() === '---')) {
    introLines.pop();
  }

  // Parse FAQs: bold **Question?** followed by answer lines
  const faqs: { question: string; answer: string }[] = [];
  let currentQ = '';
  let currentA: string[] = [];
  for (const line of faqLines) {
    const qMatch = line.trim().match(/^\*\*(.+?)\*\*$/);
    if (qMatch) {
      if (currentQ) {
        faqs.push({ question: currentQ, answer: currentA.join('\n').trim() });
      }
      currentQ = qMatch[1].trim();
      currentA = [];
    } else if (currentQ) {
      currentA.push(line);
    }
  }
  if (currentQ) {
    faqs.push({ question: currentQ, answer: currentA.join('\n').trim() });
  }

  // Non-KBC extra notes (e.g., 한국천문연구원)
  const extraNotes: string[] = [];
  for (const line of refLines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('- ')) continue;
    const content = trimmed.slice(2).trim();
    if (!/^KBC-\d+/.test(content)) {
      extraNotes.push(content);
    }
  }

  return {
    introBody: introLines.join('\n').trim(),
    faqs,
    extraNotes,
  };
}

function main() {
  if (!fs.existsSync(COLLECTIONS_XLSX)) {
    console.warn(`[경고] collections.xlsx가 없어 빈 collections.json을 생성합니다: ${COLLECTIONS_XLSX}`);
    fs.mkdirSync(GENERATED_DIR, { recursive: true });
    fs.writeFileSync(path.join(GENERATED_DIR, 'collections.json'), '[]');
    const emptyLocales: Record<string, number> = {};
    ALL_LANGS.forEach((l) => (emptyLocales[l] = 0));
    fs.writeFileSync(path.join(GENERATED_DIR, 'collection_locales.json'), JSON.stringify(emptyLocales, null, 2));
    return;
  }

  const validKbcIds = loadValidKbcIds();
  const reservedSlugs = loadReservedHotSlugs();
  const seenSlugs = new Set<string>();
  const hashStore = loadContentHashStore();

  const wb = xlsx.readFile(COLLECTIONS_XLSX);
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

  const collections: any[] = [];
  const localePublishedCounts: Record<string, number> = {};
  ALL_LANGS.forEach((l) => (localePublishedCounts[l] = 0));

  for (const row of metaRows) {
    const id = String(row.id || '').trim();
    const slug = String(row.slug || '').trim();
    if (!id || !slug) continue;

    if (reservedSlugs.has(slug)) {
      throw new Error(
        `[오류] collections.xlsx (${id} / ${slug}): 기존 hot-curations.json 또는 예약 슬러그와 중복됩니다.`
      );
    }
    if (seenSlugs.has(slug)) {
      throw new Error(`[오류] collections.xlsx: 중복된 slug 발견 -> ${slug}`);
    }
    seenSlugs.add(slug);

    const status = String(row.status || 'planned').trim().toLowerCase() === 'published' ? 'published' : 'planned';
    const is_published = parseBool(row.is_published);
    const season = String(row.season || '').trim() || undefined;
    const months = String(row.months || '').trim() || undefined;
    const feature_from = String(row.feature_from || '').trim() || undefined;
    const feature_to = String(row.feature_to || '').trim() || undefined;
    const published_date = String(row.published_date || '').trim() || undefined;
    const author = String(row.author || 'K-BanChan 편집부').trim() || 'K-BanChan 편집부';

    const items = String(row.items || '')
      .split(/[;,]/)
      .map((s: string) => s.trim())
      .filter(Boolean);
    const stories = String(row.stories || '')
      .split(/[;,]/)
      .map((s: string) => s.trim())
      .filter(Boolean);
    const refs = String(row.refs || '')
      .split(/[;,]/)
      .map((s: string) => s.trim())
      .filter(Boolean);

    const invalidRefs = refs.filter((code: string) => !validKbcIds.has(code));
    if (invalidRefs.length > 0) {
      throw new Error(
        `[오류] collections.xlsx (${id} / ${slug}): references.xlsx에 없는 KBC 식별기호 발견 -> ${invalidRefs.join(', ')}`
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
        .split(/[;\n,]/)
        .map((s: string) => s.trim())
        .filter(Boolean);

      if (title || description || body) {
        const parsed = splitCollectionBody(body);
        translations[lang] = {
          title,
          description,
          ...(parsed.introBody ? { body: parsed.introBody } : {}),
          ...(parsed.faqs.length > 0 ? { faqs: parsed.faqs } : {}),
          ...(parsed.extraNotes.length > 0 ? { extraNotes: parsed.extraNotes } : {}),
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
      season,
      months,
      feature_from,
      feature_to,
      items,
      stories,
      refs,
      author,
      translations,
    };

    const { modifiedDate } = resolveModifiedDate({
      store: hashStore,
      key: `collection:${id}`,
      payload: hashPayload,
      excelModifiedDate: String(row.modified_date || '').trim() || undefined,
    });

    collections.push({
      id,
      slug,
      status,
      is_published,
      ...(season ? { season } : {}),
      ...(months ? { months } : {}),
      ...(feature_from ? { feature_from } : {}),
      ...(feature_to ? { feature_to } : {}),
      ...(published_date ? { published_date } : {}),
      modified_date: modifiedDate,
      ...(items.length > 0 ? { items } : {}),
      ...(stories.length > 0 ? { stories } : {}),
      ...(refs.length > 0 ? { refs } : {}),
      author,
      translations,
    });
  }

  saveContentHashStore(hashStore);
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  fs.writeFileSync(path.join(GENERATED_DIR, 'collections.json'), JSON.stringify(collections, null, 2));
  fs.writeFileSync(path.join(GENERATED_DIR, 'collection_locales.json'), JSON.stringify(localePublishedCounts, null, 2));
  console.log(`collections.json 빌드 완료 (${collections.length}개 항목, 공개 언어별: ${JSON.stringify(localePublishedCounts)})`);
}

main();
