const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const ExcelJS = require('exceljs');
const { backupExcel, compareAndValidate } = require('./excel-guard');

const EXCEL_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');

function checkExcelLock() {
  const LOCK_PATH = path.join(process.cwd(), 'data/source/~$banchan.xlsx');
  let isLocked = false;
  if (fs.existsSync(LOCK_PATH)) {
    isLocked = true;
  } else {
    try {
      const fd = fs.openSync(EXCEL_PATH, 'r+');
      fs.closeSync(fd);
    } catch (e: any) {
      if (e.code === 'EBUSY' || e.code === 'EPERM') {
        isLocked = true;
      }
    }
  }

  if (isLocked) {
    console.error(`┌────────────────────────────────────────┐
│ 엑셀 파일이 열려 있습니다               │
│                                        │
│ banchan.xlsx를 닫고 다시 실행하세요.    │
│ 저장하지 않은 내용이 있다면 먼저        │
│ 저장 후 닫아주세요.                    │
└────────────────────────────────────────┘`);
    process.exit(1);
  }
}

async function formatExcel() {
  checkExcelLock();
  console.log('Reading data...');
  // Read all data using xlsx to ensure data integrity
  const wbXlsx = xlsx.readFile(EXCEL_PATH);
  
  const sheetData: Record<string, any[]> = {};
  wbXlsx.SheetNames.forEach((name: string) => {
    sheetData[name] = xlsx.utils.sheet_to_json(wbXlsx.Sheets[name], { defval: '' });
  });

  console.log('Building new workbook with ExcelJS...');
  const wb = new ExcelJS.Workbook();
  wb.creator = 'K-BanChan Pipeline';

  // 1. _README
  const readme = wb.addWorksheet('_README');
  readme.views = [{ state: 'frozen', ySplit: 1 }];
  readme.columns = [
    { header: '항목', key: 'title', width: 25 },
    { header: '내용', key: 'content', width: 100 }
  ];
  
  readme.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  readme.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } }; // Dark slate

  readme.addRows([
    { title: '시트 역할: _meta', content: '반찬의 공통 속성(ID, 카테고리, 속성 등)을 관리합니다.' },
    { title: '시트 역할: _categories', content: '절대 수정하지 마세요. (시스템용)' },
    { title: '시트 역할: 언어(ko, en 등)', content: '각 언어별 번역을 관리합니다. ID가 _meta와 일치해야 노출됩니다.' },
    { title: '필수/선택 컬럼 색상', content: '진한 남색 배경은 필수, 연한 회색은 선택, 짙은 회색은 자동생성이므로 수정하지 마세요.' },
    { title: '배열 입력: 파이프(|)', content: '여러 개를 적을 때는 쉼표가 아닌 줄바꿈(Alt+Enter)을 씁니다. 파이프는 더 이상 사용하지 않습니다.' },
    { title: '조리법 단계: 이중콜론(::)', content: '단계명::설명::시간(초) 로 분리합니다. (예: 썰기::파를 썹니다::60) 반드시 줄바꿈으로 단계를 나누세요.' },
    { title: '자주 하는 실수 1', content: '조리법에 :: 를 빼먹거나 1개 덩어리로만 적는 경우 화면이 깨집니다.' },
    { title: '자주 하는 실수 2', content: 'is_published 를 비워두면 빌드 시 0건이 배포될 수 있습니다.' },
    { title: '자주 하는 실수 3', content: '이미지 파일 이름에 한글이나 공백을 섞어 쓴 경우.' },
    { title: '자주 하는 실수 4', content: '파일 확장자가 .webp가 아닌데 이미지 파일명에 적은 경우.' },
    { title: '자주 하는 실수 5', content: '줄바꿈 대신 쉼표(,)나 파이프(|)로 재료를 적은 경우.' },
    { title: '작업 순서 요약', content: '_meta 작성 -> ko 작성 -> 이미지 폴더 저장 -> npm run data:check -> is_published=TRUE' },
    { title: 'description', content: '검색 결과에 표시되는 짧은 소개 (155자 이내)' },
    { title: 'modified_recipe', content: '기본 레시피의 변형·응용 방법' },
    { title: 'summary', content: '반찬에 얽힌 이야기, 문화적 배경, 상세 설명' }
  ]);
  
  readme.eachRow((row: any, rowNumber: number) => {
    row.eachCell((cell: any) => {
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
  });

  // Helper for styles
  const applyStyles = (sheet: any, isMeta: boolean) => {
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    const headerRow = sheet.getRow(1);
    
    sheet.columns.forEach((col: any, index: number) => {
      const field = col.key;
      const cell = headerRow.getCell(index + 1);
      cell.font = { bold: true };

      // Determine required vs optional vs read-only
      let isRequired = false;
      let isReadOnly = false;
      
      if (isMeta) {
        if (['id', 'slug', 'category', 'image_file', 'image_source', 'is_published', 'published_date', 'is_vegetarian', 'is_vegan'].includes(field)) isRequired = true;
        if (['uksc_code', 'rank', 'slug'].includes(field)) isReadOnly = true; // slug is mostly read-only now
      } else {
        if (['id', 'name', 'summary', 'ingredients', 'instructions'].includes(field)) isRequired = true;
      }

      if (isReadOnly) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF9CA3AF' } }; // Gray
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.note = '자동 생성 컬럼입니다. 수정하지 마세요.';
      } else if (isRequired) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } }; // Dark slate
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } }; // Light gray
        cell.font = { bold: true, color: { argb: 'FF1F2937' } };
      }

      if (['published_date', 'modified_date'].includes(field)) {
        col.numFmt = '@'; // 텍스트 서식 지정
        if (!cell.note) {
          cell.note = '반드시 YYYY-MM-DD 형식의 텍스트로 입력하세요.';
        }
      }

      // Column widths
      if (['description', 'summary', 'modified_recipe', 'ingredients', 'instructions', 'tips', 'purchase_guide'].includes(field)) {
        col.width = 60;
        col.alignment = { wrapText: true, vertical: 'top' };
      } else if (field === 'id') {
        col.width = 15;
      } else if (field === 'uksc_code' || field === 'slug') {
        col.width = 20;
      } else {
        col.width = 15;
      }
    });

    // Content wrap text for long columns
    sheet.columns.forEach((col: any) => {
      if (['description', 'summary', 'modified_recipe', 'ingredients', 'instructions', 'tips'].includes(col.key)) {
        col.eachCell((cell: any) => {
          cell.alignment = { wrapText: true, vertical: 'top' };
        });
      } else {
        col.eachCell((cell: any) => {
          if (cell._row.number !== 1) { // Skip header
            cell.alignment = { vertical: 'middle' };
          }
        });
      }
    });
  };

  // Add all sheets
  for (const sheetName of wbXlsx.SheetNames) {
    if (sheetName === '_README') continue;
    const sheet = wb.addWorksheet(sheetName);
    const data = sheetData[sheetName];
    if (data.length === 0) continue;
    
    const headers = Object.keys(data[0]);
    sheet.columns = headers.map(h => ({ header: h, key: h }));
    sheet.addRows(data);
    
    if (sheetName === '_categories') continue; // No styling needed

    applyStyles(sheet, sheetName === '_meta');

    if (sheetName === '_meta') {
      const catCodes = sheetData['_categories'].map(c => c.code).join(',');

      sheet.eachRow((row: any, rowNumber: number) => {
        if (rowNumber === 1) return;
        
        const colKeys = sheet.columns.map((c: any) => c.key);
        // Data validations
        // category
        if (colKeys.includes('category')) row.getCell('category').dataValidation = { type: 'list', allowBlank: true, formulae: [`"${catCodes}"`] };
        // difficulty
        if (colKeys.includes('difficulty')) row.getCell('difficulty').dataValidation = { type: 'list', allowBlank: true, formulae: ['"Easy,Medium,Hard"'] };
        // image_source
        if (colKeys.includes('image_source')) row.getCell('image_source').dataValidation = { type: 'list', allowBlank: true, formulae: ['"stock,own,ai"'] };
        // season
        if (colKeys.includes('season')) {
          row.getCell('season').dataValidation = { type: 'list', allowBlank: true, formulae: ['"Spring,Summer,Autumn,Winter,All"'] };
        }
        
        // Booleans
        ['is_published', 'is_vegetarian', 'is_vegan', 'is_halal_possible', 'is_gluten_free', 'featured'].forEach(field => {
          if (colKeys.includes(field)) {
            row.getCell(field).dataValidation = { type: 'list', allowBlank: true, formulae: ['"TRUE,FALSE"'] };
          }
        });

        // Numbers
        const applyWholeValidation = (f: string, min: number, max: number, errorMsg: string) => {
          if (colKeys.includes(f)) {
            row.getCell(f).dataValidation = { 
              type: 'whole', 
              operator: 'between', 
              allowBlank: true,
              formulae: [min, max],
              showErrorMessage: true,
              errorStyle: 'stop',
              errorTitle: '입력 범위 초과',
              error: errorMsg
            };
          }
        };

        applyWholeValidation('spicy_level', 0, 5, '매운맛 강도는 0(안 매움)에서 5(매우 매움) 사이의 정수여야 합니다.');
        applyWholeValidation('total_time', 1, 600, '조리 시간은 1에서 600 사이의 정수(분)여야 합니다.');
        applyWholeValidation('storage_days', 1, 365, '보관 기간은 1에서 365 사이의 정수(일)여야 합니다.');
        applyWholeValidation('rank', 1, 999, '순위는 1에서 999 사이의 정수여야 합니다.');
        // 영양 정보는 문자열 범위(예: "140~160") 허용이므로 정수 유효성 검사 제거
      });
    }
  }

  const wbOld = xlsx.readFile(EXCEL_PATH);
  const oldMeta = xlsx.utils.sheet_to_json(wbOld.Sheets['_meta'] || [], { defval: '' });
  const oldKo = xlsx.utils.sheet_to_json(wbOld.Sheets['ko'] || [], { defval: '' });
  
  const newMeta = sheetData['_meta'] || [];
  const newKo = sheetData['ko'] || [];

  backupExcel();
  compareAndValidate(oldMeta, newMeta, oldKo, newKo);

  await wb.xlsx.writeFile(EXCEL_PATH);
  console.log('Excel file has been beautifully formatted and written!');
}

formatExcel().catch(console.error);
