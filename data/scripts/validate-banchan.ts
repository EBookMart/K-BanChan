const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');
const nodeCrypto = require('crypto');

const DEFAULT_EXCEL_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');
const EXCEL_PATH = process.argv[2] ? path.resolve(process.cwd(), process.argv[2]) : DEFAULT_EXCEL_PATH;

function validate() {
  if (!fs.existsSync(EXCEL_PATH)) {
    console.error(`[오류] 엑셀 파일을 찾을 수 없습니다: ${EXCEL_PATH}`);
    process.exit(1);
  }

  // Checksum Check
  const checksumPath = path.join(process.cwd(), 'data/generated/.checksum');
  if (fs.existsSync(checksumPath)) {
    const fileBuffer = fs.readFileSync(EXCEL_PATH);
    const hashSum = nodeCrypto.createHash('sha256');
    hashSum.update(fileBuffer);
    const currentHash = hashSum.digest('hex');
    const savedHash = fs.readFileSync(checksumPath, 'utf8').trim();
    if (currentHash !== savedHash) {
      console.error('[오류] 엑셀이 수정되었으나 data:build를 실행하지 않았습니다. 최신 변환을 위해 빌드를 먼저 실행해주세요.');
    }
  }

  const wb = xlsx.readFile(EXCEL_PATH);
  
  const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'], { defval: '' }) as any[];
  const categoriesSheet = xlsx.utils.sheet_to_json(wb.Sheets['_categories'], { defval: '' }) as any[];
  const koSheet = xlsx.utils.sheet_to_json(wb.Sheets['ko'], { defval: '' }) as any[];

  let errors = 0;
  let warnings: string[] = [];

  // 통계
  let stats = {
    draft: 0,
    ready: 0,
    publishedButInvalid: 0
  };

  const logError = (sheet: string, row: number, id: string, field: string, msg: string) => {
    console.error(`[오류] ${sheet} 시트 ${row}행, id=${id}, 필드=${field}: ${msg}`);
    errors++;
  };

  const logWarn = (msg: string) => {
    warnings.push(msg);
  };

  // Maps
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const ukscCodes = new Set<string>();
  const categorySet = new Set(categoriesSheet.map(c => c.code));

  // 각 항목별 상태 추적
  const itemStatus = new Map<string, { isPublished: boolean; hasStrictErrors: boolean; strictErrorMsgs: string[] }>();

  // 1. _meta 검증
  metaSheet.forEach((row, i) => {
    const r = i + 2; // header is 1
    const id = row.id;

    if (!id) {
      logError('_meta', r, 'unknown', 'id', 'id가 비어 있습니다.');
      return;
    }

    if (ids.has(id)) {
      logError('_meta', r, id, 'id', 'id가 중복되었습니다.');
    }
    ids.add(id);

    if (!/^[a-z0-9\-]+$/.test(id)) {
      logError('_meta', r, id, 'id', '형식 위반 (소문자, 숫자, 하이픈만 허용)');
    }

    const isPublished = String(row.is_published).toUpperCase() === 'TRUE';
    itemStatus.set(id, { isPublished, hasStrictErrors: false, strictErrorMsgs: [] });
    
    const recordStrictError = (field: string, msg: string) => {
      const status = itemStatus.get(id)!;
      status.hasStrictErrors = true;
      if (status.isPublished) {
        logError('_meta', r, id, field, msg);
      } else {
        status.strictErrorMsgs.push(msg);
      }
    };

    // slug validation
    const slug = row.slug ? String(row.slug).trim() : '';
    if (!slug) {
      recordStrictError('slug', '필수 값이 비어 있습니다.');
    } else {
      if (slug.length > 40) {
        logWarn(`[_meta] ${r}행 (${id}): [slug] 길이가 40자를 초과합니다.`);
      }
      if (/[ \u3131-\u314e\u314f-\u3163\uac00-\ud7a3A-Z_]/.test(slug) || !/^[a-z0-9\-]+$/.test(slug)) {
        logError('_meta', r, id, 'slug', '형식 위반 (소문자 영문, 숫자, 하이픈만 허용. 한글, 공백, 대문자, 밑줄 금지)');
      }
      if (slugs.has(slug)) {
        logError('_meta', r, id, 'slug', 'slug가 중복되었습니다.');
      }
      slugs.add(slug);
    }

    // uksc_code
    const uksc = row.uksc_code;
    if (!uksc) {
      recordStrictError('uksc_code', '필수 값이 비어 있습니다.');
    } else {
      if (!/^UKSC-[A-Z]{2}-[0-9]{3}$/.test(uksc)) {
        logError('_meta', r, id, 'uksc_code', '형식 위반 (UKSC-XX-NNN)');
      }
      if (ukscCodes.has(uksc)) {
        logError('_meta', r, id, 'uksc_code', '코드가 중복되었습니다.');
      }
      ukscCodes.add(uksc);

      const cat2 = uksc.split('-')[1];
      if (cat2 !== row.category) {
        logError('_meta', r, id, 'category', `uksc_code의 조리법(${cat2})과 일치하지 않습니다.`);
      }
    }

    if (!row.category || !categorySet.has(row.category)) {
      recordStrictError('category', '비어있거나 존재하지 않는 카테고리 코드입니다.');
    }

    // image_file validation
    const imageFile = String(row.image_file || '').trim();
    if (!imageFile) {
      recordStrictError('image_file', '필수 값이 비어 있습니다.');
    } else {
      if (/[/\\]/.test(imageFile)) {
        logError('_meta', r, id, 'image_file', '파일명에 경로 구분자(/, \\)가 포함될 수 없습니다.');
      }
      if (/[ \u3131-\u314e\u314f-\u3163\uac00-\ud7a3]/.test(imageFile)) {
        logError('_meta', r, id, 'image_file', '파일명에 공백이나 한글이 포함될 수 없습니다.');
      }
      if (!imageFile.startsWith(`${id}.`)) {
        logWarn(`[_meta] ${r}행 (${id}): [image_file] 파일명이 id와 불일치합니다.`);
      }
      const ext = path.extname(imageFile).toLowerCase();
      if (ext !== '.webp') {
        logWarn(`[_meta] ${r}행 (${id}): [image_file] 확장자가 webp가 아닙니다. 현재: ${ext}`);
      }
      
      const imgPath = path.join(process.cwd(), 'public/images/banchan', imageFile);
      if (!fs.existsSync(imgPath)) {
        recordStrictError('image_file', '실제 파일이 존재하지 않습니다.');
      } else {
        const fileStats = fs.statSync(imgPath);
        if (fileStats.size === 0) {
          recordStrictError('image_file', '파일 크기가 0바이트입니다. 실제 이미지가 누락되었습니다.');
        } else if (fileStats.size > 500 * 1024) {
          logWarn(`[_meta] ${r}행 (${id}): [image_file] 파일 크기가 500KB를 초과합니다.`);
        }
      }
    }

    // image_source validation
    const validSources = ['stock', 'own', 'ai'];
    const imageSource = String(row.image_source || '').trim();
    if (imageSource && !validSources.includes(imageSource)) {
      logError('_meta', r, id, 'image_source', `허용되지 않은 값: ${imageSource} (stock/own/ai 만 허용)`);
    }

    if (!row.published_date) {
      recordStrictError('published_date', '필수 값이 비어 있습니다.');
    }

    if (row.related_philosophy) {
      const allowed = ['yaksik-dongwon', 'yukmi', 'obangsaek', 'nanum', 'ingredients-terroir'];
      const parts = String(row.related_philosophy).split('|').map(x => x.trim());
      parts.forEach(p => {
        if (!allowed.includes(p)) {
          logError('_meta', r, id, 'related_philosophy', `허용되지 않은 값: ${p}`);
        }
      });
    }

    if (row.spicy_level !== '') {
      const sl = Number(row.spicy_level);
      if (isNaN(sl) || sl < 0 || sl > 5) {
        logError('_meta', r, id, 'spicy_level', '0~5 사이의 숫자여야 합니다.');
      }
    }

    if (row.difficulty && !['Easy', 'Medium', 'Hard'].includes(row.difficulty)) {
      logError('_meta', r, id, 'difficulty', 'Easy, Medium, Hard 중 하나여야 합니다.');
    }

    ['total_time', 'storage_days', 'calories', 'protein_g', 'carbohydrate_g', 'fat_g', 'sodium_mg'].forEach(numField => {
      if (row[numField] !== '') {
        if (isNaN(Number(row[numField]))) {
          logError('_meta', r, id, numField, '숫자가 아닌 값이 포함되어 있습니다.');
        }
      }
    });

    ['published_date', 'modified_date'].forEach(dateField => {
      if (row[dateField] && !/^\d{4}-\d{2}-\d{2}$/.test(String(row[dateField]).split('T')[0])) {
        logError('_meta', r, id, dateField, 'YYYY-MM-DD 형식이 아닙니다.');
      }
    });
  });

  // 2. ko 시트 검증
  const koIds = new Set<string>();
  koSheet.forEach((row, i) => {
    const r = i + 2;
    const id = row.id;
    koIds.add(id);

    if (!ids.has(id)) {
      logError('ko', r, id, 'id', '_meta 시트에 없는 id입니다.');
      return;
    }

    const status = itemStatus.get(id)!;
    const recordStrictError = (field: string, msg: string) => {
      status.hasStrictErrors = true;
      if (status.isPublished) {
        logError('ko', r, id, field, msg);
      } else {
        status.strictErrorMsgs.push(msg);
      }
    };

    ['name', 'description', 'ingredients', 'instructions'].forEach(f => {
      if (!row[f]) {
        recordStrictError(f, '필수 값이 비어 있습니다.');
      }
    });

    if (row.description && String(row.description).length > 155) {
      logWarn(`[ko] ${r}행 (${id}): description이 155자를 초과합니다.`);
    }

    if (row.ingredients) {
      const parts = String(row.ingredients).split('|').map(x => x.trim()).filter(Boolean);
      if (parts.length === 1) {
        logWarn(`[ko] ${r}행 (${id}): ingredients가 1개 항목입니다. 파이프 분해 확인 요망.`);
      }
    }

    if (row.instructions) {
      const steps = String(row.instructions).split('|').map(x => x.trim()).filter(Boolean);
      if (steps.length === 1) {
        if (!steps[0].includes('::')) {
          logWarn(`[ko] ${r}행 (${id}): instructions에 :: 가 없습니다 (분할 대상).`);
        } else {
          logWarn(`[ko] ${r}행 (${id}): instructions 단계가 1개뿐입니다.`);
        }
      }

      steps.forEach((step, idx) => {
        const parts = step.split('::');
        if (parts.length > 3) {
          logError('ko', r, id, 'instructions', `${idx + 1}단계에서 :: 구분자가 너무 많습니다.`);
        }
        if (parts.length === 2 || parts.length === 3) {
          if (!parts[0].trim() && !parts[1].trim()) {
            logError('ko', r, id, 'instructions', `${idx + 1}단계명 또는 내용이 비어 있습니다.`);
          }
        }
        if (parts.length === 3) {
          if (parts[2].trim() && isNaN(Number(parts[2]))) {
            logError('ko', r, id, 'instructions', `${idx + 1}단계 소요초 자리에 숫자가 아닌 값이 있습니다.`);
          }
        }
      });
    }
  });

  ids.forEach(id => {
    if (!koIds.has(id)) {
      logError('ko', 0, id, 'id', '언어(ko) 시트에 누락되었습니다.');
    }
  });

  // Calculate final stats
  const readyToPublish: string[] = [];

  itemStatus.forEach((status, id) => {
    if (!status.isPublished) {
      stats.draft++;
      if (!status.hasStrictErrors) {
        readyToPublish.push(id);
      }
    } else {
      if (status.hasStrictErrors) {
        stats.publishedButInvalid++;
      } else {
        stats.ready++;
      }
    }
  });

  console.log('\n==================================');
  console.log(`전체: ${ids.size}개`);
  console.log(`발행 대기(is_published=FALSE): ${stats.draft}개`);
  console.log(`발행 준비 완료: ${stats.ready}개`);
  console.log(`발행 중이나 필수 필드 누락: ${stats.publishedButInvalid}개`);
  
  if (readyToPublish.length > 0) {
    console.log('\n[발행 가능 상태]');
    readyToPublish.forEach(id => {
      const koRow = koSheet.find(k => k.id === id);
      const name = koRow ? koRow.name : '이름없음';
      console.log(`${id} ${name} — 모든 조건 충족. is_published를 TRUE로 변경하세요.`);
    });
  }

  console.log(`\n오류: ${errors}건 (위 "발행 중" 누락건만 포함)`);
  
  if (warnings.length > 0) {
    console.log(`경고: ${warnings.length}건`);
  }

  if (errors > 0) {
    process.exit(1);
  }
}

validate();
