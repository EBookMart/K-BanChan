const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const ExcelJS = require('exceljs');
const { backupExcel } = require('./excel-guard');

const BANCHAN_XLSX = path.join(process.cwd(), 'data/source/banchan.xlsx');
const ALL_LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

const META_FIELDS = new Set([
  'id',
  'course',
  'slug',
  'uksc_code',
  'food_type',
  'main_cooking_method',
  'pre_cooking_method',
  'meal_function',
  'main_ingredient',
  'heating_state',
  'moisture_state',
  'storage_principle',
  'serving_style',
  'meal_role',
  'published_date',
  'modified_date',
  'total_time',
  'difficulty',
  'spicy_level',
  'storage_days',
  'season',
  'is_vegetarian',
  'is_vegan',
  'is_halal_possible',
  'is_gluten_free',
  'image_file',
  'image_source',
  'image_credit',
  'image_license',
  'image_source_url',
  'rank',
  'featured',
  'refs',
  'related_story',
]);

const LANG_FIELDS = new Set([
  'name',
  'alt_names',
  'description',
  'summary',
  'ingredients',
  'instructions',
  'tips',
  'modified_recipe',
  'yield_description',
  'keywords',
]);

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object' && val !== null) {
    if ('richText' in (val as any) && Array.isArray((val as any).richText)) {
      return (val as any).richText.map((r: any) => r.text || '').join('').trim();
    }
    if ('result' in (val as any)) {
      return String((val as any).result ?? '').trim();
    }
    if (val instanceof Date) {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(val);
    }
  }
  return String(val).trim();
}

function getHeaderMap(ws: any): Map<string, number> {
  const map = new Map<string, number>();
  ws.getRow(1).eachCell((cell: any, colNum: number) => {
    const key = cellToString(cell.value);
    if (key) map.set(key, colNum);
  });
  return map;
}

function inferLocaleFromFilename(filePath: string): string {
  const base = path.basename(filePath, path.extname(filePath));
  const m = base.match(/_(ko|en|ja|zh|es|fr|ar|ru)$/i);
  return m ? m[1].toLowerCase() : 'ko';
}

async function readPacket(packetPath: string): Promise<{
  locale: string;
  meta: Record<string, string>;
  lang: Record<string, string>;
}> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(packetPath);

  let locale = inferLocaleFromFilename(packetPath);
  const meta: Record<string, string> = {};
  const lang: Record<string, string> = {};

  const packetSheet = wb.getWorksheet('packet');
  if (packetSheet) {
    // 세로 key-value 양식: A열=field, B열=value
    for (let r = 2; r <= packetSheet.rowCount; r++) {
      const row = packetSheet.getRow(r);
      const field = cellToString(row.getCell(1).value);
      const value = cellToString(row.getCell(2).value);
      if (!field || !value) continue;
      if (field === 'locale' && ALL_LANGS.includes(value.toLowerCase())) {
        locale = value.toLowerCase();
      } else if (META_FIELDS.has(field)) {
        meta[field] = value;
      } else if (LANG_FIELDS.has(field)) {
        lang[field] = value;
      }
    }
    return { locale, meta, lang };
  }

  // 가로형 호환 (_meta + 언어 시트)
  const metaWs = wb.getWorksheet('_meta');
  if (metaWs && metaWs.rowCount >= 2) {
    const hMap = getHeaderMap(metaWs);
    const row = metaWs.getRow(2);
    hMap.forEach((colNum, key) => {
      const val = cellToString(row.getCell(colNum).value);
      if (!val) return;
      if (key === 'yield_description') {
        if (!lang.yield_description) lang.yield_description = val;
        return;
      }
      if (!META_FIELDS.has(key)) return;
      meta[key] = val;
    });
  }

  for (const l of ALL_LANGS) {
    const lWs = wb.getWorksheet(l);
    if (lWs && lWs.rowCount >= 2) {
      locale = l;
      const hMap = getHeaderMap(lWs);
      const row = lWs.getRow(2);
      hMap.forEach((colNum, key) => {
        if (!LANG_FIELDS.has(key)) return;
        const val = cellToString(row.getCell(colNum).value);
        if (val) lang[key] = val;
      });
      break;
    }
  }

  return { locale, meta, lang };
}

function getNextBanchanId(metaWs: any, idCol: number): string {
  let maxNum = 0;
  for (let r = 2; r <= metaWs.rowCount; r++) {
    const v = cellToString(metaWs.getRow(r).getCell(idCol).value);
    const m = v.match(/^banchan-(\d+)$/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  const next = maxNum + 1;
  return `banchan-${String(next).padStart(2, '0')}`;
}

function resolveUkscCode(
  metaWs: any,
  ukscCol: number | undefined,
  rawCode: string,
  excludeRowNum = -1
): string {
  const trimmed = rawCode.trim();
  if (!trimmed || !ukscCol) return trimmed;
  if (!/^[A-Z]\d+$/i.test(trimmed)) return trimmed;

  const prefix = `UKSC-${trimmed.toUpperCase()}-`;
  let maxSeq = 0;
  for (let r = 2; r <= metaWs.rowCount; r++) {
    if (r === excludeRowNum) continue;
    const v = cellToString(metaWs.getRow(r).getCell(ukscCol).value).toUpperCase();
    if (v.startsWith(prefix)) {
      const seq = Number(v.slice(prefix.length));
      if (Number.isFinite(seq)) maxSeq = Math.max(maxSeq, seq);
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

function shorten(val: string): string {
  const oneLine = val.replace(/\r?\n/g, ' ↵ ');
  return oneLine.length > 60 ? oneLine.slice(0, 60) + '…' : oneLine;
}

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== '--');
  const rawPath = args[0];
  if (!rawPath) {
    console.error('사용법: npm run content:import -- <패킷.xlsx 또는 story_*.md 경로>');
    console.error('예시:   npm run content:import -- data/templates/banchan_packet_template.xlsx');
    process.exit(1);
  }

  if (rawPath.toLowerCase().endsWith('.md')) {
    const baseName = path.basename(rawPath).toLowerCase();
    const targetScript =
      baseName.startsWith('collection_') || baseName.startsWith('hot_')
        ? 'data/scripts/import-collection-packet.ts'
        : 'data/scripts/import-story-packet.ts';
    const tsNodeBin =
      process.platform === 'win32' ? '.\\node_modules\\.bin\\ts-node.cmd' : './node_modules/.bin/ts-node';
    execSync(`${tsNodeBin} ${targetScript} "${rawPath}"`, {
      cwd: process.cwd(),
      stdio: 'inherit',
    });
    return;
  }

  const packetPath = path.resolve(process.cwd(), rawPath);
  if (!fs.existsSync(packetPath)) {
    console.error(`[오류] 패킷 파일을 찾을 수 없습니다: ${packetPath}`);
    process.exit(1);
  }

  const { locale, meta, lang } = await readPacket(packetPath);
  const slug = meta.slug;
  if (!slug) {
    console.error('[오류] 패킷에 필수 항목 slug가 비어 있습니다.');
    process.exit(1);
  }

  console.log(`\n=== 반찬 패킷 가져오기 시작: ${path.basename(packetPath)} (locale=${locale}, slug=${slug}) ===`);

  // 작업 전 자동 백업
  backupExcel();

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(BANCHAN_XLSX);
  const metaWs = wb.getWorksheet('_meta');
  const langWs = wb.getWorksheet(locale);
  if (!metaWs || !langWs) {
    throw new Error(`[오류] banchan.xlsx에 _meta 또는 ${locale} 시트가 없습니다.`);
  }

  const metaHeaders = getHeaderMap(metaWs);
  const langHeaders = getHeaderMap(langWs);
  const idCol = metaHeaders.get('id')!;
  const slugCol = metaHeaders.get('slug')!;
  const isPubCol = metaHeaders.get('is_published')!;
  const ukscCol = metaHeaders.get('uksc_code');

  // related_story 등 신규 메타 열이 _meta에 없으면 끝에 추가
  if (meta.related_story && !metaHeaders.has('related_story')) {
    const newColNum = metaHeaders.size + 1;
    metaWs.getRow(1).getCell(newColNum).value = 'related_story';
    metaHeaders.set('related_story', newColNum);
  }

  // 기존 slug 검색
  let existingMetaRowNum = -1;
  let targetId = '';
  for (let r = 2; r <= metaWs.rowCount; r++) {
    const rowSlug = cellToString(metaWs.getRow(r).getCell(slugCol).value);
    if (rowSlug === slug) {
      existingMetaRowNum = r;
      targetId = cellToString(metaWs.getRow(r).getCell(idCol).value);
      break;
    }
  }

  if (meta.uksc_code) {
    meta.uksc_code = resolveUkscCode(metaWs, ukscCol, meta.uksc_code, existingMetaRowNum);
  }
  if (!meta.course && existingMetaRowNum === -1) {
    const ft = (meta.food_type || '').toUpperCase();
    meta.course = /^[RJM]\d/.test(ft) ? 'staple' : /^[TKW]\d/.test(ft) ? 'dessert' : 'banchan';
  }

  const changes: string[] = [];
  const isNew = existingMetaRowNum === -1;

  if (isNew) {
    targetId = meta.id || getNextBanchanId(metaWs, idCol);
    const newMetaRowNum = metaWs.rowCount + 1;
    const newMetaRow = metaWs.getRow(newMetaRowNum);
    newMetaRow.getCell(idCol).value = targetId;
    newMetaRow.getCell(slugCol).value = slug;
    // 새 반찬은 무조건 비공개(FALSE)로 등록
    newMetaRow.getCell(isPubCol).value = 'FALSE';
    changes.push(`_meta.id = "${targetId}" (신규)`);
    changes.push(`_meta.slug = "${slug}" (신규)`);
    changes.push(`_meta.is_published = "FALSE" (신규 기본값)`);

    for (const [k, v] of Object.entries(meta)) {
      if (k === 'id' || k === 'slug') continue;
      const col = metaHeaders.get(k);
      if (!col) continue;
      newMetaRow.getCell(col).value = v;
      changes.push(`_meta.${k} = "${shorten(v)}"`);
    }

    // 모든 언어 시트에 같은 id 행 추가 (대상 언어에는 패킷 내용 채우기)
    for (const l of ALL_LANGS) {
      const lSheet = wb.getWorksheet(l);
      if (!lSheet) continue;
      const lHeaders = getHeaderMap(lSheet);
      const lIdCol = lHeaders.get('id');
      if (!lIdCol) continue;
      const newLangRow = lSheet.getRow(lSheet.rowCount + 1);
      newLangRow.getCell(lIdCol).value = targetId;
      if (l === locale) {
        for (const [k, v] of Object.entries(lang)) {
          const col = lHeaders.get(k);
          if (!col) continue;
          newLangRow.getCell(col).value = v;
          changes.push(`${locale}.${k} = "${shorten(v)}"`);
        }
      }
    }
  } else {
    // 기존 slug: 패킷에 값이 있는 칸만 덮어쓰기 (빈 칸은 기존 값 유지)
    const metaRow = metaWs.getRow(existingMetaRowNum);
    for (const [k, v] of Object.entries(meta)) {
      if (k === 'id' || k === 'slug') continue;
      const col = metaHeaders.get(k);
      if (!col) continue;
      const oldVal = cellToString(metaRow.getCell(col).value);
      if (oldVal !== v) {
        metaRow.getCell(col).value = v;
        changes.push(`_meta.${k}: "${shorten(oldVal)}" -> "${shorten(v)}"`);
      }
    }

    // 대상 언어 시트에서 targetId 행 찾기
    const langIdCol = langHeaders.get('id')!;
    let existingLangRowNum = -1;
    for (let r = 2; r <= langWs.rowCount; r++) {
      if (cellToString(langWs.getRow(r).getCell(langIdCol).value) === targetId) {
        existingLangRowNum = r;
        break;
      }
    }
    const langRow =
      existingLangRowNum === -1 ? langWs.getRow(langWs.rowCount + 1) : langWs.getRow(existingLangRowNum);
    if (existingLangRowNum === -1) {
      langRow.getCell(langIdCol).value = targetId;
    }

    for (const [k, v] of Object.entries(lang)) {
      const col = langHeaders.get(k);
      if (!col) continue;
      const oldVal = cellToString(langRow.getCell(col).value);
      if (oldVal !== v) {
        langRow.getCell(col).value = v;
        changes.push(`${locale}.${k}: "${shorten(oldVal)}" -> "${shorten(v)}"`);
      }
    }
  }

  await wb.xlsx.writeFile(BANCHAN_XLSX);

  console.log(`\n[${isNew ? '신규 행 추가' : '기존 행 업데이트'}] id=${targetId}, slug=${slug}`);
  if (changes.length === 0) {
    console.log('  (변경된 필드가 없습니다)');
  } else {
    console.log(`  변경된 필드 (${changes.length}건):`);
    changes.forEach((c) => console.log(`   - ${c}`));
  }

  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const tsNodeBin =
    process.platform === 'win32' ? '.\\node_modules\\.bin\\ts-node.cmd' : './node_modules/.bin/ts-node';

  console.log('\n--- [자동 실행 1/2] npm run data:build ---');
  execSync(`${npmBin} run data:build`, { cwd: process.cwd(), stdio: 'inherit' });

  console.log('\n--- [자동 실행 2/2] validate-banchan ---');
  try {
    execSync(`${tsNodeBin} data/scripts/validate-banchan.ts`, {
      cwd: process.cwd(),
      stdio: 'inherit',
    });
  } catch {
    console.warn(
      '\n[참고] validate-banchan에서 기존 공개 반찬의 미충족 항목(이미지/조리시간 등) 또는 형식 경고가 출력되었습니다. 위 로그를 확인해 주세요.'
    );
  }

  console.log('\n=== 패킷 가져오기 완료 ===\n');
}

main().catch((err) => {
  console.error('\n[패킷 가져오기 실패]', err?.message || err);
  process.exit(1);
});
