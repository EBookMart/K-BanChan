const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const mammoth = require('mammoth');
const sharp = require('sharp');

const CONTENT_PATH = path.join(process.cwd(), 'data/source/content.xlsx');
const SOURCE_DIR = path.join(process.cwd(), 'data/source');
const OUTPUT_DIR = path.join(process.cwd(), 'data/content'); // Where markdown goes
const IMAGE_DIR = path.join(process.cwd(), 'public/images/content');
const RAW_IMAGE_DIR = path.join(process.cwd(), 'public/images/content/_images');

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
if (!fs.existsSync(IMAGE_DIR)) fs.mkdirSync(IMAGE_DIR, { recursive: true });
if (!fs.existsSync(RAW_IMAGE_DIR)) fs.mkdirSync(RAW_IMAGE_DIR, { recursive: true });

function htmlToMarkdown(html: string): string {
  let md = html;
  
  // Clean up mammoth's anchor tags if any
  md = md.replace(/<a id="[^"]+"><\/a>/g, '');
  
  // Headers
  md = md.replace(/<h1>(.*?)<\/h1>/gi, '# $1\n\n');
  md = md.replace(/<h2>(.*?)<\/h2>/gi, '## $1\n\n');
  md = md.replace(/<h3>(.*?)<\/h3>/gi, '### $1\n\n');
  md = md.replace(/<h4>(.*?)<\/h4>/gi, '#### $1\n\n');
  
  // Formatting
  md = md.replace(/<strong>(.*?)<\/strong>/gi, '**$1**');
  md = md.replace(/<em>(.*?)<\/em>/gi, '_$1_');
  
  // Images (mammoth outputs <img src="..." alt="..." />)
  // We'll leave them as markdown images, but handle HTML img tags
  md = md.replace(/<img src="([^"]+)"(?: alt="([^"]*)")?[^>]*>/gi, '![$2]($1)\n\n');
  
  // Paragraphs
  md = md.replace(/<p>(.*?)<\/p>/gi, '$1\n\n');
  
  // Line breaks
  md = md.replace(/<br\s*\/?>/gi, '\n');
  
  // Tables: leave as HTML, just ensure they have spacing
  md = md.replace(/(<table[^>]*>.*?<\/table>)/gi, '\n$1\n\n');
  
  // Multiple newlines to double newlines
  md = md.replace(/\n{3,}/g, '\n\n');
  
  return md.trim();
}

async function buildContent() {
  if (!fs.existsSync(CONTENT_PATH)) {
    console.error(`[오류] 엑셀 파일을 찾을 수 없습니다: ${CONTENT_PATH}`);
    process.exit(1);
  }

  const wb = xlsx.readFile(CONTENT_PATH);
  const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' }) as any[];

  console.log('Word 문서 파싱 및 마크다운 변환 시작...');

  for (const row of metaSheet) {
    const id = row.id;
    const slug = row.slug || id;
    const sourceFile = row.source_file;

    if (!id || !sourceFile) continue;

    const docxPath = path.join(SOURCE_DIR, sourceFile);
    if (!fs.existsSync(docxPath)) {
      console.warn(`[경고] 문서 파일을 찾을 수 없습니다: ${docxPath}`);
      continue;
    }

    let imageCounter = 1;

    const options = {
      styleMap: [
        "p[style-name='Heading 1'] => h1:fresh",
        "p[style-name='Heading 2'] => h2:fresh",
        "p[style-name='Heading 3'] => h3:fresh",
        "p[style-name='Heading 4'] => h4:fresh",
        "p[style-name='First Paragraph'] => p:fresh",
        "p[style-name='Body Text'] => p:fresh",
        "table => table"
      ],
      convertImage: mammoth.images.inline(function(element: any) {
        return element.read().then(async function(imageBuffer: Buffer) {
          const rawExt = element.contentType.split('/')[1] || 'png';
          const rawFilename = `${slug}-${imageCounter}-raw.${rawExt}`;
          const rawFilepath = path.join(RAW_IMAGE_DIR, rawFilename);
          fs.writeFileSync(rawFilepath, imageBuffer);
          
          const filename = `${slug}-${imageCounter}.webp`;
          const filepath = path.join(IMAGE_DIR, filename);
          
          await sharp(imageBuffer)
            .resize({ width: 1200, withoutEnlargement: true })
            .webp({ quality: 85 })
            .toFile(filepath);

          imageCounter++;
          
          return {
            src: `/images/content/${filename}`,
            alt: element.altText || ""
          };
        });
      })
    };

    try {
      const result = await mammoth.convertToHtml({path: docxPath}, options);
      
      const messages = result.messages;
      if (messages.length > 0) {
        console.warn(`\n[경고] ${sourceFile} 변환 중 메시지:`);
        messages.forEach((msg: any) => console.warn(msg));
      }

      const html = result.value;
      const markdown = htmlToMarkdown(html);

      // Save Korean markdown
      const mdFilename = `${slug}.ko.md`;
      const mdPath = path.join(OUTPUT_DIR, mdFilename);
      fs.writeFileSync(mdPath, markdown, 'utf-8');
      
      console.log(`성공: ${sourceFile} -> ${mdFilename} (이미지 ${imageCounter - 1}개 추출됨)`);

    } catch (err: any) {
      console.error(`[오류] ${sourceFile} 변환 실패:`, err.message);
    }
  }
}

buildContent().catch(console.error);
