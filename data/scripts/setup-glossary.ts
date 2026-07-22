const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const EXCEL_PATH = path.join(process.cwd(), 'data/source/glossary.xlsx');

async function setupGlossaryExcel() {
  console.log('Building glossary.xlsx with ExcelJS...');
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
  readme.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };

  readme.addRows([
    { title: '용어집', content: 'DeepL 번역 시 강제 적용할 고유명사 및 용어 사전입니다.' },
    { title: '형식', content: '한국어(ko) 단어를 기준으로 각 언어별 치환될 단어를 적습니다.' },
    { title: '주의사항', content: 'DeepL API는 일부 언어에 한해 Glossary 기능을 제공합니다. 현재 한국어(ko)는 지원됩니다.' }
  ]);
  
  readme.eachRow((row: any) => {
    row.eachCell((cell: any) => {
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
  });

  // 2. Glossary Sheet
  const sheet = wb.addWorksheet('glossary');
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.columns = [
    { header: 'term_ko', key: 'term_ko', width: 20 },
    { header: 'type', key: 'type', width: 15 },
    { header: 'term_en', key: 'term_en', width: 30 },
    { header: 'term_ja', key: 'term_ja', width: 20 },
    { header: 'term_zh', key: 'term_zh', width: 20 },
    { header: 'term_es', key: 'term_es', width: 20 },
    { header: 'term_ar', key: 'term_ar', width: 20 },
    { header: 'term_ru', key: 'term_ru', width: 20 },
    { header: 'term_fr', key: 'term_fr', width: 20 },
    { header: 'note', key: 'note', width: 40 }
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } };

  const initialData = [
    { term_ko: '무침', type: 'cooking', term_en: 'Muchim (Seasoned dish)', note: 'U-KSC 조리법' },
    { term_ko: '나물', type: 'cooking', term_en: 'Namul (Vegetable side dish)' },
    { term_ko: '볶음', type: 'cooking', term_en: 'Bokkeum (Stir-fried dish)' },
    { term_ko: '조림', type: 'cooking', term_en: 'Jorim (Braised dish)' },
    { term_ko: '찜', type: 'cooking', term_en: 'Jjim (Steamed dish)' },
    { term_ko: '전', type: 'cooking', term_en: 'Jeon (Pan-fried battered food)' },
    { term_ko: '장아찌', type: 'cooking', term_en: 'Jangajji (Pickled vegetables)' },
    { term_ko: '김치', type: 'cooking', term_en: 'Kimchi' },
    { term_ko: '구이', type: 'cooking', term_en: 'Gui (Grilled dish)' },
    { term_ko: '약식동원', type: 'philosophy', term_en: 'Yaksikdongwon (Medicine and food share the same origin)' },
    { term_ko: '육미', type: 'philosophy', term_en: 'Yungmi (Six tastes)' },
    { term_ko: '오방색', type: 'philosophy', term_en: 'Obangsaek (Five cardinal colors)' },
    { term_ko: '나눔', type: 'philosophy', term_en: 'Nanum (Sharing)' },
    { term_ko: '이냉치냉', type: 'philosophy', term_en: 'Inaengchinaeng (Fighting cold with cold)' },
    { term_ko: '편육', type: 'ingredient', term_en: 'Pyeonyuk (Pressed boiled meat)', note: '기계번역 시 Sliced boiled meat 등으로 훼손됨' },
    { term_ko: '비빔냉면', type: 'banchan', term_en: 'Bibim-naengmyeon' },
    { term_ko: '물냉면', type: 'banchan', term_en: 'Mul-naengmyeon' },
    { term_ko: '평양냉면', type: 'banchan', term_en: 'Pyeongyang-naengmyeon' },
    { term_ko: '함흥냉면', type: 'banchan', term_en: 'Hamheung-naengmyeon' },
    { term_ko: '진주냉면', type: 'banchan', term_en: 'Jinju-naengmyeon' },
    { term_ko: '밀면', type: 'banchan', term_en: 'Milmyeon' },
    { term_ko: '농마국수', type: 'banchan', term_en: 'Nongma-guksu' }
  ];

  sheet.addRows(initialData);

  for(let r = 2; r <= 1000; r++) {
    const row = sheet.getRow(r);
    row.getCell('type').dataValidation = { 
      type: 'list', 
      allowBlank: true, 
      formulae: ['"banchan,cooking,ingredient,philosophy"'] 
    };
  }

  await wb.xlsx.writeFile(EXCEL_PATH);
  console.log('glossary.xlsx created successfully!');
}

setupGlossaryExcel().catch(console.error);
