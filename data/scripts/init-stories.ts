const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const { stories } = require('../../src/data/story');

const OUT_XLSX = path.join(process.cwd(), 'data/source/stories.xlsx');
const MESSAGES_DIR = path.join(process.cwd(), 'src/messages');
const ALL_LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];

async function main() {
  const messages: Record<string, any> = {};
  for (const lang of ALL_LANGS) {
    const file = path.join(MESSAGES_DIR, `${lang}.json`);
    messages[lang] = JSON.parse(fs.readFileSync(file, 'utf8'));
  }

  const wb = new ExcelJS.Workbook();
  const metaWs = wb.addWorksheet('_meta');
  metaWs.addRow([
    'id',
    'slug',
    'status',
    'is_published',
    'published_date',
    'modified_date',
    'related_dishes',
    'refs',
    'author',
  ]);

  for (const s of stories) {
    metaWs.addRow([
      s.id,
      s.slug,
      'planned',
      'FALSE',
      '',
      '',
      '',
      '',
      'K-BanChan 편집부',
    ]);
  }

  for (const lang of ALL_LANGS) {
    const ws = wb.addWorksheet(lang);
    ws.addRow(['id', 'title', 'description', 'body', 'keywords']);
    const essays = messages[lang]?.story?.essays || {};
    for (const s of stories) {
      const key = s.id.replace('-', '_'); // story-1 -> story_1
      const entry = essays[key] || {};
      ws.addRow([
        s.id,
        entry.title || '',
        entry.subtitle || '',
        '',
        '',
      ]);
    }
  }

  await wb.xlsx.writeFile(OUT_XLSX);
  console.log(`Created ${OUT_XLSX} with ${stories.length} planned stories across ${ALL_LANGS.length} languages.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
