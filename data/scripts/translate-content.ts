const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const inquirer = require('inquirer');

const CONTENT_PATH = path.join(process.cwd(), 'data/source/content.xlsx');
const DEEPL_USAGE_PATH = path.join(process.cwd(), 'data/source/.deepl_usage.json');
const ENV_PATH = path.join(process.cwd(), '.env.local');

// Parse args
const args = process.argv.slice(2);
let targets: string[] = [];
let force = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--target') {
    targets = args[i + 1].split(',').map(s => s.trim().toLowerCase());
    i++;
  }
  if (args[i] === '--force') force = true;
}

if (targets.length === 0) {
  console.log('사용법: npm run content:translate -- --target en,ja [--force]');
  process.exit(1);
}

// Load .env.local manually
let deeplKey = '';
if (fs.existsSync(ENV_PATH)) {
  const envContent = fs.readFileSync(ENV_PATH, 'utf-8');
  const match = envContent.match(/DEEPL_AUTH_KEY=(.*)/);
  if (match && match[1]) deeplKey = match[1].trim();
}

function getDeeplUsage() {
  if (fs.existsSync(DEEPL_USAGE_PATH)) {
    try {
      const data = JSON.parse(fs.readFileSync(DEEPL_USAGE_PATH, 'utf-8'));
      const currentMonth = new Date().toISOString().substring(0, 7);
      if (data.month === currentMonth) {
        return data.usage || 0;
      }
      return 0; // Reset for new month
    } catch(e) {
      return 0;
    }
  }
  return 0;
}

function saveDeeplUsage(chars: number) {
  const currentUsage = getDeeplUsage();
  const currentMonth = new Date().toISOString().substring(0, 7);
  const data = {
    month: currentMonth,
    usage: currentUsage + chars
  };
  fs.writeFileSync(DEEPL_USAGE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

async function translateText(text: string, targetLang: string): Promise<string> {
  // DeepL API uses 'EN-US' or 'EN-GB' but accepts 'EN'
  let lang = targetLang.toUpperCase();
  if (lang === 'EN') lang = 'EN-US';
  
  const response = await fetch('https://api-free.deepl.com/v2/translate', {
    method: 'POST',
    headers: {
      'Authorization': `DeepL-Auth-Key ${deeplKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      text: [text],
      target_lang: lang,
      // You can inject glossary_id here later
    })
  });

  if (!response.ok) {
    throw new Error(`DeepL API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.translations[0].text;
}

async function run() {
  if (!fs.existsSync(CONTENT_PATH)) {
    console.error(`[오류] 엑셀 파일을 찾을 수 없습니다: ${CONTENT_PATH}`);
    process.exit(1);
  }

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(CONTENT_PATH);

  const koSheet = wb.getWorksheet('ko');
  if (!koSheet) {
    console.error('[오류] ko 시트를 찾을 수 없습니다.');
    process.exit(1);
  }

  // 1. Gather texts to translate
  const toTranslate: { rowNum: number, field: string, text: string, target: string, tgtFCol: number }[] = [];
  let totalChars = 0;

  const fields = ['title', 'description', 'summary', 'keywords'];

  targets.forEach(target => {
    const targetSheet = wb.getWorksheet(target);
    if (!targetSheet) {
      console.warn(`[경고] 대상 시트 ${target} 가 존재하지 않아 건너뜁니다.`);
      return;
    }

    const koHeader = koSheet.getRow(1);
    const targetHeader = targetSheet.getRow(1);
    
    const koColIndices: Record<string, number> = {};
    koHeader.eachCell((cell: any, colNumber: number) => { koColIndices[cell.value] = colNumber; });
    
    const targetColIndices: Record<string, number> = {};
    targetHeader.eachCell((cell: any, colNumber: number) => { targetColIndices[cell.value] = colNumber; });

    for (let r = 2; r <= koSheet.rowCount; r++) {
      const koRow = koSheet.getRow(r);
      const targetRow = targetSheet.getRow(r);
      
      const idCol = koColIndices['id'];
      if (!idCol) continue;
      
      const id = koRow.getCell(idCol).value;
      if (!id) continue;
      
      // Ensure target row has ID
      const targetIdCol = targetColIndices['id'];
      if (targetIdCol && !targetRow.getCell(targetIdCol).value) {
        targetRow.getCell(targetIdCol).value = id;
      }

      fields.forEach(field => {
        const koFCol = koColIndices[field];
        const tgtFCol = targetColIndices[field];
        if (!koFCol || !tgtFCol) return;
        
        const koVal = koRow.getCell(koFCol).value ? String(koRow.getCell(koFCol).value).trim() : '';
        const targetVal = targetRow.getCell(tgtFCol).value ? String(targetRow.getCell(tgtFCol).value).trim() : '';

        if (koVal) {
          if (!targetVal || force) {
            toTranslate.push({ rowNum: r, field, text: koVal, target, tgtFCol });
            totalChars += koVal.length;
          }
        }
      });
    }
  });

  if (toTranslate.length === 0) {
    console.log('번역할 새로운 텍스트가 없습니다. (이미 값이 있으면 건너뜁니다. --force 사용 가능)');
    return;
  }

  const currentUsage = getDeeplUsage();
  if (currentUsage + totalChars > 500000) {
    console.error(`[오류] 월 사용량 한도(500,000자)를 초과합니다. 현재: ${currentUsage}, 예상: ${totalChars}`);
    process.exit(1);
  }

  console.log(`\n총 ${toTranslate.length}개 항목, 예상 소비 문자 수: ${totalChars} 자`);
  console.log(`현재 월 누적 사용량: ${currentUsage} / 500,000 자`);

  if (!deeplKey) {
    console.log('\n[안내] DEEPL_AUTH_KEY가 .env.local에 설정되지 않았습니다.');
    console.log('API 호출을 건너뛰고 스크립트를 종료합니다.');
    return;
  }

  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: 'DeepL 번역을 진행하시겠습니까?',
      default: false
    }
  ]);

  if (!confirm) {
    console.log('취소되었습니다.');
    return;
  }

  console.log('\n번역 중...');
  let successCount = 0;
  
  try {
    for (const item of toTranslate) {
      const targetSheet = wb.getWorksheet(item.target);
      const translated = await translateText(item.text, item.target);
      
      const targetRow = targetSheet.getRow(item.rowNum);
      targetRow.getCell(item.tgtFCol).value = translated;
      
      // Also find translation_source and reviewed
      const header = targetSheet.getRow(1);
      let srcCol = -1, revCol = -1;
      header.eachCell((cell: any, colNumber: number) => {
        if (cell.value === 'translation_source') srcCol = colNumber;
        if (cell.value === 'reviewed') revCol = colNumber;
      });
      
      if (srcCol > 0) targetRow.getCell(srcCol).value = 'machine';
      if (revCol > 0) targetRow.getCell(revCol).value = 'FALSE';
      
      console.log(`[${item.target}] ${item.field}: ${item.text.substring(0,20)}... -> ${translated.substring(0,20)}...`);
      successCount++;
    }
    
    await wb.xlsx.writeFile(CONTENT_PATH);
    saveDeeplUsage(totalChars);
    console.log(`\n번역 완료 및 엑셀 저장 완료 (${successCount} 항목 업데이트)`);
    
  } catch (e: any) {
    console.error('\n[오류] 번역 중 문제가 발생하여 엑셀을 저장하지 않고 롤백합니다.');
    console.error(e.message);
    process.exit(1);
  }
}

run();
