const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const ExcelJS = require('exceljs');

const COLLECTIONS_XLSX = path.join(process.cwd(), 'data/source/collections.xlsx');
const ALL_LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

const META_COLS = [
  'id',
  'slug',
  'status',
  'is_published',
  'season',
  'months',
  'feature_from',
  'feature_to',
  'items',
  'stories',
  'refs',
  'published_date',
  'modified_date',
  'author',
];

const LANG_COLS = ['id', 'title', 'description', 'body', 'keywords'];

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

  const body = match[2].trim();
  const locale = (frontmatter.locale && ALL_LANGS.includes(frontmatter.locale.toLowerCase()))
    ? frontmatter.locale.toLowerCase()
    : inferLocaleFromFilename(filePath);

  return { locale, frontmatter, body };
}

function getNextCollectionId(metaWs: any, idCol: number): string {
  let maxNum = 0;
  for (let r = 2; r <= metaWs.rowCount; r++) {
    const v = cellToString(metaWs.getRow(r).getCell(idCol).value);
    const m = v.match(/^collection-(\d+)$/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  return `collection-${maxNum + 1}`;
}

async function ensureWorkbook(): Promise<any> {
  const wb = new ExcelJS.Workbook();
  if (fs.existsSync(COLLECTIONS_XLSX)) {
    await wb.xlsx.readFile(COLLECTIONS_XLSX);
    return wb;
  }

  const metaWs = wb.addWorksheet('_meta');
  metaWs.addRow(META_COLS);
  for (const lang of ALL_LANGS) {
    const lWs = wb.addWorksheet(lang);
    lWs.addRow(LANG_COLS);
  }
  return wb;
}

async function importCollectionPacket(rawPath: string) {
  const packetPath = path.resolve(process.cwd(), rawPath);
  if (!fs.existsSync(packetPath)) {
    throw new Error(`[오류] 컬렉션 패킷 파일을 찾을 수 없습니다: ${packetPath}`);
  }

  const { locale, frontmatter, body } = parseMarkdownPacket(packetPath);
  const slug = frontmatter.slug;
  if (!slug) {
    throw new Error('[오류] 컬렉션 패킷 머리말에 필수 항목 slug가 없습니다.');
  }

  console.log(`\n=== 컬렉션 패킷 가져오기 시작: ${path.basename(packetPath)} (locale=${locale}, slug=${slug}) ===`);

  const wb = await ensureWorkbook();
  const metaWs = wb.getWorksheet('_meta');
  const langWs = wb.getWorksheet(locale);
  if (!metaWs || !langWs) {
    throw new Error(`[오류] collections.xlsx에 _meta 또는 ${locale} 시트가 없습니다.`);
  }

  const metaHeaders = getHeaderMap(metaWs);
  const idCol = metaHeaders.get('id')!;
  const slugCol = metaHeaders.get('slug')!;
  const statusCol = metaHeaders.get('status')!;
  const isPubCol = metaHeaders.get('is_published')!;
  const seasonCol = metaHeaders.get('season')!;
  const monthsCol = metaHeaders.get('months')!;
  const featureFromCol = metaHeaders.get('feature_from')!;
  const featureToCol = metaHeaders.get('feature_to')!;
  const itemsCol = metaHeaders.get('items')!;
  const storiesCol = metaHeaders.get('stories')!;
  const refsCol = metaHeaders.get('refs')!;
  const pubDateCol = metaHeaders.get('published_date')!;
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
  const items = (frontmatter.items || '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(';');
  const stories = (frontmatter.stories || '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(';');
  const refs = (frontmatter.refs || '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(';');
  const publishedDate = frontmatter.datePublished || frontmatter.published_date || '2026-12-05';
  const author = frontmatter.author || 'K-BanChan 편집부';

  if (isNew) {
    targetId = getNextCollectionId(metaWs, idCol);
    const newRow = metaWs.getRow(metaWs.rowCount + 1);
    newRow.getCell(idCol).value = targetId;
    newRow.getCell(slugCol).value = slug;
    newRow.getCell(statusCol).value = 'published';
    newRow.getCell(isPubCol).value = 'FALSE';
    newRow.getCell(seasonCol).value = frontmatter.season || '';
    newRow.getCell(monthsCol).value = frontmatter.months || '';
    newRow.getCell(featureFromCol).value = frontmatter.feature_from || '';
    newRow.getCell(featureToCol).value = frontmatter.feature_to || '';
    newRow.getCell(itemsCol).value = items;
    newRow.getCell(storiesCol).value = stories;
    newRow.getCell(refsCol).value = refs;
    newRow.getCell(pubDateCol).value = publishedDate;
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
    if (frontmatter.season) metaRow.getCell(seasonCol).value = frontmatter.season;
    if (frontmatter.months) metaRow.getCell(monthsCol).value = frontmatter.months;
    if (frontmatter.feature_from) metaRow.getCell(featureFromCol).value = frontmatter.feature_from;
    if (frontmatter.feature_to) metaRow.getCell(featureToCol).value = frontmatter.feature_to;
    if (items) metaRow.getCell(itemsCol).value = items;
    if (stories) metaRow.getCell(storiesCol).value = stories;
    if (refs) metaRow.getCell(refsCol).value = refs;
    if (!cellToString(metaRow.getCell(pubDateCol).value)) {
      metaRow.getCell(pubDateCol).value = publishedDate;
    }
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

  fs.mkdirSync(path.dirname(COLLECTIONS_XLSX), { recursive: true });
  await wb.xlsx.writeFile(COLLECTIONS_XLSX);
  console.log(`[${isNew ? '신규 행 추가' : '기존 행 업데이트'}] id=${targetId}, slug=${slug}, status=published`);

  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log('\n--- [자동 실행] npm run data:build ---');
  execSync(`${npmBin} run data:build`, { cwd: process.cwd(), stdio: 'inherit' });
  console.log('\n=== 컬렉션 패킷 가져오기 완료 ===\n');
}

module.exports = { importCollectionPacket };

if (require.main === module) {
  const args = process.argv.slice(2).filter((a) => a !== '--');
  if (!args[0]) {
    console.error('사용법: ts-node data/scripts/import-collection-packet.ts <collection_*.md>');
    process.exit(1);
  }
  importCollectionPacket(args[0]).catch((err: any) => {
    console.error('\n[컬렉션 패킷 가져오기 실패]', err?.message || err);
    process.exit(1);
  });
}
