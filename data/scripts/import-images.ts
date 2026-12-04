const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const ExcelJS = require('exceljs');
const sharp = require('sharp');
const { backupExcel } = require('./excel-guard');

const BANCHAN_XLSX = path.join(process.cwd(), 'data/source/banchan.xlsx');
const PUBLIC_IMG_DIR = path.join(process.cwd(), 'public/images/banchan');
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.heic']);

interface ImportedEntry {
  koName: string;
  slug: string;
  outPath: string;
  width: number;
  height: number;
  bytes: number;
  srcFile: string;
}

function findRepresentativeFile(folderPath: string): string | null {
  const files: string[] = fs
    .readdirSync(folderPath, { withFileTypes: true })
    .filter((d: any) => d.isFile() && !d.name.startsWith('~$') && !d.name.startsWith('.'))
    .map((d: any) => String(d.name))
    .filter((name: string) => ALLOWED_EXT.has(path.extname(name).toLowerCase()))
    .sort((a: string, b: string) => a.localeCompare(b, 'ko'));

  if (files.length === 0) return null;
  const rep = files.find((name: string) => name.includes('대표'));
  return rep || files[0];
}

async function processImage(srcPath: string, outPath: string, slug: string): Promise<{ width: number; height: number; bytes: number }> {
  const inputBuf = fs.readFileSync(srcPath);
  // .rotate() applies EXIF orientation and sharp strips EXIF/GPS by default when withMetadata() is not called
  const oriented = sharp(inputBuf).rotate();
  const { data: rawBuf, info } = await oriented.toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const longEdge = Math.max(w, h);
  if (longEdge < 1200) {
    console.warn(`  [경고] ${slug}: 원본 긴 변이 1,200px 미만입니다 (${w}×${h}px). 확대하지 않고 처리합니다.`);
  }

  // 4:3 center crop without enlargement
  const targetRatio = 4 / 3;
  let cropW = w;
  let cropH = h;
  if (w / h > targetRatio) {
    cropW = Math.round(h * targetRatio);
  } else {
    cropH = Math.round(w / targetRatio);
  }

  const outW = Math.min(1600, cropW);
  const outH = Math.round(outW * 3 / 4);

  let chosenBuf: Buffer | null = null;
  for (const q of [82, 75, 68, 60]) {
    const candidate = await sharp(rawBuf)
      .extract({
        left: Math.max(0, Math.floor((w - cropW) / 2)),
        top: Math.max(0, Math.floor((h - cropH) / 2)),
        width: cropW,
        height: cropH,
      })
      .resize(outW, outH, { fit: 'fill', withoutEnlargement: true })
      .webp({ quality: q })
      .toBuffer();

    chosenBuf = candidate;
    if (candidate.length <= 200 * 1024) {
      break;
    }
  }

  if (!chosenBuf) {
    throw new Error(`WebP 변환 실패: ${srcPath}`);
  }
  if (chosenBuf.length > 300 * 1024) {
    console.warn(`  [경고] ${slug}: WebP 용량이 300KB를 초과했습니다 (${(chosenBuf.length / 1024).toFixed(1)}KB).`);
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, chosenBuf);
  const outMeta = await sharp(chosenBuf).metadata();
  return {
    width: outMeta.width || outW,
    height: outMeta.height || outH,
    bytes: chosenBuf.length,
  };
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function generateContactSheet(entries: ImportedEntry[], outSheetPath: string): Promise<void> {
  if (entries.length === 0) return;
  const cols = Math.min(3, entries.length);
  const rows = Math.ceil(entries.length / cols);
  const tileW = 600;
  const tileH = 450;
  const gap = 30;
  const labelH = 75;
  const headerH = 70;
  const W = gap + cols * (tileW + gap);
  const H = headerH + rows * (tileH + labelH + gap);

  const composites: any[] = [];
  let labelsSvg = '';

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = gap + col * (tileW + gap);
    const y = headerH + row * (tileH + labelH + gap);

    const tile = await sharp(e.outPath)
      .resize(tileW, tileH, { fit: 'cover' })
      .jpeg({ quality: 90 })
      .toBuffer();
    composites.push({ input: tile, left: x, top: y });

    const kb = (e.bytes / 1024).toFixed(1);
    labelsSvg += `<text x="${x}" y="${y + tileH + 28}" font-family="Malgun Gothic, sans-serif" font-size="22" font-weight="bold" fill="#0f172a">${escapeXml(e.koName)} (${escapeXml(e.slug)})</text>`;
    labelsSvg += `<text x="${x}" y="${y + tileH + 54}" font-family="Malgun Gothic, sans-serif" font-size="17" fill="#475569">${e.width}×${e.height}px · ${kb}KB · 자체 촬영</text>`;
  }

  const svg = Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#f8fafc"/>
      <text x="${gap}" y="44" font-family="Malgun Gothic, sans-serif" font-size="28" font-weight="bold" fill="#0f172a">자체 촬영 사진 반입 검수 시트 (${entries.length}건)</text>
      <line x1="${gap}" y1="58" x2="${W - gap}" y2="58" stroke="#cbd5e1" stroke-width="2"/>
      ${labelsSvg}
    </svg>`
  );

  await sharp({
    create: { width: W, height: H, channels: 3, background: { r: 248, g: 250, b: 252 } },
  })
    .composite([{ input: svg, left: 0, top: 0 }, ...composites])
    .jpeg({ quality: 90 })
    .toFile(outSheetPath);
}

async function main() {
  const inputArg = process.argv[2];
  if (!inputArg) {
    console.error('사용법: npm run images:import -- "<04_자체사진 경로>"');
    process.exit(1);
  }
  const srcRoot = path.resolve(inputArg);
  if (!fs.existsSync(srcRoot) || !fs.statSync(srcRoot).isDirectory()) {
    console.error(`[오류] 폴더를 찾을 수 없습니다: ${srcRoot}`);
    process.exit(1);
  }

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(BANCHAN_XLSX);
  const metaSheet = wb.getWorksheet('_meta');
  const koSheet = wb.getWorksheet('ko');
  if (!metaSheet || !koSheet) {
    throw new Error('banchan.xlsx에 _meta 또는 ko 시트가 없습니다.');
  }

  // Read header indexes
  const metaHeaders: Record<string, number> = {};
  metaSheet.getRow(1).eachCell((cell: any, col: number) => {
    const k = String(cell.value || '').trim();
    if (k) metaHeaders[k] = col;
  });

  // Ensure image_source_url column exists
  if (!metaHeaders['image_source_url']) {
    const nextCol = (metaSheet.getRow(1).cellCount || Object.keys(metaHeaders).length) + 1;
    metaSheet.getRow(1).getCell(nextCol).value = 'image_source_url';
    metaHeaders['image_source_url'] = nextCol;
  }

  const koHeaders: Record<string, number> = {};
  koSheet.getRow(1).eachCell((cell: any, col: number) => {
    const k = String(cell.value || '').trim();
    if (k) koHeaders[k] = col;
  });

  // Map ko.name -> id
  const nameToId = new Map<string, string>();
  koSheet.eachRow((row: any, rowNum: number) => {
    if (rowNum === 1) return;
    const id = String(row.getCell(koHeaders['id']).value || '').trim();
    const name = String(row.getCell(koHeaders['name']).value || '').trim();
    if (id && name) nameToId.set(name, id);
  });

  // Map id -> { rowNum, slug }
  const idToMeta = new Map<string, { rowNum: number; slug: string }>();
  metaSheet.eachRow((row: any, rowNum: number) => {
    if (rowNum === 1) return;
    const id = String(row.getCell(metaHeaders['id']).value || '').trim();
    const slug = String(row.getCell(metaHeaders['slug']).value || '').trim();
    if (id && slug) idToMeta.set(id, { rowNum, slug });
  });

  const dirs = fs.readdirSync(srcRoot, { withFileTypes: true }).filter((d: any) => d.isDirectory());
  const unmatched: string[] = [];
  const noImageDirs: string[] = [];
  const imported: ImportedEntry[] = [];

  for (const dir of dirs) {
    const koName = dir.name.trim();
    const id = nameToId.get(koName);
    const metaInfo = id ? idToMeta.get(id) : undefined;
    if (!id || !metaInfo) {
      unmatched.push(koName);
      continue;
    }

    const folderPath = path.join(srcRoot, dir.name);
    const repFile = findRepresentativeFile(folderPath);
    if (!repFile) {
      noImageDirs.push(koName);
      continue;
    }

    const srcFilePath = path.join(folderPath, repFile);
    const outPath = path.join(PUBLIC_IMG_DIR, `${metaInfo.slug}.webp`);
    const res = await processImage(srcFilePath, outPath, metaInfo.slug);

    const row = metaSheet.getRow(metaInfo.rowNum);
    row.getCell(metaHeaders['image_file']).value = `${metaInfo.slug}.webp`;
    row.getCell(metaHeaders['image_credit']).value = '사진: K-BanChan';
    row.getCell(metaHeaders['image_license']).value = '자체 촬영';
    row.getCell(metaHeaders['image_source_url']).value = '';

    imported.push({
      koName,
      slug: metaInfo.slug,
      outPath,
      width: res.width,
      height: res.height,
      bytes: res.bytes,
      srcFile: repFile,
    });
    console.log(`[반입] ${koName} (${metaInfo.slug}) <- ${repFile} => ${res.width}×${res.height}px, ${(res.bytes / 1024).toFixed(1)}KB`);
  }

  if (imported.length > 0) {
    backupExcel();
    await wb.xlsx.writeFile(BANCHAN_XLSX);
    console.log(`\n[저장] banchan.xlsx 갱신 완료 (${imported.length}건)`);

    const sheetPath = path.join(srcRoot, 'contact_sheet_own_photos.jpg');
    await generateContactSheet(imported, sheetPath);
    console.log(`[시트] ${sheetPath}`);

    console.log('\n[빌드] npm run data:build 실행 중...');
    execSync('npm run data:build', { stdio: 'inherit' });
  } else {
    console.log('\n반입된 사진이 없어 banchan.xlsx를 수정하지 않았습니다.');
  }

  if (unmatched.length > 0) {
    console.log(`\n[건너뜀 - 이름 미매칭] (${unmatched.length}건): ${unmatched.join(', ')}`);
  }
  if (noImageDirs.length > 0) {
    console.log(`\n[건너뜀 - 이미지 파일 없음] (${noImageDirs.length}건): ${noImageDirs.join(', ')}`);
  }
}

main().catch((err) => {
  console.error('[오류]', err);
  process.exit(1);
});
