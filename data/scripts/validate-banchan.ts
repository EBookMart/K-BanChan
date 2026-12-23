const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const nodeCrypto = require('crypto');
const { getPublishStatus } = require('./lib/publish-rules');

const DEFAULT_EXCEL_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');
const EXCEL_PATH = process.argv[2] ? path.resolve(process.cwd(), process.argv[2]) : DEFAULT_EXCEL_PATH;

function validate() {
  if (!fs.existsSync(EXCEL_PATH)) {
    console.error(`[오류] 엑셀 파일을 찾을 수 없습니다: ${EXCEL_PATH}`);
    process.exit(1);
  }

  // Checksum Check
  const checksumPath = path.join(process.cwd(), 'data/generated/.checksum');
  if (fs.existsSync(checksumPath)) {
    const fileBuffer = fs.readFileSync(EXCEL_PATH);
    const hashSum = nodeCrypto.createHash('sha256');
    hashSum.update(fileBuffer);
    const currentHash = hashSum.digest('hex');
    const savedHash = fs.readFileSync(checksumPath, 'utf8').trim();
    if (currentHash !== savedHash) {
      console.error('[오류] 엑셀이 수정되었으나 data:build를 실행하지 않았습니다. 최신 변환을 위해 빌드를 먼저 실행해주세요.');
    }
  }

  const wb = xlsx.readFile(EXCEL_PATH);
  
  const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'], { defval: '' }) as any[];
  const foodTypesSheet = xlsx.utils.sheet_to_json(wb.Sheets['_food_types'], { defval: '' }) as any[];
  const cookingMethodsSheet = xlsx.utils.sheet_to_json(wb.Sheets['_cooking_methods'], { defval: '' }) as any[];
  const koSheet = xlsx.utils.sheet_to_json(wb.Sheets['ko'], { defval: '' }) as any[];
  const foodGroupsSheet = xlsx.utils.sheet_to_json(wb.Sheets['_food_groups'], { defval: '' }) as any[];

  let errors = 0;
  let warnings = 0;

  const foodTypes = new Set(foodTypesSheet.map(c => c.id));
  const cookingMethods = new Set(cookingMethodsSheet.map(c => c.id));
  const slugs = new Set<string>();
  const ukscCodes = new Set<string>();
  
  // 그룹/타입 이름 및 criteria 검증
  const codePattern = /^([A-HS]|[RJM]|[TKW])[1-9]?\s/;
  
  foodGroupsSheet.forEach((row, i) => {
    if (codePattern.test(row.group_name)) {
      console.error(`[경고] _food_groups 시트 ${i+2}행: 이름에 코드가 섞였습니다 (${row.group_name})`);
      warnings++;
    }
  });

  foodTypesSheet.forEach((row, i) => {
    if (codePattern.test(row.type_name)) {
      console.error(`[경고] _food_types 시트 ${i+2}행: 이름에 코드가 섞였습니다 (${row.type_name})`);
      warnings++;
    }
    if (!row.criteria_ko || row.criteria_ko.trim() === '') {
      console.error(`[경고] _food_types 시트 ${i+2}행: criteria_ko가 비어 있습니다 (${row.id})`);
      warnings++;
    }
  });
  
  // 1차 순회: 중복 검사용 세트 빌드
  metaSheet.forEach(row => {
    if (row.slug) slugs.add(String(row.slug).trim());
    if (row.uksc_code) ukscCodes.add(String(row.uksc_code).trim());
  });

  const seenSlugs = new Set<string>();
  const seenUkscCodes = new Set<string>();

  // references.xlsx의 유효한 KBC 식별기호 목록 로드
  const refsXlsxPath = path.join(process.cwd(), 'data/source/references.xlsx');
  const validKbcIds = new Set<string>();
  if (fs.existsSync(refsXlsxPath)) {
    const refsWb = xlsx.readFile(refsXlsxPath);
    const firstRows = xlsx.utils.sheet_to_json(refsWb.Sheets[refsWb.SheetNames[0]], { defval: '' }) as any[];
    firstRows.forEach((rr) => {
      const code = String(rr['식별기호'] || '').trim();
      if (code) validKbcIds.add(code);
    });
  }

  metaSheet.forEach((row, i) => {
    const r = i + 2;
    const id = row.id || `Unknown(Row ${r})`;
    const isPub = String(row.is_published).toUpperCase() === 'TRUE';
    const koRow = koSheet.find(k => k.id === id);

    // refs(KBC 식별기호) 무결성 검증 (공개·비공개 공통)
    const refCodes = String(row.refs || '')
      .split(';')
      .map((s: string) => s.trim())
      .filter(Boolean);
    const badRefs = refCodes.filter((code: string) => !validKbcIds.has(code));
    if (badRefs.length > 0) {
      console.error(`[오류] _meta 시트 ${r}행, id=${id}: [refs] references.xlsx에 없는 KBC ID -> ${badRefs.join(', ')}`);
      errors++;
    }

    // description 155자 초과 경고 (메타 설명 권장 길이)
    const koDesc = String(koRow?.description || '').trim();
    if (koDesc.length > 155) {
      console.warn(`[경고] ko 시트 id=${id}: description이 155자를 초과합니다 (${koDesc.length}자).`);
      warnings++;
    }

    const status = getPublishStatus(row, koRow, foodTypes, cookingMethods, seenSlugs, seenUkscCodes, true);

    if (row.slug) seenSlugs.add(String(row.slug).trim());
    if (row.uksc_code) seenUkscCodes.add(String(row.uksc_code).trim());

    if (isPub) {
      if (!status.canPublish) {
        const hasImageFileValue = Boolean(String(row.image_file || '').trim());
        status.missingRequired.forEach((f: string) => {
          const isWarnOnly =
            f === 'image_file' ||
            (f === 'image_source' && !hasImageFileValue) ||
            f === 'total_time' ||
            f === 'main_cooking_method';
          if (isWarnOnly) {
            console.warn(`[경고] _meta 시트 ${r}행, id=${id}: [권장/보완 필요] ${f}`);
            warnings++;
          } else {
            console.error(`[오류] _meta 시트 ${r}행, id=${id}: [필수 누락] ${f}`);
            errors++;
          }
        });
        status.formatErrors.forEach((e: string) => {
          console.error(`[오류] _meta 시트 ${r}행, id=${id}: ${e}`);
          errors++;
        });
      }
    } else {
      // is_published=FALSE일 땐 그냥 통과
    }
  });

  // _sections 메타 설명 155자 초과 검사
  const sectionsRows = xlsx.utils.sheet_to_json(wb.Sheets['_sections'] || [], { defval: '' }) as any[];
  for (const sRow of sectionsRows) {
    const sId = String(sRow.id || '').trim();
    const effectiveDesc = String(sRow.meta_description_ko || sRow.description_ko || '').trim();
    if (effectiveDesc.length > 155) {
      console.error(`[오류] _sections id=${sId}: 메타 설명이 155자를 초과합니다 (${effectiveDesc.length}자).`);
      errors++;
    }
  }

  // openGraph가 정의된 페이지에 images(og:image) 누락 여부 검사
  const appLocaleDir = path.join(process.cwd(), 'src', 'app', '[locale]');
  const checkOgDir = (dir: string) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        checkOgDir(full);
      } else if (ent.name === 'page.tsx' || ent.name === 'layout.tsx') {
        const src = fs.readFileSync(full, 'utf8');
        if (src.includes('openGraph:') && !src.includes('images:')) {
          console.error(`[오류] ${path.relative(process.cwd(), full)}: openGraph에 images(og:image)가 누락되었습니다.`);
          errors++;
        }
      }
    }
  };
  if (fs.existsSync(appLocaleDir)) checkOgDir(appLocaleDir);

  if (errors > 0) {
    process.exit(1);
  } else {
    console.log(`validate-banchan: 조건 충족 (경고 ${warnings}건). 통과되었습니다.`);
  }
}

validate();
