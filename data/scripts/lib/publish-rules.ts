import fs from 'fs';
import path from 'path';

export interface PublishStatus {
  canPublish: boolean;
  missingRequired: string[];
  missingRecommended: string[];
  qualityWarnings: string[];
  formatErrors: string[]; // Format errors for required fields that break the build if is_published=TRUE
}

function splitLines(val: any): string[] {
  if (!val) return [];
  return String(val).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
}

// 개조체 판정 (~임, ~함, ~됨, ~음 으로 끝나는 문장)
function hasGaejoche(text: string): boolean {
  if (!text) return false;
  // 문장의 끝을 식별 (마침표 앞이나 전체 문자열 끝)
  const sentences = text.split(/[.?!]+/).map(s => s.trim()).filter(Boolean);
  for (const s of sentences) {
    if (s.endsWith('임') || s.endsWith('함') || s.endsWith('됨') || s.endsWith('음')) {
      return true;
    }
  }
  return false;
}

export function getPublishStatus(
  metaRow: any,
  langRow: any,
  foodTypes: Set<string>,
  cookingMethods: Set<string>,
  slugs: Set<string>,
  ukscCodes: Set<string>,
  checkDuplicates: boolean = true
): PublishStatus {
  const missingRequired: string[] = [];
  const missingRecommended: string[] = [];
  const qualityWarnings: string[] = [];
  const formatErrors: string[] = [];

  const addError = (field: string, msg: string) => {
    formatErrors.push(`[${field}] ${msg}`);
  };

  const addMissingReq = (field: string) => { missingRequired.push(field); };

  const id = metaRow.id;

  // -- 필수 (_meta) --
  if (!id) addMissingReq('id');
  
  const slug = metaRow.slug ? String(metaRow.slug).trim() : '';
  if (!slug) addMissingReq('slug');
  else {
    const reservedSlugs = ['group', 'type'];
    if (reservedSlugs.includes(slug.toLowerCase())) {
      addError('slug', `예약어 사용 금지 ('${slug}')`);
    } else if (/[ \u3131-\u314e\u314f-\u3163\uac00-\ud7a3A-Z_]/.test(slug) || !/^[a-z0-9\-]+$/.test(slug)) {
      addError('slug', '형식 위반 (소문자 영문, 숫자, 하이픈만 허용)');
    }
    if (checkDuplicates && slugs.has(slug)) {
      addError('slug', '중복되었습니다.');
    }
  }

  const courseRaw = metaRow.course ? String(metaRow.course).trim() : 'banchan';
  if (!['banchan', 'staple', 'dessert'].includes(courseRaw)) {
    addError('course', `허용되지 않는 대분류입니다 ('${courseRaw}', banchan|staple|dessert만 허용)`);
  }

  const uksc = metaRow.uksc_code ? String(metaRow.uksc_code).trim() : '';
  if (!uksc) addMissingReq('uksc_code');
  else {
    // A~H: 반찬, R|J|M: 주식, T|K|W: 후식류
    if (!/^UKSC-([A-H]|[RJM]|[TKW])[1-9]-[0-9]{3}$/.test(uksc)) {
      addError('uksc_code', '형식 위반 (UKSC-{A~H|R|J|M|T|K|W}1~9-NNN)');
    } else {
      const prefix = uksc.substring(0, 7); // UKSC-XX
      if (`UKSC-${metaRow.food_type}` !== prefix) {
        addError('uksc_code', `food_type(${metaRow.food_type})과 uksc_code 접두어(${prefix})가 불일치합니다.`);
      }
      const groupChar = uksc.charAt(5);
      if (courseRaw === 'staple' && !/[RJM]/.test(groupChar)) {
        addError('course', `course=staple 항목의 uksc_code(${uksc})는 R/J/M 분류여야 합니다.`);
      } else if (courseRaw === 'dessert' && !/[TKW]/.test(groupChar)) {
        addError('course', `course=dessert 항목의 uksc_code(${uksc})는 T/K/W 분류여야 합니다.`);
      } else if (courseRaw === 'banchan' && !/[A-H]/.test(groupChar)) {
        addError('course', `course=banchan 항목의 uksc_code(${uksc})는 A~H 분류여야 합니다.`);
      }
    }
    if (checkDuplicates && ukscCodes.has(uksc)) {
      addError('uksc_code', '중복되었습니다.');
    }
  }

  const foodType = metaRow.food_type;
  if (!foodType) addMissingReq('food_type');
  else {
    if (!foodTypes.has(foodType)) {
      addError('food_type', '_food_types 시트에 존재하지 않는 코드입니다.');
    }
  }

  const mainM = metaRow.main_cooking_method;
  if (!mainM) addMissingReq('main_cooking_method');
  else if (!cookingMethods.has(mainM)) {
    addError('main_cooking_method', '_cooking_methods 시트에 존재하지 않는 코드입니다.');
  }

  const preM = metaRow.pre_cooking_method;
  if (preM) {
    const pres = String(preM).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    for (const p of pres) {
      if (!cookingMethods.has(p)) {
        addError('pre_cooking_method', `_cooking_methods 시트에 존재하지 않는 코드입니다: ${p}`);
      }
    }
  }

  if (metaRow.total_time === '') addMissingReq('total_time');
  if (!metaRow.published_date) addMissingReq('published_date');

  const imageFile = String(metaRow.image_file || '').trim();
  if (!imageFile) addMissingReq('image_file');
  else {
    const imgPath = path.join(process.cwd(), 'public/images/banchan', imageFile);
    if (!fs.existsSync(imgPath)) {
      addError('image_file', '실제 파일이 존재하지 않습니다.');
    } else {
      const stats = fs.statSync(imgPath);
      if (stats.size === 0) {
        addError('image_file', '파일 크기가 0바이트입니다.');
      }
    }
  }

  const imageSource = String(metaRow.image_source || '').trim();
  if (!imageSource) addMissingReq('image_source');
  else if (imageSource === 'placeholder') {
    qualityWarnings.push('임시 이미지 사용 중');
  }

  // -- 필수 (lang) --
  if (!langRow || !langRow.name) addMissingReq('name');
  
  const desc = langRow ? String(langRow.description || '').trim() : '';
  if (!desc) addMissingReq('description');
  else {
    if (desc.length > 155) qualityWarnings.push('설명이 155자를 초과하여 일부 환경에서 잘릴 수 있습니다');
    if (hasGaejoche(desc)) qualityWarnings.push('설명 문체 정비 필요 (개조체 의심)');
  }

  const ingredients = langRow ? splitLines(langRow.ingredients) : [];
  if (ingredients.length === 0) addMissingReq('ingredients');

  const instructions = langRow ? splitLines(langRow.instructions) : [];
  if (instructions.length === 0) addMissingReq('instructions');
  else {
    if (instructions.length === 1) qualityWarnings.push('조리법이 1단계뿐입니다 (추가 분할 권장)');
    const missingColons = instructions.filter(s => !s.includes('::'));
    if (missingColons.length > 0) qualityWarnings.push('조리법 단계 분할(::) 필요');
    
    // 추가 형식 검사
    instructions.forEach((step, idx) => {
      const parts = step.split('::');
      if (parts.length > 3) addError('instructions', `${idx + 1}단계에서 :: 구분자가 너무 많습니다 (최대 2개).`);
    });
  }

  // -- 권장 (_meta) --
  ['difficulty', 'season', 'storage_days', 'spicy_level', 'is_vegetarian', 'is_vegan', 'is_halal_possible', 'is_gluten_free'].forEach(f => {
    if (metaRow[f] === '') missingRecommended.push(f);
  });

  // -- 권장 (lang) --
  const tips = langRow ? splitLines(langRow.tips) : [];
  if (tips.length === 0) {
    missingRecommended.push('tips');
    qualityWarnings.push('조리 꿀팁(tips) 입력 권장');
  }

  const alt_names = langRow ? splitLines(langRow.alt_names) : [];
  if (alt_names.length === 0) {
    missingRecommended.push('alt_names');
    qualityWarnings.push('이명(alt_names) 입력 권장 (검색 유입 증가)');
  }

  const keywords = langRow ? splitLines(langRow.keywords) : [];
  if (keywords.length === 0) {
    missingRecommended.push('keywords');
    qualityWarnings.push('키워드(keywords) 입력 권장');
  }

  ['yield_description', 'modified_recipe', 'summary'].forEach(f => {
    if (!langRow || !langRow[f]) missingRecommended.push(f);
  });

  const canPublish = missingRequired.length === 0 && formatErrors.length === 0;

  return {
    canPublish,
    missingRequired,
    missingRecommended,
    qualityWarnings,
    formatErrors
  };
}