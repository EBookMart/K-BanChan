const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const EXCEL_PATH = path.join(process.cwd(), 'data/source/content.xlsx');

async function setupContentExcel() {
  console.log('Building content.xlsx with ExcelJS...');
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
    { title: '시트 역할: _meta', content: '콘텐츠의 공통 메타데이터를 관리합니다. (id, slug 등)' },
    { title: '시트 역할: _links', content: '자동 링크 생성을 위한 다국어 사전입니다.' },
    { title: '시트 역할: 언어(ko, en 등)', content: '언어별 짧은 텍스트(제목, 요약) 및 번역 상태를 관리합니다.' },
    { title: '필수/선택 컬럼 색상', content: '진한 남색 배경은 필수, 연한 회색은 선택.' },
    { title: '배열 입력: 파이프(|)', content: '여러 개를 적을 때는 쉼표가 아닌 파이프(|)를 씁니다.' }
  ]);
  
  readme.eachRow((row: any) => {
    row.eachCell((cell: any) => {
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
  });

  // Helper for styles
  const applyStyles = (sheet: any, sheetType: string) => {
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    const headerRow = sheet.getRow(1);
    
    sheet.columns.forEach((col: any, index: number) => {
      const field = col.key;
      const cell = headerRow.getCell(index + 1);
      cell.font = { bold: true };

      let isRequired = false;
      
      if (sheetType === 'meta') {
        if (['id', 'content_type', 'slug', 'is_published'].includes(field)) isRequired = true;
      } else if (sheetType === 'lang') {
        if (['id', 'title', 'translation_source', 'reviewed', 'body_status'].includes(field)) isRequired = true;
      } else if (sheetType === 'links') {
        if (['term', 'locale', 'target_type', 'target_slug', 'is_active'].includes(field)) isRequired = true;
      }

      if (isRequired) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2937' } }; // Dark slate
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } }; // Light gray
        cell.font = { bold: true, color: { argb: 'FF1F2937' } };
      }

      if (['published_date', 'modified_date', 'reviewed_date'].includes(field)) {
        col.numFmt = '@'; 
        cell.note = '반드시 YYYY-MM-DD 형식의 텍스트로 입력하세요.';
      }

      // Column widths
      if (['description', 'summary', 'keywords', 'source_file', 'cover_image', 'term', 'target_slug', 'tags', 'related_banchan', 'related_philosophy'].includes(field)) {
        col.width = 40;
        col.alignment = { wrapText: true, vertical: 'top' };
      } else {
        col.width = 18;
      }
    });

    sheet.columns.forEach((col: any) => {
      col.eachCell((cell: any) => {
        if (cell._row.number !== 1 && cell.alignment?.wrapText !== true) {
          cell.alignment = { vertical: 'middle' };
        }
      });
    });
  };

  const applyValidations = (sheet: any, sheetType: string) => {
    // We add validations to rows 2 to 1000
    for(let r = 2; r <= 1000; r++) {
      const row = sheet.getRow(r);
      const colKeys = sheet.columns.map((c: any) => c.key);
      
      if (sheetType === 'meta') {
        if (colKeys.includes('content_type')) row.getCell('content_type').dataValidation = { type: 'list', allowBlank: true, formulae: ['"story,article,experience,ingredients,hot"'] };
        if (colKeys.includes('is_published')) row.getCell('is_published').dataValidation = { type: 'list', allowBlank: true, formulae: ['"TRUE,FALSE"'] };
        if (colKeys.includes('auto_link')) row.getCell('auto_link').dataValidation = { type: 'list', allowBlank: true, formulae: ['"TRUE,FALSE"'] };
        if (colKeys.includes('image_source')) row.getCell('image_source').dataValidation = { type: 'list', allowBlank: true, formulae: ['"stock,own,ai"'] };
      }
      else if (sheetType === 'lang') {
        if (colKeys.includes('translation_source')) row.getCell('translation_source').dataValidation = { type: 'list', allowBlank: true, formulae: ['"original,machine,human"'] };
        if (colKeys.includes('reviewed')) row.getCell('reviewed').dataValidation = { type: 'list', allowBlank: true, formulae: ['"TRUE,FALSE"'] };
        if (colKeys.includes('body_status')) row.getCell('body_status').dataValidation = { type: 'list', allowBlank: true, formulae: ['"none,machine,human"'] };
      }
      else if (sheetType === 'links') {
        if (colKeys.includes('target_type')) row.getCell('target_type').dataValidation = { type: 'list', allowBlank: true, formulae: ['"banchan,philosophy,cooking,ingredient"'] };
        if (colKeys.includes('is_active')) row.getCell('is_active').dataValidation = { type: 'list', allowBlank: true, formulae: ['"TRUE,FALSE"'] };
        if (colKeys.includes('locale')) row.getCell('locale').dataValidation = { type: 'list', allowBlank: true, formulae: ['"ko,en,ja,zh,es,ar,ru,fr"'] };
        if (colKeys.includes('priority')) {
          row.getCell('priority').dataValidation = { 
            type: 'whole', 
            operator: 'between', 
            allowBlank: true,
            formulae: [1, 99],
            showErrorMessage: true,
            errorStyle: 'stop',
            errorTitle: '입력 범위 초과',
            error: '우선순위는 1에서 99 사이의 정수여야 합니다.'
          };
        }
      }
    }
  };

  // 2. _meta
  const metaSheet = wb.addWorksheet('_meta');
  metaSheet.columns = [
    { header: 'id', key: 'id' },
    { header: 'content_type', key: 'content_type' },
    { header: 'slug', key: 'slug' },
    { header: 'source_file', key: 'source_file' },
    { header: 'is_published', key: 'is_published' },
    { header: 'published_date', key: 'published_date' },
    { header: 'modified_date', key: 'modified_date' },
    { header: 'cover_image', key: 'cover_image' },
    { header: 'image_source', key: 'image_source' },
    { header: 'image_credit', key: 'image_credit' },
    { header: 'image_license', key: 'image_license' },
    { header: 'related_banchan', key: 'related_banchan' },
    { header: 'related_philosophy', key: 'related_philosophy' },
    { header: 'tags', key: 'tags' },
    { header: 'sort_order', key: 'sort_order' },
    { header: 'auto_link', key: 'auto_link' }
  ];
  applyStyles(metaSheet, 'meta');
  applyValidations(metaSheet, 'meta');

  // Insert test data
  metaSheet.addRow({
    id: 'story-01', content_type: 'story', slug: 'naengmyeon', source_file: '5_냉면.docx', is_published: 'FALSE', auto_link: 'TRUE'
  });

  // 3. Languages
  const langs = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];
  langs.forEach(lang => {
    const sheet = wb.addWorksheet(lang);
    sheet.columns = [
      { header: 'id', key: 'id' },
      { header: 'title', key: 'title' },
      { header: 'description', key: 'description' },
      { header: 'summary', key: 'summary' },
      { header: 'keywords', key: 'keywords' },
      { header: 'translation_source', key: 'translation_source' },
      { header: 'reviewed', key: 'reviewed' },
      { header: 'reviewed_date', key: 'reviewed_date' },
      { header: 'reviewer', key: 'reviewer' },
      { header: 'body_status', key: 'body_status' }
    ];
    applyStyles(sheet, 'lang');
    applyValidations(sheet, 'lang');
    
    // Add dummy row for ko
    if (lang === 'ko') {
      sheet.addRow({ id: 'story-01', title: '냉면', translation_source: 'original', reviewed: 'TRUE', body_status: 'human' });
    }
  });

  // 4. _links
  const linksSheet = wb.addWorksheet('_links');
  linksSheet.columns = [
    { header: 'term', key: 'term' },
    { header: 'locale', key: 'locale' },
    { header: 'target_type', key: 'target_type' },
    { header: 'target_slug', key: 'target_slug' },
    { header: 'priority', key: 'priority' },
    { header: 'is_active', key: 'is_active' }
  ];
  applyStyles(linksSheet, 'links');
  applyValidations(linksSheet, 'links');
  
  linksSheet.addRow({ term: '장아찌', locale: 'ko', target_type: 'cooking', target_slug: 'jangajji', priority: 1, is_active: 'TRUE' });
  linksSheet.addRow({ term: '평양냉면', locale: 'ko', target_type: 'banchan', target_slug: 'pyeongyang-naengmyeon', priority: 2, is_active: 'TRUE' });

  await wb.xlsx.writeFile(EXCEL_PATH);
  console.log('content.xlsx created successfully!');
}

setupContentExcel().catch(console.error);
