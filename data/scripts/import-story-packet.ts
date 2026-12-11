const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const ExcelJS = require('exceljs');

const STORIES_XLSX = path.join(process.cwd(), 'data/source/stories.xlsx');
const ALL_LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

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

function stripEditorialTrailer(rawBody: string): string {
  return rawBody
    .replace(/\n---\s*\n+##\s*참고\s*자료[\s\S]*$/m, '')
    .replace(/\n---\s*\n+##\s*확인\s*필요[\s\S]*$/m, '')
    .replace(/\n+##\s*확인\s*필요[\s\S]*$/m, '')
    .trim();
}

function parseMarkdownPacket(filePath: string): {
  locale: string;
  frontmatter: Record<string, string>;
  body: string;
} {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    throw new Error(`[오류] 마크다운 머리말(--- ... ---)을 찾을 수 없습니다: ${filePath}`);
  }

  const frontmatter: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).trim();
    }
    if (key) frontmatter[key] = val;
  }

  const body = stripEditorialTrailer(match[2].trim());
  const locale = (frontmatter.locale && ALL_LANGS.includes(frontmatter.locale.toLowerCase()))
    ? frontmatter.locale.toLowerCase()
    : inferLocaleFromFilename(filePath);

  return { locale, frontmatter, body };
}

function getNextStoryId(metaWs: any, idCol: number): string {
  let maxNum = 0;
  for (let r = 2; r <= metaWs.rowCount; r++) {
    const v = cellToString(metaWs.getRow(r).getCell(idCol).value);
    const m = v.match(/^story-(\d+)$/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  return `story-${maxNum + 1}`;
}

async function importStoryPacket(rawPath: string) {
  const packetPath = path.resolve(process.cwd(), rawPath);
  if (!fs.existsSync(packetPath)) {
    throw new Error(`[오류] 스토리 패킷 파일을 찾을 수 없습니다: ${packetPath}`);
  }
  if (!fs.existsSync(STORIES_XLSX)) {
    throw new Error(`[오류] stories.xlsx가 없습니다: ${STORIES_XLSX}`);
  }

  const { locale, frontmatter, body } = parseMarkdownPacket(packetPath);
  const slug = frontmatter.slug;
  if (!slug) {
    throw new Error('[오류] 스토리 패킷 머리말에 필수 항목 slug가 없습니다.');
  }

  console.log(`\n=== 스토리 패킷 가져오기 시작: ${path.basename(packetPath)} (locale=${locale}, slug=${slug}) ===`);

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(STORIES_XLSX);
  const metaWs = wb.getWorksheet('_meta');
  const langWs = wb.getWorksheet(locale);
  if (!metaWs || !langWs) {
    throw new Error(`[오류] stories.xlsx에 _meta 또는 ${locale} 시트가 없습니다.`);
  }

  const metaHeaders = getHeaderMap(metaWs);
  const idCol = metaHeaders.get('id')!;
  const slugCol = metaHeaders.get('slug')!;
  const statusCol = metaHeaders.get('status')!;
  const isPubCol = metaHeaders.get('is_published')!;
  const pubDateCol = metaHeaders.get('published_date')!;
  const relDishesCol = metaHeaders.get('related_dishes')!;
  let relIngCol: number;
  const existingRelIngCol = metaHeaders.get('related_ingredients');
  if (existingRelIngCol) {
    relIngCol = existingRelIngCol;
  } else {
    relIngCol = metaWs.columnCount + 1;
    metaWs.getRow(1).getCell(relIngCol).value = 'related_ingredients';
    metaHeaders.set('related_ingredients', relIngCol);
  }
  const refsCol = metaHeaders.get('refs')!;
  const authorCol = metaHeaders.get('author')!;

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

  const isNew = existingMetaRowNum === -1;
  const relatedDishes = (frontmatter.related_dishes || '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(';');
  const relatedIngredients = (frontmatter.related_ingredients || '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(';');
  const refs = (frontmatter.refs || '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(';');
  const hasExplicitPublish = typeof frontmatter.is_published === 'string' && frontmatter.is_published.trim() !== '';
  const isPublishedStr = String(frontmatter.is_published || '').trim().toUpperCase() === 'TRUE' ? 'TRUE' : 'FALSE';
  const todayKst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  const publishedDate = frontmatter.datePublished || frontmatter.published_date || todayKst;
  const author = frontmatter.author || 'K-BanChan 편집부';

  if (isNew) {
    targetId = getNextStoryId(metaWs, idCol);
    const newRow = metaWs.getRow(metaWs.rowCount + 1);
    newRow.getCell(idCol).value = targetId;
    newRow.getCell(slugCol).value = slug;
    newRow.getCell(statusCol).value = 'published';
    newRow.getCell(isPubCol).value = isPublishedStr;
    newRow.getCell(pubDateCol).value = publishedDate;
    newRow.getCell(relDishesCol).value = relatedDishes;
    newRow.getCell(relIngCol).value = relatedIngredients;
    newRow.getCell(refsCol).value = refs;
    newRow.getCell(authorCol).value = author;

    for (const l of ALL_LANGS) {
      const lSheet = wb.getWorksheet(l);
      if (!lSheet) continue;
      const lHeaders = getHeaderMap(lSheet);
      const lIdCol = lHeaders.get('id')!;
      const lRow = lSheet.getRow(lSheet.rowCount + 1);
      lRow.getCell(lIdCol).value = targetId;
      if (l === locale) {
        lRow.getCell(lHeaders.get('title')!).value = frontmatter.title || '';
        lRow.getCell(lHeaders.get('description')!).value = frontmatter.description || '';
        lRow.getCell(lHeaders.get('body')!).value = body;
        lRow.getCell(lHeaders.get('keywords')!).value = frontmatter.keywords || '';
      }
    }
  } else {
    const metaRow = metaWs.getRow(existingMetaRowNum);
    metaRow.getCell(statusCol).value = 'published';
    if (hasExplicitPublish) {
      metaRow.getCell(isPubCol).value = isPublishedStr;
    }
    if (!cellToString(metaRow.getCell(pubDateCol).value)) {
      metaRow.getCell(pubDateCol).value = publishedDate;
    }
    if (relatedDishes) metaRow.getCell(relDishesCol).value = relatedDishes;
    if (relatedIngredients) metaRow.getCell(relIngCol).value = relatedIngredients;
    if (refs) metaRow.getCell(refsCol).value = refs;
    if (author) metaRow.getCell(authorCol).value = author;

    const lHeaders = getHeaderMap(langWs);
    const lIdCol = lHeaders.get('id')!;
    let lRowNum = -1;
    for (let r = 2; r <= langWs.rowCount; r++) {
      if (cellToString(langWs.getRow(r).getCell(lIdCol).value) === targetId) {
        lRowNum = r;
        break;
      }
    }
    const lRow = lRowNum === -1 ? langWs.getRow(langWs.rowCount + 1) : langWs.getRow(lRowNum);
    if (lRowNum === -1) lRow.getCell(lIdCol).value = targetId;
    if (frontmatter.title) lRow.getCell(lHeaders.get('title')!).value = frontmatter.title;
    if (frontmatter.description) lRow.getCell(lHeaders.get('description')!).value = frontmatter.description;
    if (body) lRow.getCell(lHeaders.get('body')!).value = body;
    if (frontmatter.keywords) lRow.getCell(lHeaders.get('keywords')!).value = frontmatter.keywords;
  }

  await wb.xlsx.writeFile(STORIES_XLSX);
  console.log(`[${isNew ? '신규 행 추가' : '기존 행 업데이트'}] id=${targetId}, slug=${slug}, status=published`);

  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log('\n--- [자동 실행] npm run data:build ---');
  execSync(`${npmBin} run data:build`, { cwd: process.cwd(), stdio: 'inherit' });
  console.log('\n=== 스토리 패킷 가져오기 완료 ===\n');
}

module.exports = { importStoryPacket };

if (require.main === module) {
  const args = process.argv.slice(2).filter((a) => a !== '--');
  if (!args[0]) {
    console.error('사용법: ts-node data/scripts/import-story-packet.ts <story_*.md>');
    process.exit(1);
  }
  importStoryPacket(args[0]).catch((err: any) => {
    console.error('\n[스토리 패킷 가져오기 실패]', err?.message || err);
    process.exit(1);
  });
}
