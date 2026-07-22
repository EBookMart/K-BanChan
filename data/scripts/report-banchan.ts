const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

const DEFAULT_EXCEL_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');
const EXCEL_PATH = process.argv[2] ? path.resolve(process.cwd(), process.argv[2]) : DEFAULT_EXCEL_PATH;

if (!fs.existsSync(EXCEL_PATH)) {
  console.error(`[오류] 엑셀 파일을 찾을 수 없습니다: ${EXCEL_PATH}`);
  process.exit(1);
}

const wb = xlsx.readFile(EXCEL_PATH);
const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'], { defval: '' }) as any[];
const koSheet = xlsx.utils.sheet_to_json(wb.Sheets['ko'], { defval: '' }) as any[];
const total = metaSheet.length;

let published = 0;
let draft = 0;
let imageCount = 0;
let vegetarianCount = 0;
let timeCount = 0;

const readyToPublish: string[] = [];
const missingItems: { id: string; name: string; missing: string[] }[] = [];

metaSheet.forEach(row => {
  const isPub = String(row.is_published).toUpperCase() === 'TRUE';
  if (isPub) published++;
  else draft++;

  const id = row.id;
  const koRow = koSheet.find(k => k.id === id);
  const name = koRow ? koRow.name : '이름없음';

  const missing: string[] = [];
  let hasImage = false;
  
  const img = String(row.image_file || '').trim();
  if (img) {
    const imgPath = path.join(process.cwd(), 'public/images/banchan', img);
    if (fs.existsSync(imgPath) && fs.statSync(imgPath).size > 0) {
      hasImage = true;
      imageCount++;
    }
  }
  
  if (!hasImage) missing.push('이미지');

  if (row.is_vegetarian !== '') vegetarianCount++;
  else missing.push('is_vegetarian/vegan');

  if (row.total_time !== '') timeCount++;
  else missing.push('total_time');
  
  let koComplete = false;
  if (koRow && koRow.name && koRow.description && koRow.ingredients && koRow.instructions) {
    koComplete = true;
  } else {
    missing.push('한국어 내용(본문/재료/조리법)');
  }

  if (missing.length === 0 && !isPub) {
    readyToPublish.push(`${id} ${name}`);
  } else if (missing.length > 0) {
    missingItems.push({ id, name, missing });
  }
});

console.log('\n[전체 현황]');
console.log(`총 반찬 수: ${total} / 발행 중(is_published=TRUE): ${published} / 준비 중: ${draft}`);

console.log('\n[언어별 완성도]');
const langs = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];
const TOTAL_BAR = 12;

langs.forEach(lang => {
  const sheet = xlsx.utils.sheet_to_json(wb.Sheets[lang] || [], { defval: '' }) as any[];
  let completeCount = 0;
  
  sheet.forEach(row => {
    if (row.name && row.description && row.ingredients && row.instructions) {
      completeCount++;
    }
  });
  
  const pct = total === 0 ? 0 : completeCount / total;
  const filled = Math.round(pct * TOTAL_BAR);
  const empty = TOTAL_BAR - filled;
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  
  console.log(`${lang.padEnd(3)} ${String(completeCount).padStart(2)}/${total} (${Math.round(pct * 100)}%)\t${bar}`);
});

console.log('\n[필드별 채움률]');
console.log(`total_time      ${timeCount}/${total}`);
console.log(`is_vegetarian   ${vegetarianCount}/${total}`);
console.log(`image_file      ${imageCount}/${total} (실제 파일 존재 기준)`);

if (readyToPublish.length > 0) {
  console.log('\n[발행 가능 상태]');
  readyToPublish.forEach(txt => console.log(`${txt} — 모든 조건 충족. is_published를 TRUE로 변경하세요`));
}

if (missingItems.length > 0) {
  console.log('\n[발행까지 남은 것]');
  // 상위 10개만 보여주거나 전부 보여주거나. 일단 전부 표시
  missingItems.forEach(item => {
    console.log(`${item.id} ${item.name} — ${item.missing.join(', ')} 필요`);
  });
}

console.log();
