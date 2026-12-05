const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const { getPublishStatus } = require('./lib/publish-rules');

const BANCHAN_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');

const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

function reportBanchan() {
  if (!fs.existsSync(BANCHAN_PATH)) {
    console.error(`[오류] 반찬 엑셀 파일을 찾을 수 없습니다: ${BANCHAN_PATH}`);
    return;
  }
  const wb = xlsx.readFile(BANCHAN_PATH);
  const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' }) as any[];
  const koSheet = xlsx.utils.sheet_to_json(wb.Sheets['ko'] || [], { defval: '' }) as any[];
  const foodTypesSheet = xlsx.utils.sheet_to_json(wb.Sheets['_food_types'] || [], { defval: '' }) as any[];
  const cookingMethodsSheet = xlsx.utils.sheet_to_json(wb.Sheets['_cooking_methods'] || [], { defval: '' }) as any[];
  
  const foodTypes = new Set(foodTypesSheet.map(c => c.id));
  const cookingMethods = new Set(cookingMethodsSheet.map(c => c.id));

  const total = metaSheet.length;

  let published = 0;
  let draft = 0;
  let readyCount = 0;
  
  const readyToPublish: { id: string, name: string, warnings: string[] }[] = [];
  const missingItems: { id: string; name: string; missingRequired: string[], formatErrors: string[] }[] = [];
  const missingFreq: Record<string, number> = {};

  const seenSlugs = new Set<string>();
  const seenUkscCodes = new Set<string>();

  metaSheet.forEach(row => {
    const isPub = String(row.is_published).toUpperCase() === 'TRUE';
    if (isPub) published++;
    else draft++;

    const id = row.id;
    const koRow = koSheet.find(k => k.id === id);
    const name = koRow ? koRow.name : '이름없음';

    const status = getPublishStatus(row, koRow, foodTypes, cookingMethods, seenSlugs, seenUkscCodes, true);
    if (row.slug) seenSlugs.add(String(row.slug).trim());
    if (row.uksc_code) seenUkscCodes.add(String(row.uksc_code).trim());

    if (status.canPublish) {
      if (!isPub) {
        readyCount++;
        readyToPublish.push({ id, name, warnings: status.qualityWarnings });
      }
    } else {
      if (!isPub) {
        missingItems.push({ id, name, missingRequired: status.missingRequired, formatErrors: status.formatErrors });
      }
      
      const countedFields = new Set<string>();
      status.missingRequired.forEach((f: string) => {
        let displayField = f;
        if (f === 'image_file') displayField = '이미지 파일 없음';
        missingFreq[displayField] = (missingFreq[displayField] || 0) + 1;
        countedFields.add(f);
      });
      status.formatErrors.forEach((e: string) => {
        const field = e.split(']')[0].replace('[', '');
        if (!countedFields.has(field)) {
          missingFreq[field] = (missingFreq[field] || 0) + 1;
          countedFields.add(field);
        }
      });
    }
  });

  console.log('\n==============================');
  console.log('[전체 현황]');
  console.log(`총 ${total}개 / 발행 중 ${published} / 발행 가능 ${readyCount} / 준비 중 ${draft}`);

  const banchanRows = metaSheet.filter(r => (String(r.course || '').trim() || 'banchan') === 'banchan');
  const stapleRows = metaSheet.filter(r => String(r.course || '').trim() === 'staple');
  const banchanPub = banchanRows.filter(r => String(r.is_published).toUpperCase() === 'TRUE').length;
  const staplePub = stapleRows.filter(r => String(r.is_published).toUpperCase() === 'TRUE').length;
  console.log(`- 반찬(A~H): 전체 ${banchanRows.length}개 / 공개 ${banchanPub}개`);
  console.log(`- 주식(R·J·M): 전체 ${stapleRows.length}개 / 공개 ${staplePub}개`);
  const stapleTypes = foodTypesSheet.filter((ft: any) => /^[RJM]/.test(String(ft.id || '')));
  if (stapleTypes.length > 0) {
    console.log('\n[주식 세부유형별 현황 (R1~M4)]');
    stapleTypes.forEach((ft: any) => {
      const inType = stapleRows.filter(r => String(r.food_type || '').trim() === ft.id);
      const inTypePub = inType.filter(r => String(r.is_published).toUpperCase() === 'TRUE').length;
      console.log(`  ${ft.id} ${ft.type_name}: 전체 ${inType.length} / 공개 ${inTypePub}`);
    });
  }

  console.log(`\n[발행 가능] (${readyCount})`);
  readyToPublish.forEach(item => {
    console.log(`${item.id} ${item.name} (발행 가능)`);
    if (item.warnings.length > 0) {
      item.warnings.forEach(w => console.log(`    ⚠ ${w}`));
    }
  });

  console.log(`\n[발행까지 남은 것] (${missingItems.length})`);
  
  const showFull = process.argv.includes('--full');
  const itemsToShow = showFull ? missingItems : missingItems.slice(0, 10);
  
  itemsToShow.forEach(item => {
    console.log(`${item.id} ${item.name}`);
    const missing = item.missingRequired.filter(f => f !== 'image_file');
    const missingImage = item.missingRequired.includes('image_file');
    if (missing.length > 0) {
      console.log(`    필수 누락: ${missing.join(', ')}`);
    }
    if (missingImage) {
      console.log(`    파일 문제: 이미지 파일 없음 (${item.id}.webp)`);
    }
    if (item.formatErrors.length > 0) {
      console.log(`    오류: ${item.formatErrors.map(e => e.replace(/^\[.*?\]\s/, '')).join(', ')}`);
    }
  });
  
  if (!showFull && missingItems.length > 10) {
    console.log(`  ... 외 ${missingItems.length - 10}건 (전체 목록은 npm run data:report -- --full 실행)`);
  }

  console.log('\n[언어별 완성도]');
  const TOTAL_BAR = 12;
  LANGS.forEach(lang => {
    const sheet = xlsx.utils.sheet_to_json(wb.Sheets[lang] || [], { defval: '' }) as any[];
    let completeCount = 0;
    sheet.forEach(row => {
      if (row.name && row.description && row.ingredients && row.instructions) completeCount++;
    });
    const pct = total === 0 ? 0 : completeCount / total;
    const filled = Math.round(pct * TOTAL_BAR);
    const empty = TOTAL_BAR - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    console.log(`${lang.padEnd(3)} ${String(completeCount).padStart(2)}/${total} (${Math.round(pct * 100)}%)\\t${bar}`);
  });

  console.log('\n[가장 많이 누락된 항목]');
  const sortedMissing = Object.entries(missingFreq).sort((a, b) => b[1] - a[1]);
  sortedMissing.forEach(([field, count]) => {
    console.log(`${field.padEnd(15)} ${count}건`);
  });
  console.log('==============================\n');
}

reportBanchan();
