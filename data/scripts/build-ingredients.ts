const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { loadContentHashStore, saveContentHashStore, resolveModifiedDate } = require('./lib/content-hash');

const EXCEL_PATH = path.join(process.cwd(), 'data/source/ingredients.xlsx');
const GENERATED_DIR = path.join(process.cwd(), 'data/generated');
const TYPES_DIR = path.join(process.cwd(), 'src/types');

const KNOWN_META_COLS = [
  'id', 'slug', 'section', 'category', 'subcategory',
  'obangsaek', 'image_file', 'refs', 'is_published'
];
const KNOWN_LANG_COLS = [
  'id', 'name', 'alt_names', 'description', 'summary',
  'prep_method', 'storage_method', 'season', 'keywords'
];
const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

function checkExcelLock() {
  const LOCK_PATH = path.join(process.cwd(), 'data/source/~$ingredients.xlsx');
  let isLocked = false;
  if (fs.existsSync(LOCK_PATH)) {
    isLocked = true;
  } else if (fs.existsSync(EXCEL_PATH)) {
    try {
      const fd = fs.openSync(EXCEL_PATH, 'r+');
      fs.closeSync(fd);
    } catch (e: any) {
      if (e.code === 'EBUSY' || e.code === 'EPERM') {
        isLocked = true;
      }
    }
  }

  if (isLocked) {
    console.error('ingredients.xlsx가 열려 있습니다. 엑셀을 닫고 다시 실행하세요.');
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

function buildIngredients() {
  if (!fs.existsSync(EXCEL_PATH)) {
    throw new Error(`엑셀 파일을 찾을 수 없습니다: ${EXCEL_PATH}`);
  }

  checkExcelLock();

  if (!fs.existsSync(GENERATED_DIR)) fs.mkdirSync(GENERATED_DIR, { recursive: true });
  if (!fs.existsSync(TYPES_DIR)) fs.mkdirSync(TYPES_DIR, { recursive: true });

  const wb = xlsx.readFile(EXCEL_PATH);
  const metaSheetObj = wb.Sheets['_meta'];
  if (!metaSheetObj) {
    throw new Error('ingredients.xlsx에 _meta 시트가 없습니다.');
  }

  const metaSheet = xlsx.utils.sheet_to_json(metaSheetObj, { defval: '' }) as any[];
  if (metaSheet.length > 0) {
    const cols = Object.keys(metaSheet[0]);
    const missing = KNOWN_META_COLS.filter((c) => !cols.includes(c));
    if (missing.length > 0) {
      throw new Error(`[오류] 필수 _meta 컬럼 누락: ${missing.join(', ')}`);
    }
  }

  const langSheets: Record<string, any[]> = {};
  LANGS.forEach((l) => {
    const sheet = wb.Sheets[l];
    const data = xlsx.utils.sheet_to_json(sheet || [], { defval: '' }) as any[];
    if (data.length > 0) {
      const cols = Object.keys(data[0]);
      const missing = KNOWN_LANG_COLS.filter((c) => !cols.includes(c));
      if (missing.length > 0) {
        throw new Error(`[오류] 필수 ${l} 컬럼 누락: ${missing.join(', ')}`);
      }
    }
    langSheets[l] = data;
  });

  const hashStore = loadContentHashStore();
  const outIngredients = metaSheet.map((row: any) => {
    const id = String(row.id || '').trim();
    const imageFile = row.image_file ? String(row.image_file).trim() : '';

    const item: any = {
      id,
      slug: row.slug ? String(row.slug).trim() : '',
      section: row.section ? String(row.section).trim() : 'main',
      category: row.category ? String(row.category).trim() : '',
      subcategory: row.subcategory ? String(row.subcategory).trim() : '',
      obangsaek: row.obangsaek ? String(row.obangsaek).trim() : '',
      image_file: imageFile,
      image_url: imageFile ? `/images/ingredients/${imageFile}` : '',
      refs: splitLines(row.refs),
      is_published: parseBool(row.is_published),
      modified_date: '',
      translations: {} as Record<string, any>,
      availableLocales: [] as string[],
    };

    LANGS.forEach((lang) => {
      const lRow = langSheets[lang].find((x) => String(x.id || '').trim() === id);
      if (lRow) {
        const trans = {
          name: String(lRow.name || '').trim(),
          alt_names: splitLines(lRow.alt_names),
          description: String(lRow.description || '').trim(),
          summary: String(lRow.summary || '').trim(),
          prep_method: String(lRow.prep_method || '').trim(),
          storage_method: String(lRow.storage_method || '').trim(),
          season: String(lRow.season || '').trim(),
          keywords: splitLines(lRow.keywords),
        };
        item.translations[lang] = trans;
        if (trans.name) {
          item.availableLocales.push(lang);
        }
      }
    });

    const { modifiedDate } = resolveModifiedDate({
      store: hashStore,
      key: `ingredient:${id}`,
      payload: {
        slug: item.slug,
        section: item.section,
        category: item.category,
        subcategory: item.subcategory,
        obangsaek: item.obangsaek,
        image_file: item.image_file,
        refs: item.refs,
        is_published: item.is_published,
        translations: item.translations,
      },
      excelModifiedDate: row.modified_date,
    });
    item.modified_date = modifiedDate;

    return item;
  });
  saveContentHashStore(hashStore);

  fs.writeFileSync(
    path.join(GENERATED_DIR, 'ingredients.json'),
    JSON.stringify(outIngredients, null, 2),
    'utf-8'
  );

  const tsCode = `// 자동 생성 파일. 직접 수정하지 마라.

import type { Locale } from './banchan-v2';

export type IngredientSection = 'main' | 'seasoning' | 'garnish';
export type ObangsaekColor = 'red' | 'green' | 'yellow' | 'white' | 'black';

export interface IngredientTranslation {
  name: string;
  alt_names?: string[];
  description?: string;
  summary?: string;
  prep_method?: string;
  storage_method?: string;
  season?: string;
  keywords?: string[];
}

export interface Ingredient {
  id: string;
  slug: string;
  section: IngredientSection;
  category: string;
  subcategory?: string;
  obangsaek?: ObangsaekColor | '';
  image_file: string;
  image_url: string;
  refs: string[];
  is_published: boolean;
  modified_date: string;
  translations: Record<string, IngredientTranslation>;
  availableLocales: Locale[] | string[];
}
`;

  fs.writeFileSync(path.join(TYPES_DIR, 'ingredients-v2.ts'), tsCode, 'utf-8');
  console.log(`ingredients.json 빌드 완료 (${outIngredients.length}개 항목)`);
}

buildIngredients();
