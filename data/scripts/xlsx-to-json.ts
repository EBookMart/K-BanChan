const fs = require('fs');
const path = require('path');
const nodeCrypto = require('crypto');
const xlsx = require('xlsx');

const EXCEL_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');
const GENERATED_DIR = path.join(process.cwd(), 'data/generated');
const TYPES_DIR = path.join(process.cwd(), 'src/types');

function checkExcelLock() {
  const LOCK_PATH = path.join(process.cwd(), 'data/source/~$banchan.xlsx');
  let isLocked = false;
  if (fs.existsSync(LOCK_PATH)) {
    isLocked = true;
  } else {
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
    console.error(`┌────────────────────────────────────────┐
│ 엑셀 파일이 열려 있습니다               │
│                                        │
│ banchan.xlsx를 닫고 다시 실행하세요.    │
│ 저장하지 않은 내용이 있다면 먼저        │
│ 저장 후 닫아주세요.                    │
└────────────────────────────────────────┘`);
    process.exit(1);
  }
}

checkExcelLock();

if (!fs.existsSync(GENERATED_DIR)) fs.mkdirSync(GENERATED_DIR, { recursive: true });
if (!fs.existsSync(TYPES_DIR)) fs.mkdirSync(TYPES_DIR, { recursive: true });

const wb = xlsx.readFile(EXCEL_PATH);
const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'], { defval: '' }) as any[];
const categoriesSheet = xlsx.utils.sheet_to_json(wb.Sheets['_categories'], { defval: '' }) as any[];

const langs = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];
const langSheets: Record<string, any[]> = {};
langs.forEach(l => {
  langSheets[l] = xlsx.utils.sheet_to_json(wb.Sheets[l] || [], { defval: '' }) as any[];
});

// Helper: parse boolean
const parseBool = (val: any) => {
  if (val === '' || val === undefined || val === null) return undefined;
  const s = String(val).toLowerCase();
  if (s === 'true' || s === '1') return true;
  if (s === 'false' || s === '0') return false;
  return undefined;
};

// Helper: split pipe
const splitPipe = (val: any) => {
  if (!val) return [];
  return String(val).split('|').map(x => x.trim()).filter(Boolean);
};

// Transform categories
const outCategories = categoriesSheet.map(row => {
  return {
    code: row.code,
    romanization: row.romanization,
    sort_order: Number(row.sort_order),
    labels: {
      ko: row.ko || '',
      en: row.en || '',
      ja: row.ja || '',
      zh: row.zh || '',
      es: row.es || '',
      ar: row.ar || '',
      ru: row.ru || '',
      fr: row.fr || ''
    },
    descriptions: {
      ko: row.description_ko || '',
      en: row.description_en || ''
    }
  };
});

// Transform banchan
const outBanchan = metaSheet.map(row => {
  const id = row.id;
  const item: any = {
    id,
    slug: row.slug ? String(row.slug).trim() : '',
    uksc_code: row.uksc_code,
    category: row.category,
    image_file: row.image_file ? String(row.image_file).trim() : '',
    image_url: row.image_file ? `/images/banchan/${String(row.image_file).trim()}` : '',
    image_source: row.image_source ? String(row.image_source).trim() : '',
    image_credit: row.image_credit ? String(row.image_credit).trim() : '',
    image_license: row.image_license ? String(row.image_license).trim() : '',
    rank: row.rank ? Number(row.rank) : undefined,
    is_published: parseBool(row.is_published),
    published_date: row.published_date,
    modified_date: row.modified_date,
  };

  if (row.total_time !== '') item.total_time = `PT${row.total_time}M`;
  if (row.difficulty !== '') item.difficulty = row.difficulty;
  if (row.season !== '') item.season = row.season;
  if (row.storage_days !== '') item.storage_days = Number(row.storage_days);
  if (row.spicy_level !== '') item.spicy_level = Number(row.spicy_level);
  
  if (row.is_vegetarian !== '') item.is_vegetarian = parseBool(row.is_vegetarian);
  if (row.is_vegan !== '') item.is_vegan = parseBool(row.is_vegan);
  if (row.is_halal_possible !== '') item.is_halal_possible = parseBool(row.is_halal_possible);
  if (row.is_gluten_free !== '') item.is_gluten_free = parseBool(row.is_gluten_free);
  
  const rp = splitPipe(row.related_philosophy);
  if (rp.length > 0) item.related_philosophy = rp;

  if (row.calories !== '') item.calories = Number(row.calories);
  if (row.protein_g !== '') item.protein_g = Number(row.protein_g);
  if (row.carbohydrate_g !== '') item.carbohydrate_g = Number(row.carbohydrate_g);
  if (row.fat_g !== '') item.fat_g = Number(row.fat_g);
  if (row.sodium_mg !== '') item.sodium_mg = Number(row.sodium_mg);

  item.translations = {};
  const availableLocales: string[] = [];

  langs.forEach(lang => {
    const lSheet = langSheets[lang];
    const lRow = lSheet.find(x => x.id === id);
    if (lRow) {
      const trans: any = {};
      if (lRow.name) trans.name = String(lRow.name).trim();
      if (lRow.alt_names) trans.alt_names = splitPipe(lRow.alt_names);
      if (lRow.description) trans.description = String(lRow.description).trim();
      if (lRow.summary) trans.summary = String(lRow.summary).trim();
      if (lRow.yield_description) trans.yield_description = String(lRow.yield_description).trim();
      if (lRow.ingredients) trans.ingredients = splitPipe(lRow.ingredients);
      
      if (lRow.instructions) {
        const steps = splitPipe(lRow.instructions);
        trans.instructions = steps.map(s => {
          const parts = s.split('::').map(x => x.trim());
          if (parts.length === 3) return { name: parts[0], text: parts[1], duration: `PT${parts[2]}S` };
          if (parts.length === 2) return { name: parts[0], text: parts[1] };
          return { text: parts[0] };
        });
      }
      
      if (lRow.tips) trans.tips = splitPipe(lRow.tips);
      if (lRow.keywords) trans.keywords = splitPipe(lRow.keywords);

      item.translations[lang] = trans;

      if (trans.name && trans.description && (trans.ingredients && trans.ingredients.length > 0) && (trans.instructions && trans.instructions.length > 0) && item.is_published) {
        availableLocales.push(lang);
      }
    }
  });

  item.availableLocales = availableLocales;
  return item;
});

// Output JSON
fs.writeFileSync(path.join(GENERATED_DIR, 'categories.json'), JSON.stringify(outCategories, null, 2));
fs.writeFileSync(path.join(GENERATED_DIR, 'banchan.json'), JSON.stringify(outBanchan, null, 2));

// Generate TypeScript definitions
const tsCode = `// 자동 생성 파일. 직접 수정하지 마라.

export interface BanchanCategory {
  code: string;
  romanization: string;
  sort_order: number;
  labels: Record<string, string>;
  descriptions: Record<string, string>;
}

export interface BanchanInstructionStep {
  name?: string;
  text: string;
  duration?: string;
}

export interface BanchanTranslation {
  name?: string;
  alt_names?: string[];
  description?: string;
  summary?: string;
  yield_description?: string;
  ingredients?: string[];
  instructions?: BanchanInstructionStep[];
  tips?: string[];
  keywords?: string[];
}

export interface Banchan {
  id: string;
  slug: string;
  uksc_code: string;
  category: string;
  image_file: string;
  image_url: string;
  image_source?: string;
  image_credit?: string;
  image_license?: string;
  rank?: number;
  is_published?: boolean;
  published_date?: string;
  modified_date?: string;
  total_time?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  season?: string;
  storage_days?: number;
  spicy_level?: number;
  is_vegetarian?: boolean;
  is_vegan?: boolean;
  is_halal_possible?: boolean;
  is_gluten_free?: boolean;
  related_philosophy?: string[];
  calories?: number;
  protein_g?: number;
  carbohydrate_g?: number;
  fat_g?: number;
  sodium_mg?: number;
  translations: Record<string, BanchanTranslation>;
  availableLocales: string[];
}
`;

fs.writeFileSync(path.join(TYPES_DIR, 'banchan.ts'), tsCode);

// Generate checksum
const fileBuffer = fs.readFileSync(EXCEL_PATH);
const hashSum = nodeCrypto.createHash('sha256');
hashSum.update(fileBuffer);
const hex = hashSum.digest('hex');
fs.writeFileSync(path.join(GENERATED_DIR, '.checksum'), hex);

console.log('[완료] JSON 변환, 타입 생성, 체크섬 기록 완료.');
