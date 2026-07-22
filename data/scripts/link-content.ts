const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

const CONTENT_PATH = path.join(process.cwd(), 'data/source/content.xlsx');
const CONTENT_DIR = path.join(process.cwd(), 'data/content');

if (!fs.existsSync(CONTENT_DIR)) {
  console.log('콘텐츠 디렉토리가 없습니다.');
  process.exit(0);
}

function linkContent() {
  if (!fs.existsSync(CONTENT_PATH)) {
    console.error(`[오류] 엑셀 파일을 찾을 수 없습니다: ${CONTENT_PATH}`);
    process.exit(1);
  }

  const wb = xlsx.readFile(CONTENT_PATH);
  const linksSheet = xlsx.utils.sheet_to_json(wb.Sheets['_links'] || [], { defval: '' }) as any[];

  // Filter active links and sort by length descending (longest match first)
  const activeLinks = linksSheet
    .filter(row => String(row.is_active).toUpperCase() === 'TRUE' && row.term && row.target_slug)
    .sort((a, b) => b.term.length - a.term.length);

  if (activeLinks.length === 0) {
    console.log('활성화된 링크 사전이 없습니다.');
    return;
  }

  // Group by locale
  const linksByLocale: Record<string, any[]> = {};
  activeLinks.forEach(row => {
    const loc = row.locale || 'ko';
    if (!linksByLocale[loc]) linksByLocale[loc] = [];
    linksByLocale[loc].push(row);
  });

  const files = fs.readdirSync(CONTENT_DIR).filter((f: string) => f.endsWith('.md'));

  let linkedCount = 0;

  files.forEach((file: string) => {
    // filename format: slug.ko.md
    const parts = file.split('.');
    if (parts.length < 3) return;
    const locale = parts[parts.length - 2];

    const dict = linksByLocale[locale];
    if (!dict || dict.length === 0) return;

    const filepath = path.join(CONTENT_DIR, file);
    let md = fs.readFileSync(filepath, 'utf-8');

    let modified = false;

    dict.forEach(linkObj => {
      const { term, target_type, target_slug } = linkObj;
      // We want to avoid replacing terms that are already inside links e.g. [장아찌](/some/link)
      // or image tags ![]()
      // A safe way is to split by markdown links/images, replace in text nodes, and rejoin
      
      const mdRegex = /(!?\[.*?\]\(.*?\))/g;
      const chunks = md.split(mdRegex);
      
      for (let i = 0; i < chunks.length; i++) {
        // Even indices are plain text, odd indices are links/images
        if (i % 2 === 0) {
          // Replace all occurrences of the term in plain text
          // Using global replace. Since it's Korean, simple string replacement works well.
          // For English we might want word boundaries \b, but let's keep it simple first.
          
          const regex = new RegExp(escapeRegExp(term), 'g');
          const originalChunk = chunks[i];
          chunks[i] = chunks[i].replace(regex, `[${term}](/${target_type}/${target_slug})`);
          
          if (originalChunk !== chunks[i]) modified = true;
        }
      }
      md = chunks.join('');
    });

    if (modified) {
      fs.writeFileSync(filepath, md, 'utf-8');
      console.log(`[링크 추가] ${file}`);
      linkedCount++;
    }
  });

  console.log(`\n자동 링크 시스템 완료: ${linkedCount}개 파일 처리됨`);
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
}

linkContent();
