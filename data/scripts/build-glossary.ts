const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

const GLOSSARY_PATH = path.join(process.cwd(), 'data/source/glossary.xlsx');
const OUTPUT_DIR = path.join(process.cwd(), 'data/source/glossaries');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function buildGlossary() {
  if (!fs.existsSync(GLOSSARY_PATH)) {
    console.error(`[오류] 용어집 파일을 찾을 수 없습니다: ${GLOSSARY_PATH}`);
    process.exit(1);
  }

  const wb = xlsx.readFile(GLOSSARY_PATH);
  const sheet = xlsx.utils.sheet_to_json(wb.Sheets['glossary'] || [], { defval: '' }) as any[];

  if (sheet.length === 0) {
    console.log('용어집이 비어있습니다.');
    return;
  }

  const langs = ['en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];
  
  langs.forEach(lang => {
    let tsvContent = '';
    let count = 0;
    
    sheet.forEach(row => {
      const sourceTerm = row.term_ko?.trim();
      const targetTermKey = `term_${lang}`;
      let targetTerm = row[targetTermKey]?.trim();
      
      // 기계번역기(API)용이므로, 부연설명 괄호는 제거하는 것이 좋다.
      // 예: Jangajji (Pickled vegetables) -> Jangajji
      if (targetTerm && targetTerm.includes('(')) {
        targetTerm = targetTerm.split('(')[0].trim();
      }

      if (sourceTerm && targetTerm) {
        // TSV format for DeepL: source_term \t target_term
        tsvContent += `${sourceTerm}\t${targetTerm}\n`;
        count++;
      }
    });

    if (count > 0) {
      const outputPath = path.join(OUTPUT_DIR, `ko_${lang}.tsv`);
      fs.writeFileSync(outputPath, tsvContent, 'utf-8');
      console.log(`Generated ko -> ${lang} glossary: ${count} terms (${outputPath})`);
    }
  });
  
  console.log('Glossary TSV files built successfully for DeepL API!');
}

buildGlossary();
