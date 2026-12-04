const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

const EXCEL_PATH = path.join(process.cwd(), 'data/source/basic-cooking.xlsx');
const REFERENCES_JSON_PATH = path.join(process.cwd(), 'data/generated/references.json');
const INGREDIENTS_JSON_PATH = path.join(process.cwd(), 'data/generated/ingredients.json');

const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'fr', 'ar', 'ru'];
const VALID_SECTIONS = new Set(['measuring', 'tools', 'cutting', 'stocks', 'sauces', 'garnish-prep']);
const VALID_SECTION_IDS = new Set(['hub', 'measuring', 'tools', 'cutting', 'stocks', 'sauces', 'garnish-prep']);
const VALID_GROUPS = new Set(['', 'basic', 'decorative', 'marinade', 'braising', 'seasoning', 'kimchi', 'dipping']);

const splitComma = (val: any): string[] => {
  if (!val) return [];
  return String(val)
    .split(/[,\r\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
};

function validateBasicCooking() {
  if (!fs.existsSync(EXCEL_PATH)) {
    console.error(`[오류] basic-cooking.xlsx 파일이 없습니다: ${EXCEL_PATH}`);
    process.exit(1);
  }
  if (!fs.existsSync(REFERENCES_JSON_PATH)) {
    console.error(`[오류] references.json이 없습니다. 먼저 npm run data:build를 실행하세요.`);
    process.exit(1);
  }

  const refsMap = JSON.parse(fs.readFileSync(REFERENCES_JSON_PATH, 'utf-8'));
  const ingredients = fs.existsSync(INGREDIENTS_JSON_PATH)
    ? JSON.parse(fs.readFileSync(INGREDIENTS_JSON_PATH, 'utf-8'))
    : [];
  const validIngredientSlugs = new Set(ingredients.map((x: any) => x.slug));

  const wb = xlsx.readFile(EXCEL_PATH);
  const secRows = xlsx.utils.sheet_to_json(wb.Sheets['_sections'] || [], { defval: '' }) as any[];
  const metaRows = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' }) as any[];
  const langSheets: Record<string, any[]> = {};
  LANGS.forEach((l) => {
    langSheets[l] = xlsx.utils.sheet_to_json(wb.Sheets[l] || [], { defval: '' }) as any[];
  });

  let errors = 0;

  // 1. Validate sections
  const seenSections = new Set<string>();
  secRows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const sectionId = String(row.section_id || '').trim();
    if (!VALID_SECTION_IDS.has(sectionId)) {
      console.error(`[오류] _sections ${rowNum}행: 알 수 없는 section_id (${sectionId})`);
      errors++;
    } else if (seenSections.has(sectionId)) {
      console.error(`[오류] _sections ${rowNum}행: 중복 section_id (${sectionId})`);
      errors++;
    } else {
      seenSections.add(sectionId);
    }

    const refs = splitComma(row.refs);
    refs.forEach((code) => {
      if (!/^KBC-\d{4,}$/.test(code) || !refsMap[code]) {
        console.error(`[오류] _sections ${rowNum}행(${sectionId}): 유효하지 않은 KBC 코드 (${code})`);
        errors++;
      }
    });

    LANGS.forEach((l) => {
      const lRow = langSheets[l].find((x) => String(x.id || '').trim() === sectionId);
      if (!lRow || !String(lRow.name || '').trim()) {
        console.error(`[오류] ${l} 시트: 섹션(${sectionId}) 이름(name) 누락`);
        errors++;
      }
    });
  });

  if (seenSections.size !== 7) {
    console.error(`[오류] _sections 개수가 7개가 아닙니다 (현재 ${seenSections.size}개)`);
    errors++;
  }

  // 2. Validate items
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const allSlugs = new Set(metaRows.map((r) => String(r.slug || '').trim()).filter(Boolean));
  const allIds = new Set(metaRows.map((r) => String(r.id || '').trim()).filter(Boolean));
  const sectionCounts: Record<string, number> = {
    tools: 0,
    cutting: 0,
    stocks: 0,
    sauces: 0,
    'garnish-prep': 0,
  };

  metaRows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const id = String(row.id || '').trim();
    const slug = String(row.slug || '').trim();
    const section = String(row.section || '').trim();
    const group = String(row.group || '').trim();

    if (!/^KCM-(TOL|CUT|STK|SAU|GAR)-\d{3}$/.test(id)) {
      console.error(`[오류] _meta ${rowNum}행: id 형식 오류 (${id})`);
      errors++;
    } else if (seenIds.has(id)) {
      console.error(`[오류] _meta ${rowNum}행: 중복 id (${id})`);
      errors++;
    } else {
      seenIds.add(id);
    }

    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      console.error(`[오류] _meta ${rowNum}행(${id}): slug 형식 오류 (${slug})`);
      errors++;
    } else if (seenSlugs.has(slug)) {
      console.error(`[오류] _meta ${rowNum}행(${id}): 중복 slug (${slug})`);
      errors++;
    } else {
      seenSlugs.add(slug);
    }

    if (!VALID_SECTIONS.has(section) || section === 'measuring') {
      console.error(`[오류] _meta ${rowNum}행(${id}): 잘못된 항목 section (${section})`);
      errors++;
    } else {
      sectionCounts[section] = (sectionCounts[section] || 0) + 1;
    }

    if (!VALID_GROUPS.has(group)) {
      console.error(`[오류] _meta ${rowNum}행(${id}): 잘못된 group (${group})`);
      errors++;
    }

    const refs = splitComma(row.refs);
    refs.forEach((code) => {
      if (!/^KBC-\d{4,}$/.test(code) || !refsMap[code]) {
        console.error(`[오류] _meta ${rowNum}행(${id}): 유효하지 않은 KBC 코드 (${code})`);
        errors++;
      }
    });

    const relIngs = splitComma(row.related_ingredients);
    relIngs.forEach((ingSlug) => {
      if (!validIngredientSlugs.has(ingSlug)) {
        console.error(`[오류] _meta ${rowNum}행(${id}): ingredients.json에 없는 related_ingredients (${ingSlug})`);
        errors++;
      }
    });

    const relMethods = splitComma(row.related_methods);
    relMethods.forEach((mRef) => {
      if (!allSlugs.has(mRef) && !allIds.has(mRef)) {
        console.error(`[오류] _meta ${rowNum}행(${id}): 존재하지 않는 related_methods (${mRef})`);
        errors++;
      }
    });

    const koRow = langSheets['ko'].find((x) => String(x.id || '').trim() === id);
    if (!koRow || !String(koRow.name || '').trim()) {
      console.error(`[오류] ko 시트: 항목(${id}) 이름(name) 누락`);
      errors++;
    }
  });

  if (metaRows.length !== 55) {
    console.error(`[오류] 전체 항목 수가 55개가 아닙니다 (현재 ${metaRows.length}개)`);
    errors++;
  }

  if (errors > 0) {
    console.error(`validate-basic-cooking: 총 ${errors}개의 오류가 발견되었습니다.`);
    process.exit(1);
  }

  console.log(
    `validate-basic-cooking: 섹션 7개(8개 언어), 항목 ${metaRows.length}개 (TOL:${sectionCounts.tools}, CUT:${sectionCounts.cutting}, STK:${sectionCounts.stocks}, SAU:${sectionCounts.sauces}, GAR:${sectionCounts['garnish-prep']}) 검증 통과!`
  );
}

validateBasicCooking();
