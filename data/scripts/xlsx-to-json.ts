const fs = require('fs');
const path = require('path');
const nodeCrypto = require('crypto');
const xlsx = require('xlsx');
const { KNOWN_META_COLS, KNOWN_LANG_COLS } = require('./excel-guard');
const { loadContentHashStore, saveContentHashStore, resolveModifiedDate } = require('./lib/content-hash');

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

const sheetMetaObj = wb.Sheets['_meta'];
if (!sheetMetaObj) {
    throw new Error('엑셀 파일에 _meta 시트가 없습니다.');
}
const metaSheet = xlsx.utils.sheet_to_json(sheetMetaObj, { defval: '' }) as any[];
if (metaSheet.length > 0) {
    const metaRequired = KNOWN_META_COLS;
    const cols = Object.keys(metaSheet[0]);
    const missing = metaRequired.filter((c: string) => !cols.includes(c));
    if (missing.length > 0) throw new Error(`[오류] 필수 _meta 컬럼 누락: ${missing.join(', ')}`);
}

const foodTypesSheet = xlsx.utils.sheet_to_json(wb.Sheets['_food_types'] || [], { defval: '' }) as any[];
const foodGroupsSheet = xlsx.utils.sheet_to_json(wb.Sheets['_food_groups'] || [], { defval: '' }) as any[];
const sectionsSheet = xlsx.utils.sheet_to_json(wb.Sheets['_sections'] || [], { defval: '' }) as any[];
const cookingMethodsSheet = xlsx.utils.sheet_to_json(wb.Sheets['_cooking_methods'] || [], { defval: '' }) as any[];
const attributesSheet = xlsx.utils.sheet_to_json(wb.Sheets['_attributes'] || [], { defval: '' }) as any[];

const langs = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];
const langSheets: Record<string, any[]> = {};
langs.forEach(l => {
  const sheet = wb.Sheets[l];
  const data = xlsx.utils.sheet_to_json(sheet || [], { defval: '' }) as any[];
  if (data.length > 0) {
      const langRequired = KNOWN_LANG_COLS;
      const cols = Object.keys(data[0]);
      const missing = langRequired.filter((c: string) => !cols.includes(c));
      if (missing.length > 0) throw new Error(`[오류] 필수 ${l} 컬럼 누락: ${missing.join(', ')}`);
  }
  langSheets[l] = data;
});

// Helper: parse boolean
const parseBool = (val: any) => {
  if (val === '' || val === undefined || val === null) return undefined;
  const s = String(val).toLowerCase();
  if (s === 'true' || s === '1') return true;
  if (s === 'false' || s === '0') return false;
  return undefined;
};

// Helper: split lines
const splitLines = (val: any) => {
  if (!val) return [];
  return String(val).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
};

// Transform food types
const outFoodTypes = foodTypesSheet.map(row => {
  const translations: any = {};
  langs.forEach(lang => {
    translations[lang] = {
      label: row['name_' + lang] || (lang === 'ko' ? row.type_name : '') || '',
      criteria: row['criteria_' + lang] || '',
      examples: row['examples_' + lang] || '',
      description: row['description_' + lang] || '',
      meta_description: row['meta_description_' + lang] || ''
    };
  });
  return {
    id: row.id,
    group_name: row.group_name,
    type_name: row.type_name,
    name_roman: row.name_roman ? String(row.name_roman).trim() : '',
    translations
  };
});

// Transform food groups
const outFoodGroups = foodGroupsSheet.map(row => {
  const translations: any = {};
  langs.forEach(lang => {
    translations[lang] = {
      label: row['name_' + lang] || (lang === 'ko' ? row.group_name : '') || '',
      description: row['description_' + lang] || '',
      meta_description: row['meta_description_' + lang] || ''
    };
  });
  return {
    id: row.id,
    group_name: row.group_name,
    translations
  };
});

// Transform sections
const outSections = sectionsSheet.map(row => {
  const translations: any = {};
  langs.forEach(lang => {
    const metaDesc = row['meta_description_' + lang] || '';
    translations[lang] = {
      name: row['name_' + lang] || '',
      description: row['description_' + lang] || '',
      ...(metaDesc ? { meta_description: metaDesc } : {})
    };
  });
  return {
    id: row.id,
    translations
  };
});

// Transform cooking methods
const outCookingMethods = cookingMethodsSheet.map(row => {
  const translations: any = {};
  langs.forEach(lang => {
    translations[lang] = {
      description: row['description_' + lang] || ''
    };
  });
  return {
    id: row.id,
    group: row.group,
    method_name: row.method_name,
    translations
  };
});

// Transform attributes
const outAttributes = attributesSheet.map(row => {
  const translations: any = {};
  langs.forEach(lang => {
    translations[lang] = {
      description: row['description_' + lang] || ''
    };
  });
  return {
    attribute_id: row.attribute_id,
    allowed_values: row.allowed_values ? row.allowed_values.split(',').map((s: string) => s.trim()) : [],
    translations
  };
});

// references.xlsx에서 유효한 KBC 식별기호 목록 로드 (refs 무결성 검사용)
function loadValidKbcIds(): Set<string> {
  const refsPath = path.join(process.cwd(), 'data/source/references.xlsx');
  if (!fs.existsSync(refsPath)) {
    throw new Error(`[오류] references.xlsx 파일을 찾을 수 없습니다: ${refsPath}`);
  }
  const refsWb = xlsx.readFile(refsPath);
  const firstSheet = refsWb.Sheets[refsWb.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(firstSheet, { defval: '' }) as any[];
  const set = new Set<string>();
  for (const r of rows) {
    const code = String(r['식별기호'] || '').trim();
    if (code) set.add(code);
  }
  return set;
}

const validKbcIds = loadValidKbcIds();
const BANCHAN_IMG_DIR = path.join(process.cwd(), 'public/images/banchan');

// Transform banchan
const hashStore = loadContentHashStore();
const outBanchan = metaSheet.map((row: any) => {
  const id = row.id;
  const refs = String(row.refs || '')
    .split(';')
    .map((s: string) => s.trim())
    .filter(Boolean);
  const invalidRefs = refs.filter((code: string) => !validKbcIds.has(code));
  if (invalidRefs.length > 0) {
    throw new Error(
      `[오류] banchan.xlsx (${id} / ${row.slug}): references.xlsx에 없는 KBC 식별기호 발견 -> ${invalidRefs.join(', ')}`
    );
  }

  const imageFile = row.image_file ? String(row.image_file).trim() : '';
  const hasImage = Boolean(imageFile && fs.existsSync(path.join(BANCHAN_IMG_DIR, imageFile)));

  const course = row.course ? String(row.course).trim() : 'banchan';

  const alsoInRaw = row.also_in ? String(row.also_in).trim() : '';
  const also_in = alsoInRaw ? alsoInRaw.split(/[,;\s]+/).map((s: string) => s.trim()).filter(Boolean) : undefined;

  const item: any = {
    id,
    course,
    slug: row.slug ? String(row.slug).trim() : '',
    uksc_code: row.uksc_code,
    food_type: row.food_type,
    ...(also_in && also_in.length > 0 ? { also_in } : {}),
    main_cooking_method: row.main_cooking_method,
    pre_cooking_method: row.pre_cooking_method,
    meal_function: row.meal_function,
    main_ingredient: row.main_ingredient,
    heating_state: row.heating_state,
    moisture_state: row.moisture_state,
    storage_principle: row.storage_principle,
    serving_style: row.serving_style,
    meal_role: row.meal_role,
    image_file: imageFile,
    image_url: imageFile ? `/images/banchan/${imageFile}` : '',
    has_image: hasImage,
    image_source: row.image_source ? String(row.image_source).trim() : '',
    image_credit: row.image_credit ? String(row.image_credit).trim() : '',
    image_license: row.image_license ? String(row.image_license).trim() : '',
    image_source_url: row.image_source_url ? String(row.image_source_url).trim() : '',
    rank: row.rank ? Number(row.rank) : undefined,
    related_story: row.related_story ? String(row.related_story).trim() : '',
    refs,
    is_published: parseBool(row.is_published),
    published_date: row.published_date,
    modified_date: row.modified_date,
  };

  if (row.total_time !== '') {
    const totalMins = Number(row.total_time);
    if (Number.isFinite(totalMins) && totalMins >= 60) {
      const hours = Math.floor(totalMins / 60);
      const remMins = totalMins % 60;
      item.total_time = remMins > 0 ? `PT${hours}H${remMins}M` : `PT${hours}H`;
    } else {
      item.total_time = `PT${row.total_time}M`;
    }
  }
  if (row.difficulty !== '') item.difficulty = row.difficulty;
  if (row.season !== '') item.season = row.season;
  if (row.storage_days !== '') item.storage_days = Number(row.storage_days);
  if (row.spicy_level !== '') item.spicy_level = Number(row.spicy_level);
  
  if (row.is_vegetarian !== '') item.is_vegetarian = parseBool(row.is_vegetarian);
  if (row.is_vegan !== '') item.is_vegan = parseBool(row.is_vegan);
  if (row.is_halal_possible !== '') item.is_halal_possible = parseBool(row.is_halal_possible);
  if (row.is_gluten_free !== '') item.is_gluten_free = parseBool(row.is_gluten_free);
  


  item.translations = {};
  const availableLocales: string[] = [];

  langs.forEach(lang => {
    const lSheet = langSheets[lang];
    const lRow = lSheet.find(x => x.id === id);
    if (lRow) {
      const trans: any = {};
      if (lRow.name) trans.name = String(lRow.name).trim();
      if (lRow.alt_names) trans.alt_names = splitLines(lRow.alt_names);
      if (lRow.description) trans.description = String(lRow.description).trim();
      if (lRow.summary) trans.summary = String(lRow.summary).trim();
      if (lRow.modified_recipe) trans.modified_recipe = splitLines(lRow.modified_recipe);
      if (lRow.yield_description) trans.yield_description = String(lRow.yield_description).trim();
      if (lRow.ingredients) trans.ingredients = splitLines(lRow.ingredients);
      
      if (lRow.instructions) {
        const steps = splitLines(lRow.instructions);
        trans.instructions = steps.map(s => {
          const parts = s.split('::').map(x => x.trim());
          if (parts.length >= 3 && parts[2] && /^\d+$/.test(parts[2])) {
            return { name: parts[0], text: parts[1], duration: `PT${parts[2]}S` };
          }
          if (parts.length >= 2 && parts[1]) {
            return { name: parts[0], text: parts[1] };
          }
          return { text: parts[0] };
        });
      }
      
      if (lRow.tips) trans.tips = splitLines(lRow.tips);
      if (lRow.keywords) trans.keywords = splitLines(lRow.keywords);

      item.translations[lang] = trans;

      if (trans.name && (trans.description || trans.summary) && (trans.ingredients && trans.ingredients.length > 0) && (trans.instructions && trans.instructions.length > 0)) {
        availableLocales.push(lang);
      }
    }
  });

  item.availableLocales = availableLocales;

  const hashPayload = {
    ...(item.course && item.course !== 'banchan' ? { course: item.course } : {}),
    slug: item.slug,
    uksc_code: item.uksc_code,
    food_type: item.food_type,
    ...(item.also_in ? { also_in: item.also_in } : {}),
    main_cooking_method: item.main_cooking_method,
    pre_cooking_method: item.pre_cooking_method,
    meal_function: item.meal_function,
    main_ingredient: item.main_ingredient,
    heating_state: item.heating_state,
    moisture_state: item.moisture_state,
    storage_principle: item.storage_principle,
    serving_style: item.serving_style,
    meal_role: item.meal_role,
    image_file: item.image_file,
    ...(item.image_credit ? { image_credit: item.image_credit } : {}),
    ...(item.image_license ? { image_license: item.image_license } : {}),
    ...(item.image_source_url ? { image_source_url: item.image_source_url } : {}),
    ...(item.related_story ? { related_story: item.related_story } : {}),
    total_time: item.total_time,
    difficulty: item.difficulty,
    season: item.season,
    storage_days: item.storage_days,
    spicy_level: item.spicy_level,
    is_vegetarian: item.is_vegetarian,
    is_vegan: item.is_vegan,
    is_halal_possible: item.is_halal_possible,
    is_gluten_free: item.is_gluten_free,
    is_published: item.is_published,
    ...(refs.length > 0 ? { refs } : {}),
    translations: item.translations,
  };
  const { modifiedDate } = resolveModifiedDate({
    store: hashStore,
    key: `banchan:${id}`,
    payload: hashPayload,
    excelModifiedDate: row.modified_date,
  });
  item.modified_date = modifiedDate;

  return item;
});
saveContentHashStore(hashStore);

// Output JSON
fs.writeFileSync(path.join(GENERATED_DIR, 'food_types.json'), JSON.stringify(outFoodTypes, null, 2));
fs.writeFileSync(path.join(GENERATED_DIR, 'food_groups.json'), JSON.stringify(outFoodGroups, null, 2));
fs.writeFileSync(path.join(GENERATED_DIR, 'sections.json'), JSON.stringify(outSections, null, 2));

const stapleLocalesCount: Record<string, number> = {};
langs.forEach(l => {
  stapleLocalesCount[l] = outBanchan.filter(
    (b: any) => b.course === 'staple' && b.is_published === true && Array.isArray(b.availableLocales) && b.availableLocales.includes(l)
  ).length;
});
fs.writeFileSync(path.join(GENERATED_DIR, 'staple_locales.json'), JSON.stringify(stapleLocalesCount, null, 2));

const banchanLocalesCount: Record<string, number> = {};
langs.forEach(l => {
  banchanLocalesCount[l] = outBanchan.filter(
    (b: any) => (!b.course || b.course === 'banchan') && b.is_published === true && Array.isArray(b.availableLocales) && b.availableLocales.includes(l)
  ).length;
});
fs.writeFileSync(path.join(GENERATED_DIR, 'banchan_locales.json'), JSON.stringify(banchanLocalesCount, null, 2));

const dessertLocalesCount: Record<string, number> = {};
langs.forEach(l => {
  dessertLocalesCount[l] = outBanchan.filter(
    (b: any) => b.course === 'dessert' && b.is_published === true && Array.isArray(b.availableLocales) && b.availableLocales.includes(l)
  ).length;
});
fs.writeFileSync(path.join(GENERATED_DIR, 'dessert_locales.json'), JSON.stringify(dessertLocalesCount, null, 2));
fs.writeFileSync(path.join(GENERATED_DIR, 'cooking_methods.json'), JSON.stringify(outCookingMethods, null, 2));
fs.writeFileSync(path.join(GENERATED_DIR, 'attributes.json'), JSON.stringify(outAttributes, null, 2));
fs.writeFileSync(path.join(GENERATED_DIR, 'banchan.json'), JSON.stringify(outBanchan, null, 2));

// Generate TypeScript definitions
const tsCode = `// 자동 생성 파일. 직접 수정하지 마라.

export type Locale = 'ko' | 'en' | 'ja' | 'zh' | 'es' | 'ar' | 'ru' | 'fr';
export type CourseType = 'banchan' | 'staple' | 'dessert';

export interface SectionInfo {
  id: string;
  translations: Record<string, { name: string; description: string; meta_description?: string; }>;
}

export interface FoodType {
  id: string;
  group_name: string;
  type_name: string;
  name_roman?: string;
  translations: Record<string, { label?: string; criteria: string; examples: string; description?: string; meta_description?: string; }>;
}

export interface FoodGroup {
  id: string;
  group_name: string;
  translations: Record<string, { label?: string; description: string; meta_description?: string; }>;
}

export interface CookingMethod {
  id: string;
  group: string;
  method_name: string;
  translations: Record<string, { description: string; }>;
}

export interface Attribute {
  attribute_id: string;
  allowed_values: string[];
  translations: Record<string, { description: string; }>;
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
  modified_recipe?: string[];
  yield_description?: string;
  ingredients?: string[];
  instructions?: BanchanInstructionStep[];
  tips?: string[];
  keywords?: string[];
}

export interface Banchan {
  id: string;
  course?: CourseType;
  slug: string;
  uksc_code: string;
  food_type: string;
  also_in?: string[];
  main_cooking_method?: string;
  pre_cooking_method?: string;
  meal_function?: string;
  main_ingredient?: string;
  heating_state?: string;
  moisture_state?: string;
  storage_principle?: string;
  serving_style?: string;
  meal_role?: string;
  image_file: string;
  image_url: string;
  has_image?: boolean;
  image_source?: string;
  image_credit?: string;
  image_license?: string;
  image_source_url?: string;
  related_story?: string;
  rank?: number;
  refs?: string[];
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
  translations: Record<string, BanchanTranslation>;
  availableLocales: string[];
}
`;

fs.writeFileSync(path.join(TYPES_DIR, 'banchan-v2.ts'), tsCode);

// Generate checksum
const fileBuffer = fs.readFileSync(EXCEL_PATH);
const hashSum = nodeCrypto.createHash('sha256');
hashSum.update(fileBuffer);
const hex = hashSum.digest('hex');
fs.writeFileSync(path.join(GENERATED_DIR, '.checksum'), hex);

// Generate Philosophy Reverse Index
const glossaryPath = path.join(process.cwd(), 'data/source/glossary.xlsx');
let philosophies: {slug: string, ko: string}[] = [];
if (fs.existsSync(glossaryPath)) {
  const gWb = xlsx.readFile(glossaryPath);
  const gSheet = xlsx.utils.sheet_to_json(gWb.Sheets[gWb.SheetNames[0]], { defval: '' }) as any[];
  philosophies = gSheet
    .filter(r => r.id && String(r.id).startsWith('philosophy-'))
    .map(r => ({ slug: String(r.id).replace('philosophy-', ''), ko: String(r.ko) }));
}

const philosophyIndex: Record<string, string[]> = {};
philosophies.forEach(p => { philosophyIndex[p.slug] = []; });

outBanchan.forEach((item: any) => {
  const koTrans = item.translations['ko'];
  if (koTrans) {
    const fullText = [
      koTrans.description,
      ...(koTrans.modified_recipe || []),
      ...(koTrans.ingredients || []),
      ...(koTrans.tips || []),
      ...(koTrans.instructions ? koTrans.instructions.map((x: any) => x.text) : [])
    ].join(' ');
    
    philosophies.forEach(p => {
      if (fullText.includes(p.ko)) {
        philosophyIndex[p.slug].push(item.id);
      }
    });
  }
});

fs.writeFileSync(path.join(GENERATED_DIR, 'philosophy_index.json'), JSON.stringify(philosophyIndex, null, 2));

console.log('[완료] JSON 변환, 역방향 인덱스 및 체크섬 기록 완료.');
