const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { loadContentHashStore, saveContentHashStore, resolveModifiedDate } = require('./lib/content-hash');

const BASIC_COOKING_DEFAULT_DATE = '2026-12-05';

const EXCEL_PATH = path.join(process.cwd(), 'data/source/basic-cooking.xlsx');
const REFERENCES_PATH = path.join(process.cwd(), 'data/source/references.xlsx');
const GENERATED_DIR = path.join(process.cwd(), 'data/generated');
const TYPES_DIR = path.join(process.cwd(), 'src/types');

const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'fr', 'ar', 'ru'] as const;

const KNOWN_SECTION_COLS = ['section_id', 'slug', 'order', 'refs', 'web_refs', 'is_published'];
const KNOWN_META_COLS = [
  'id', 'slug', 'section', 'group', 'order',
  'related_ingredients', 'related_methods', 'image_file',
  'refs', 'web_refs', 'is_published',
];
const KNOWN_LANG_COLS = [
  'id', 'name', 'aka', 'description', 'method',
  'ingredients_amount', 'spec', 'target', 'uses', 'tips', 'body',
];
const KNOWN_TABLE_COLS = ['table_id', 'section', 'locale', 'placement', 'order', 'title', 'markdown'];

function checkExcelLock(filePath: string, label: string) {
  const lockPath = path.join(path.dirname(filePath), `~$${path.basename(filePath)}`);
  let isLocked = false;
  if (fs.existsSync(lockPath)) {
    isLocked = true;
  } else if (fs.existsSync(filePath)) {
    try {
      const fd = fs.openSync(filePath, 'r+');
      fs.closeSync(fd);
    } catch (e: any) {
      if (e.code === 'EBUSY' || e.code === 'EPERM') isLocked = true;
    }
  }
  if (isLocked) {
    console.error(`[오류] ${label} 파일이 엑셀에서 열려 있습니다. 닫고 다시 실행하세요.`);
    process.exit(1);
  }
}

const parseBool = (val: any): boolean => {
  if (val === true || val === 1) return true;
  const s = String(val || '').trim().toLowerCase();
  return s === 'true' || s === '1';
};

const splitLines = (val: any): string[] => {
  if (!val) return [];
  return String(val)
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
};

const splitComma = (val: any): string[] => {
  if (!val) return [];
  return String(val)
    .split(/[,\r\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
};

const parseWebRefs = (val: any): { title: string; url: string }[] => {
  return splitLines(val)
    .map((line) => {
      const idx = line.indexOf('::');
      if (idx === -1) return { title: line, url: line };
      return {
        title: line.slice(0, idx).trim(),
        url: line.slice(idx + 2).trim(),
      };
    })
    .filter((x) => Boolean(x.url));
};

function readCellText(cell: any): string {
  if (!cell) return '';
  if (cell.t === 's') return String(cell.v ?? '').trim();
  if (cell.t === 'n') {
    // Preserve exact integer string for ISBNs/years; never emit scientific notation
    if (cell.w && !/[eE]/.test(cell.w)) return String(cell.w).trim();
    return String(Math.round(cell.v));
  }
  return String(cell.w ?? cell.v ?? '').trim();
}

function buildReferences() {
  if (!fs.existsSync(REFERENCES_PATH)) {
    throw new Error(`[오류] 서지 파일이 없습니다: ${REFERENCES_PATH}`);
  }
  checkExcelLock(REFERENCES_PATH, 'references.xlsx');

  const wb = xlsx.readFile(REFERENCES_PATH, { raw: true, cellText: true });
  const ws = wb.Sheets['도서목록'];
  if (!ws || !ws['!ref']) {
    throw new Error('[오류] references.xlsx에 "도서목록" 시트가 없습니다.');
  }

  const range = xlsx.utils.decode_range(ws['!ref']);
  const headers: string[] = [];
  for (let c = range.s.c; c <= range.e.c; c++) {
    headers.push(readCellText(ws[xlsx.utils.encode_cell({ r: 0, c })]));
  }

  const outRefs: Record<string, any> = {};
  const citationDiffs: { id: string; type: string; generated: string; stored: string }[] = [];
  let count = 0;

  for (let r = 1; r <= range.e.r; r++) {
    const row: Record<string, string> = {};
    headers.forEach((h, c) => {
      row[h] = readCellText(ws[xlsx.utils.encode_cell({ r, c })]);
    });

    const id = row['식별기호'];
    if (!id) continue;

    const type = row['자료유형'] || '';
    const title = row['타이틀'] || '';
    const author = row['저자'] || '';
    const publisher = row['출판사/발행처'] || '';
    const year = row['출판연도'] || '';
    const storedCitation = row['출처표기(웹용)'] || '';
    const pages = row['쪽수'] || '';
    const isbn = row['ISBN'] || '';
    const issn = row['ISSN'] || '';
    const verifiedStatus = row['서지확인'] || '';
    const note = row['비고'] || '';
    const isSet = note.toUpperCase() === 'SET';

    const useCornerQuotes = type === '논문' || type === '보고서·자료' || type === '사전항목';
    const formattedTitle = title ? (useCornerQuotes ? `「${title}」` : `『${title}』`) : '';

    const parts: string[] = [];
    if (author && author !== '저자미상') parts.push(author);
    if (formattedTitle) parts.push(formattedTitle);
    if (publisher) parts.push(publisher);
    if (year) parts.push(year);

    const citation = `[${id}] ${parts.join(', ')}`;
    if (storedCitation && citation !== storedCitation) {
      citationDiffs.push({ id, type, generated: citation, stored: storedCitation });
    }

    outRefs[id] = {
      id,
      type,
      title,
      author: author === '저자미상' ? '' : author,
      publisher,
      year,
      pages,
      isbn,
      issn,
      verified_status: verifiedStatus,
      note,
      is_set: isSet,
      citation,
    };
    count++;
  }

  fs.writeFileSync(
    path.join(GENERATED_DIR, 'references.json'),
    JSON.stringify(outRefs, null, 2),
    'utf-8'
  );

  console.log(`references.json 빌드 완료 (${count}건, 출처표기 불일치 ${citationDiffs.length}건)`);
  if (citationDiffs.length > 0) {
    console.log('--- [references.xlsx] 자동 생성 출처표기 vs 저장 열 불일치 목록 ---');
    citationDiffs.forEach((d) => {
      console.log(`  ${d.id} (${d.type}): 생성="${d.generated}" / 저장="${d.stored}"`);
    });
  }

  return outRefs;
}

function buildBasicCooking() {
  if (!fs.existsSync(GENERATED_DIR)) fs.mkdirSync(GENERATED_DIR, { recursive: true });
  if (!fs.existsSync(TYPES_DIR)) fs.mkdirSync(TYPES_DIR, { recursive: true });

  const refsMap = buildReferences();

  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`[오류] 엑셀 파일을 찾을 수 없습니다: ${EXCEL_PATH}`);
  }
  checkExcelLock(EXCEL_PATH, 'basic-cooking.xlsx');

  const wb = xlsx.readFile(EXCEL_PATH);

  const secSheetObj = wb.Sheets['_sections'];
  const metaSheetObj = wb.Sheets['_meta'];
  const tblSheetObj = wb.Sheets['_tables'];
  if (!secSheetObj || !metaSheetObj) {
    throw new Error('[오류] basic-cooking.xlsx에 _sections 또는 _meta 시트가 없습니다.');
  }

  const secRows = xlsx.utils.sheet_to_json(secSheetObj, { defval: '' }) as any[];
  const metaRows = xlsx.utils.sheet_to_json(metaSheetObj, { defval: '' }) as any[];
  const tblRows = tblSheetObj ? (xlsx.utils.sheet_to_json(tblSheetObj, { defval: '' }) as any[]) : [];

  if (secRows.length > 0) {
    const missing = KNOWN_SECTION_COLS.filter((c) => !(c in secRows[0]));
    if (missing.length > 0) throw new Error(`[오류] _sections 필수 컬럼 누락: ${missing.join(', ')}`);
  }
  if (metaRows.length > 0) {
    const missing = KNOWN_META_COLS.filter((c) => !(c in metaRows[0]));
    if (missing.length > 0) throw new Error(`[오류] _meta 필수 컬럼 누락: ${missing.join(', ')}`);
  }
  if (tblRows.length > 0) {
    const missing = KNOWN_TABLE_COLS.filter((c) => !(c in tblRows[0]));
    if (missing.length > 0) throw new Error(`[오류] _tables 필수 컬럼 누락: ${missing.join(', ')}`);
  }

  const langSheets: Record<string, Map<string, any>> = {};
  for (const lang of LANGS) {
    const sheet = wb.Sheets[lang];
    const rows = xlsx.utils.sheet_to_json(sheet || [], { defval: '' }) as any[];
    if (rows.length > 0) {
      const missing = KNOWN_LANG_COLS.filter((c) => !(c in rows[0]));
      if (missing.length > 0) throw new Error(`[오류] ${lang} 시트 필수 컬럼 누락: ${missing.join(', ')}`);
    }
    const map = new Map<string, any>();
    rows.forEach((r) => {
      const id = String(r.id || '').trim();
      if (id) map.set(id, r);
    });
    langSheets[lang] = map;
  }

  const assertRefsExist = (ownerLabel: string, refIds: string[]) => {
    const missing = refIds.filter((code) => !refsMap[code]);
    if (missing.length > 0) {
      throw new Error(`[오류] ${ownerLabel}: references.xlsx에 없는 KBC 식별기호 발견 -> ${missing.join(', ')}`);
    }
  };

  const buildTranslation = (lRow: any) => {
    const name = String(lRow?.name || '').trim();
    const aka = splitLines(lRow?.aka);
    const description = String(lRow?.description || '').trim();
    const method = splitLines(lRow?.method);
    const ingredients_amount = splitLines(lRow?.ingredients_amount);
    const spec = String(lRow?.spec || '').trim();
    const target = String(lRow?.target || '').trim();
    const uses = String(lRow?.uses || '').trim();
    const tips = splitLines(lRow?.tips);
    const body = String(lRow?.body || '').trim();

    const hasContent = Boolean(
      description ||
      method.length > 0 ||
      ingredients_amount.length > 0 ||
      spec ||
      target ||
      uses ||
      tips.length > 0 ||
      body
    );

    return {
      name,
      aka,
      description,
      method,
      ingredients_amount,
      spec,
      target,
      uses,
      tips,
      body,
      hasContent,
    };
  };

  const sectionRefsMap: Record<string, string[]> = {};

  const hashStore = loadContentHashStore();

  const outTables = tblRows
    .map((row) => ({
      table_id: String(row.table_id || '').trim(),
      section: String(row.section || '').trim(),
      locale: String(row.locale || 'ko').trim(),
      placement: (String(row.placement || 'top').trim() as 'top' | 'bottom'),
      order: Number(row.order || 0),
      title: String(row.title || '').trim(),
      markdown: String(row.markdown || '').trim(),
    }))
    .filter((t) => Boolean(t.table_id && t.markdown))
    .sort((a, b) => a.order - b.order);

  const outSections = secRows
    .map((row) => {
      const section_id = String(row.section_id || '').trim();
      const refs = splitComma(row.refs);
      assertRefsExist(`_sections(${section_id})`, refs);
      sectionRefsMap[section_id] = refs;

      const translations: Record<string, any> = {};
      const availableBodyLocales: string[] = [];

      for (const lang of LANGS) {
        const lRow = langSheets[lang].get(section_id);
        const tr = buildTranslation(lRow);
        const { hasContent, ...cleanTr } = tr;
        translations[lang] = cleanTr;
        if (hasContent) availableBodyLocales.push(lang);
      }

      const web_refs = parseWebRefs(row.web_refs);
      const is_published = parseBool(row.is_published);
      const slug = String(row.slug || '').trim();
      const secTables = outTables.filter((t) => t.section === section_id);

      const { modifiedDate } = resolveModifiedDate({
        store: hashStore,
        key: `basic-cooking:section:${section_id}`,
        payload: { slug, refs, web_refs, is_published, translations, tables: secTables },
        excelModifiedDate: row.modified_date,
        defaultDate: BASIC_COOKING_DEFAULT_DATE,
      });

      return {
        section_id,
        slug,
        order: Number(row.order || 0),
        refs,
        web_refs,
        is_published,
        modified_date: modifiedDate,
        translations,
        availableBodyLocales,
      };
    })
    .sort((a, b) => a.order - b.order);

  // If a section has tables in a locale (e.g. measuring), mark that locale as having body content
  outSections.forEach((sec) => {
    for (const lang of LANGS) {
      const hasTable = outTables.some((t) => t.section === sec.section_id && t.locale === lang);
      if (hasTable && !sec.availableBodyLocales.includes(lang)) {
        sec.availableBodyLocales.push(lang);
      }
    }
  });

  const outItems = metaRows
    .map((row) => {
      const id = String(row.id || '').trim();
      const section = String(row.section || '').trim();
      const ownRefs = splitComma(row.refs);
      const effectiveRefs = ownRefs.length > 0 ? ownRefs : (sectionRefsMap[section] || []);
      assertRefsExist(`_meta(${id})`, effectiveRefs);

      const imageFile = String(row.image_file || '').trim();

      const translations: Record<string, any> = {};
      const availableBodyLocales: string[] = [];

      for (const lang of LANGS) {
        const lRow = langSheets[lang].get(id);
        const tr = buildTranslation(lRow);
        const { hasContent, ...cleanTr } = tr;
        translations[lang] = cleanTr;
        if (hasContent) availableBodyLocales.push(lang);
      }

      const slug = String(row.slug || '').trim();
      const group = String(row.group || '').trim();
      const related_ingredients = splitComma(row.related_ingredients);
      const related_methods = splitComma(row.related_methods);
      const web_refs = parseWebRefs(row.web_refs);
      const is_published = parseBool(row.is_published);

      const { modifiedDate } = resolveModifiedDate({
        store: hashStore,
        key: `basic-cooking:item:${id}`,
        payload: {
          slug,
          section,
          group,
          related_ingredients,
          related_methods,
          image_file: imageFile,
          refs: effectiveRefs,
          web_refs,
          is_published,
          translations,
        },
        excelModifiedDate: row.modified_date,
        defaultDate: BASIC_COOKING_DEFAULT_DATE,
      });

      return {
        id,
        slug,
        section,
        group,
        order: Number(row.order || 0),
        related_ingredients,
        related_methods,
        image_file: imageFile,
        image_url: imageFile ? `/images/cooking-methods/${imageFile}` : '',
        refs: effectiveRefs,
        refs_inherited: ownRefs.length === 0,
        web_refs,
        is_published,
        modified_date: modifiedDate,
        translations,
        availableBodyLocales,
      };
    })
    .sort((a, b) => a.order - b.order);

  saveContentHashStore(hashStore);

  const output = {
    sections: outSections,
    items: outItems,
    tables: outTables,
  };

  fs.writeFileSync(
    path.join(GENERATED_DIR, 'basic-cooking.json'),
    JSON.stringify(output, null, 2),
    'utf-8'
  );

  const tsCode = `// 자동 생성 파일. 직접 수정하지 마라.

import type { Locale } from './banchan-v2';

export type BasicCookingSectionId =
  | 'measuring'
  | 'tools'
  | 'cutting'
  | 'stocks'
  | 'sauces'
  | 'garnish-prep';

export type BasicCookingSectionOrHub = 'hub' | BasicCookingSectionId;

export type BasicCookingGroup =
  | ''
  | 'basic'
  | 'decorative'
  | 'marinade'
  | 'braising'
  | 'seasoning'
  | 'kimchi'
  | 'dipping';

export interface WebReference {
  title: string;
  url: string;
}

export interface ReferenceEntry {
  id: string;
  type: string;
  title: string;
  author: string;
  publisher: string;
  year: string;
  pages: string;
  isbn: string;
  issn: string;
  verified_status: string;
  note: string;
  is_set: boolean;
  citation: string;
}

export interface BasicCookingTranslation {
  name: string;
  aka: string[];
  description: string;
  method: string[];
  ingredients_amount: string[];
  spec: string;
  target: string;
  uses: string;
  tips: string[];
  body: string;
}

export interface BasicCookingSection {
  section_id: BasicCookingSectionOrHub;
  slug: string;
  order: number;
  refs: string[];
  web_refs: WebReference[];
  is_published: boolean;
  modified_date: string;
  translations: Record<string, BasicCookingTranslation>;
  availableBodyLocales: Locale[] | string[];
}

export interface BasicCookingItem {
  id: string;
  slug: string;
  section: BasicCookingSectionId;
  group: BasicCookingGroup;
  order: number;
  related_ingredients: string[];
  related_methods: string[];
  image_file: string;
  image_url: string;
  refs: string[];
  refs_inherited: boolean;
  web_refs: WebReference[];
  is_published: boolean;
  modified_date: string;
  translations: Record<string, BasicCookingTranslation>;
  availableBodyLocales: Locale[] | string[];
}

export interface BasicCookingTable {
  table_id: string;
  section: BasicCookingSectionOrHub;
  locale: Locale | string;
  placement: 'top' | 'bottom';
  order: number;
  title: string;
  markdown: string;
}

export interface BasicCookingDataset {
  sections: BasicCookingSection[];
  items: BasicCookingItem[];
  tables: BasicCookingTable[];
}
`;

  fs.writeFileSync(path.join(TYPES_DIR, 'basic-cooking-v2.ts'), tsCode, 'utf-8');
  console.log(
    `basic-cooking.json 빌드 완료 (섹션 ${outSections.length}개, 항목 ${outItems.length}개, 표 ${outTables.length}개)`
  );
}

buildBasicCooking();
