const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

const BANCHAN_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');
const CONTENT_PATH = path.join(process.cwd(), 'data/source/content.xlsx');
const DEEPL_USAGE_PATH = path.join(process.cwd(), 'data/source/.deepl_usage.json');

const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

function getDeeplUsage() {
  if (fs.existsSync(DEEPL_USAGE_PATH)) {
    try {
      const data = JSON.parse(fs.readFileSync(DEEPL_USAGE_PATH, 'utf-8'));
      // Could check if it's for current month
      return data.usage || 0;
    } catch(e) {
      return 0;
    }
  }
  return 0;
}

function reportBanchan() {
  if (!fs.existsSync(BANCHAN_PATH)) {
    console.error(`[오류] 반찬 엑셀 파일을 찾을 수 없습니다: ${BANCHAN_PATH}`);
    return;
  }
  const wb = xlsx.readFile(BANCHAN_PATH);
  const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' }) as any[];
  const koSheet = xlsx.utils.sheet_to_json(wb.Sheets['ko'] || [], { defval: '' }) as any[];
  const total = metaSheet.length;

  let published = 0;
  let draft = 0;
  let imageCount = 0;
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
      if (fs.existsSync(imgPath) && fs.statSync(imgPath).size > 0) hasImage = true;
    }
    
    if (!hasImage) missing.push('이미지');
    if (row.is_vegetarian === '') missing.push('is_vegetarian');
    if (row.total_time === '') missing.push('total_time');
    
    if (!(koRow && koRow.name && koRow.description && koRow.ingredients && koRow.instructions)) {
      missing.push('한국어 내용');
    }

    if (missing.length === 0 && !isPub) readyToPublish.push(`${id} ${name}`);
    else if (missing.length > 0) missingItems.push({ id, name, missing });
  });

  console.log('\n=========================================');
  console.log('🍔 반찬 리포트 (BANCHAN REPORT)');
  console.log('=========================================');
  console.log(`총 반찬 수: ${total} / 발행 중: ${published} / 준비 중: ${draft}`);
  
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
    console.log(`${lang.padEnd(3)} ${String(completeCount).padStart(2)}/${total} (${Math.round(pct * 100)}%)\t${bar}`);
  });

  if (readyToPublish.length > 0) {
    console.log('\n[발행 가능 상태]');
    readyToPublish.forEach(txt => console.log(`${txt} — 모든 조건 충족 (is_published=TRUE 요망)`));
  }
  if (missingItems.length > 0) {
    console.log('\n[발행까지 남은 것]');
    missingItems.forEach(item => console.log(`${item.id} ${item.name} — ${item.missing.join(', ')} 필요`));
  }
}

function reportContent() {
  if (!fs.existsSync(CONTENT_PATH)) {
    console.log('\n[안내] 문서 엑셀(content.xlsx)이 없어 문서 통계를 건너뜁니다.');
    return;
  }
  const wb = xlsx.readFile(CONTENT_PATH);
  const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' }) as any[];
  
  const langSheets: Record<string, any[]> = {};
  LANGS.forEach(lang => {
    langSheets[lang] = xlsx.utils.sheet_to_json(wb.Sheets[lang] || [], { defval: '' }) as any[];
  });

  const total = metaSheet.length;
  let published = 0;
  let draft = 0;
  const types: Record<string, number> = {};

  const docStatusMap: Record<string, any> = {};

  metaSheet.forEach(row => {
    const isPub = String(row.is_published).toUpperCase() === 'TRUE';
    if (isPub) published++;
    else draft++;

    const t = row.content_type || 'unknown';
    types[t] = (types[t] || 0) + 1;

    const id = row.id;
    const missing: string[] = [];
    if (!row.cover_image) missing.push('이미지');
    // We can add logic to check actual markdown file existence later
    
    docStatusMap[id] = {
      type: t,
      slug: row.slug || id,
      missing,
      langs: {}
    };

    LANGS.forEach(lang => {
      const lRow = langSheets[lang].find(r => r.id === id);
      if (lRow && lRow.title) {
        let display = '─';
        let src = String(lRow.translation_source).toLowerCase();
        let rev = String(lRow.reviewed).toUpperCase() === 'TRUE';
        
        if (src === 'original') display = '원본';
        else if (src === 'human') display = '휴먼';
        else if (src === 'machine') {
          if (rev) display = '기계(검수)';
          else display = '기계';
        } else display = '알수없음';
        
        docStatusMap[id].langs[lang] = { display, src, rev };
      } else {
        docStatusMap[id].langs[lang] = { display: '─', src: 'none', rev: false };
      }
    });
  });

  console.log('\n=========================================');
  console.log('📄 문서 리포트 (CONTENT REPORT)');
  console.log('=========================================');
  console.log(`[문서 현황] 총 문서 수: ${total} / 발행: ${published} / 준비 중: ${draft}`);
  console.log(`[콘텐츠 타입별] ${Object.entries(types).map(([k,v]) => `${k}: ${v}`).join(' / ')}`);

  console.log('\n[번역 현황]');
  console.log(`문서${' '.repeat(20)}ko     en     ja     zh     es     ar     ru     fr`);
  
  metaSheet.forEach(row => {
    const id = row.id;
    const doc = docStatusMap[id];
    let name = `${doc.type}/${doc.slug}`;
    if (name.length > 20) name = name.substring(0, 19) + '…';
    
    const rowStr = LANGS.map(lang => {
      // pad string logic accounting for double-width korean characters can be tricky, 
      // but let's just use tab or standard pad.
      return doc.langs[lang].display.padEnd(6, ' ');
    }).join(' ');
    
    console.log(`${name.padEnd(22, ' ')}${rowStr}`);
  });

  console.log('\n[전체 요약]');
  LANGS.forEach(lang => {
    let original = 0, machine = 0, human = 0, reviewed = 0, exist = 0;
    metaSheet.forEach(row => {
      const d = docStatusMap[row.id].langs[lang];
      if (d.src !== 'none') exist++;
      if (d.src === 'original') original++;
      if (d.src === 'machine') {
        machine++;
        if (d.rev) reviewed++;
      }
      if (d.src === 'human') human++;
    });
    
    if (lang === 'ko') {
      console.log(`${lang}  ${exist}/${total} 원본`);
    } else {
      console.log(`${lang}  ${exist}/${total} (기계 ${machine}, 휴먼 ${human}, 검수 ${reviewed})`);
    }
  });

  console.log('\n[발행까지 남은 것]');
  metaSheet.forEach(row => {
    const isPub = String(row.is_published).toUpperCase() === 'TRUE';
    if (!isPub) {
      const doc = docStatusMap[row.id];
      const needs = [...doc.missing];
      // Require english review
      if (doc.langs['en'].src === 'machine' && !doc.langs['en'].rev) {
        needs.push('en 검수 필요');
      } else if (doc.langs['en'].src === 'none') {
        needs.push('en 번역 필요');
      }
      if (needs.length > 0) {
        console.log(`${doc.type}/${doc.slug} — ${needs.join(', ')}`);
      }
    }
  });

  const usage = getDeeplUsage();
  console.log('\n[DeepL 사용량]');
  console.log(`이번 달: ${usage.toLocaleString()} / 500,000 자`);
  console.log();
}

reportBanchan();
reportContent();
