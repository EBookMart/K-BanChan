const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

const EXCEL_PATH = path.join(process.cwd(), 'data/source/ingredients.xlsx');
const VALID_SECTIONS = new Set(['main', 'seasoning', 'garnish']);
const VALID_OBANGSAEK = new Set(['', 'red', 'green', 'yellow', 'white', 'black']);
const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

function validateIngredients() {
  if (!fs.existsSync(EXCEL_PATH)) {
    console.error(`[오류] 엑셀 파일을 찾을 수 없습니다: ${EXCEL_PATH}`);
    process.exit(1);
  }

  const wb = xlsx.readFile(EXCEL_PATH);
  const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' }) as any[];
  const langSheets: Record<string, any[]> = {};
  LANGS.forEach((l) => {
    langSheets[l] = xlsx.utils.sheet_to_json(wb.Sheets[l] || [], { defval: '' }) as any[];
  });

  let errors = 0;
  let warnings = 0;
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();

  metaSheet.forEach((row, idx) => {
    const rowNum = idx + 2;
    const id = String(row.id || '').trim();
    const slug = String(row.slug || '').trim();
    const section = String(row.section || '').trim();
    const obangsaek = String(row.obangsaek || '').trim();
    const refs = String(row.refs || '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (!id) {
      console.error(`[오류] _meta ${rowNum}행: id 누락`);
      errors++;
    } else if (seenIds.has(id)) {
      console.error(`[오류] _meta ${rowNum}행: 중복 id (${id})`);
      errors++;
    } else {
      seenIds.add(id);
    }

    if (!slug || !/^[a-z0-9\-]+$/.test(slug)) {
      console.error(`[오류] _meta ${rowNum}행(${id}): slug 형식 오류 (${slug})`);
      errors++;
    } else if (seenSlugs.has(slug)) {
      console.error(`[오류] _meta ${rowNum}행(${id}): 중복 slug (${slug})`);
      errors++;
    } else {
      seenSlugs.add(slug);
    }

    if (!VALID_SECTIONS.has(section)) {
      console.error(`[오류] _meta ${rowNum}행(${id}): 잘못된 section (${section})`);
      errors++;
    }

    if (!VALID_OBANGSAEK.has(obangsaek)) {
      console.error(`[오류] _meta ${rowNum}행(${id}): 잘못된 obangsaek (${obangsaek})`);
      errors++;
    }

    if (section === 'garnish' && !obangsaek) {
      console.error(`[오류] _meta ${rowNum}행(${id}): 고명 항목은 obangsaek 필수`);
      errors++;
    }

    refs.forEach((r) => {
      if (!/^KBC-\d{4,}$/.test(r)) {
        console.error(`[오류] _meta ${rowNum}행(${id}): refs 형식 오류 (${r}, 예: KBC-0027)`);
        errors++;
      }
    });

    LANGS.forEach((l) => {
      const lRow = langSheets[l].find((x) => String(x.id || '').trim() === id);
      if (!lRow || !String(lRow.name || '').trim()) {
        if (l === 'ko') {
          console.error(`[오류] ${l} 시트: id=${id} 이름(name) 누락`);
          errors++;
        } else {
          console.warn(`[경고] ${l} 시트: id=${id} 이름(name) 미번역`);
          warnings++;
        }
      }
    });
  });

  if (errors > 0) {
    console.error(`validate-ingredients: 총 ${errors}개의 오류가 발견되었습니다.`);
    process.exit(1);
  }

  console.log(`validate-ingredients: ${metaSheet.length}개 항목, 8개 언어 검증 통과! (미번역 경고 ${warnings}건)`);
}

validateIngredients();
