const mammoth = require('mammoth');
const fs = require('fs');

const docPath = 'data/source/5_냉면.docx';

async function run() {
  const options = {
    styleMap: [
      "p[style-name='Heading 1'] => h1:fresh",
      "p[style-name='Heading 2'] => h2:fresh",
      "p[style-name='Heading 3'] => h3:fresh",
      "p[style-name='Heading 4'] => h4:fresh",
      "table => table", // Tables
    ],
    // Image handling
    convertImage: mammoth.images.inline(function(element) {
        return element.read("base64").then(function(imageBuffer) {
            return {
                src: "data:" + element.contentType + ";base64," + imageBuffer,
                alt: element.altText || "" // Capture alt text
            };
        });
    })
  };

  try {
    const result = await mammoth.convertToHtml({path: docPath}, options);
    
    console.log("=== HTML 결과 ===");
    console.log(result.value.substring(0, 500) + '... (truncated)');
    
    console.log("\n=== 메시지 (경고/에러) ===");
    result.messages.forEach(msg => console.log(msg));

    // 분석: 이미지 개수와 Alt 텍스트 유무
    const html = result.value;
    const imgMatches = [...html.matchAll(/<img[^>]+>/g)];
    console.log(`\n추출된 이미지 수: ${imgMatches.length}`);
    imgMatches.forEach((match, idx) => {
      const altMatch = match[0].match(/alt="([^"]*)"/);
      console.log(`이미지 ${idx + 1}: alt="${altMatch ? altMatch[1] : ''}"`);
    });

    // 분석: 표 개수
    const tableMatches = [...html.matchAll(/<table/g)];
    console.log(`추출된 표 수: ${tableMatches.length}`);

    // 원시 텍스트도 추출 (링크 용어 추출용)
    const textResult = await mammoth.extractRawText({path: docPath});
    const words = textResult.value.split(/\s+/).filter(w => w.length > 1);
    const uniqueWords = [...new Set(words)].slice(0, 50);
    console.log("\n=== 본문 샘플 (용어 매칭 분석용) ===");
    console.log(uniqueWords.join(", "));

  } catch (err) {
    console.error(err);
  }
}

run();
