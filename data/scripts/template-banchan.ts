import * as fs from 'fs';
import * as path from 'path';
import inquirer from 'inquirer';
import * as xlsxPkg from 'xlsx';
const xlsx = (xlsxPkg as any).default || xlsxPkg;
import { romanize } from 'koroman';
import { execSync } from 'child_process';

const EXCEL_PATH = path.join(process.cwd(), 'data/source/banchan.xlsx');
const OVERRIDES_PATH = path.join(process.cwd(), 'data/source/romanization-overrides.json');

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

import { backupExcel, compareAndValidate } from './excel-guard';

// backupExcel 함수는 excel-guard 모듈에서 가져오므로 여기 있는 건 삭제합니다.

const CATEGORIES = [
  { value: 'MU', name: '1) MU 무침' },
  { value: 'NA', name: '2) NA 나물' },
  { value: 'BO', name: '3) BO 볶음' },
  { value: 'JO', name: '4) JO 조림' },
  { value: 'JJ', name: '5) JJ 찜' },
  { value: 'JE', name: '6) JE 전' },
  { value: 'JA', name: '7) JA 장아찌' },
  { value: 'KI', name: '8) KI 김치' },
  { value: 'GU', name: '9) GU 구이' },
  { value: 'ET', name: '10) ET 기타' }
];

const SUFFIXES = ['무침', '나물', '볶음', '조림', '찜', '전', '장아찌', '김치', '구이', '겉절이', '생채', '자반', '말이', '채'];

function getRomanization(name: string, seq: number) {
  let overrides: Record<string, string> = {};
  if (fs.existsSync(OVERRIDES_PATH)) {
    overrides = JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf-8'));
  }

  const strictRoman = romanize(name).replace(/\s+/g, '');
  const strictSlug = `${strictRoman}-${seq}`;

  let smartRoman = '';
  if (overrides[name]) {
    smartRoman = overrides[name];
  } else if (name.length <= 3) {
    smartRoman = romanize(name).replace(/\s+/g, '');
  } else {
    let foundSuffix = '';
    const sorted = [...SUFFIXES].sort((a, b) => b.length - a.length);
    for (const suf of sorted) {
      if (name.endsWith(suf) && name !== suf) {
        foundSuffix = suf;
        break;
      }
    }

    if (foundSuffix) {
      const prefix = name.slice(0, name.length - foundSuffix.length);
      const parts = [prefix, foundSuffix];
      smartRoman = parts.map(p => {
        if (overrides[p]) return overrides[p];
        return romanize(p).replace(/\s+/g, '');
      }).join('-');
    } else {
      smartRoman = romanize(name).replace(/\s+/g, '');
    }
  }

  const smartSlug = `${smartRoman}-${seq}`;

  let smartReason = name.length <= 3 ? '한국어 3자 이하, 붙여쓰기 적용' : '한국어 4자 이상, 조리법 분리 적용';
  if (overrides[name]) smartReason = '관용 표기 사전 전체 적용';
  else if (smartRoman.includes('-')) smartReason += ` (사전부분적용 포함)`;

  return { strictSlug, smartSlug, smartReason };
}

async function run() {
  checkExcelLock();

  const { nameKo } = await inquirer.prompt([
    {
      type: 'input',
      name: 'nameKo',
      message: '반찬 이름(한국어):',
      validate: (input) => input.trim().length > 0 || '이름을 입력하세요.'
    }
  ]);

  const { category } = await inquirer.prompt([
    {
      type: 'select',
      name: 'category',
      message: '조리법 선택:',
      choices: CATEGORIES
    }
  ]);

  const wb = xlsx.readFile(EXCEL_PATH);
  const meta = xlsx.utils.sheet_to_json(wb.Sheets['_meta'], { defval: '' }) as any[];

  let maxIdNum = 0;
  let maxUkscNum = 0;

  for (const row of meta) {
    if (row.id && typeof row.id === 'string' && row.id.startsWith('banchan-')) {
      const n = parseInt(row.id.split('-')[1]);
      if (n > maxIdNum) maxIdNum = n;
    }
    if (row.uksc_code && typeof row.uksc_code === 'string' && row.uksc_code.startsWith(`UKSC-${category}-`)) {
      const n = parseInt(row.uksc_code.split('-')[2]);
      if (n > maxUkscNum) maxUkscNum = n;
    }
  }

  const nextIdNum = maxIdNum + 1;
  const id = `banchan-${nextIdNum}`;
  const seqStr = nextIdNum.toString();
  
  const ukscSeq = (maxUkscNum + 1).toString().padStart(3, '0');
  const uksc_code = `UKSC-${category}-${ukscSeq}`;
  const image_file = `${id}.webp`;

  const rom = getRomanization(nameKo, nextIdNum);

  const { slugChoice } = await inquirer.prompt([
    {
      type: 'select',
      name: 'slugChoice',
      message: 'slug 후보:',
      choices: [
        { name: `1) ${rom.smartSlug} (추천: ${rom.smartReason})`, value: 'smart' },
        { name: `2) ${rom.strictSlug} (규정 표기 직역)`, value: 'strict' },
        { name: '3) 직접 입력', value: 'custom' }
      ]
    }
  ]);

  let finalSlug = '';
  if (slugChoice === 'smart') finalSlug = rom.smartSlug;
  else if (slugChoice === 'strict') finalSlug = rom.strictSlug;
  else {
    const { customSlug } = await inquirer.prompt([
      {
        type: 'input',
        name: 'customSlug',
        message: '직접 입력한 slug:',
        validate: (input) => {
          if (!/^[a-z0-9\-]+$/.test(input)) return '소문자, 숫자, 하이픈만 허용됩니다.';
          if (meta.find((r: any) => r.slug === input)) return '이미 존재하는 slug입니다.';
          return true;
        }
      }
    ]);
    finalSlug = customSlug;
    
    const { saveLearn } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'saveLearn',
        message: '이 표기를 사전에 저장할까요?',
        default: true
      }
    ]);
    
    if (saveLearn) {
      let overrides: any = {};
      if (fs.existsSync(OVERRIDES_PATH)) {
        overrides = JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf-8'));
      }
      const stem = finalSlug.replace(new RegExp(`-${nextIdNum}$`), '');
      overrides[nameKo] = stem;
      fs.writeFileSync(OVERRIDES_PATH, JSON.stringify(overrides, null, 2));
      console.log('✓ 사전에 추가되었습니다.');
    }
  }

  if (meta.find((r: any) => r.id === id || r.slug === finalSlug || r.uksc_code === uksc_code)) {
    console.error('오류: 중복된 ID, Slug, 또는 UKSC Code가 발견되었습니다.');
    process.exit(1);
  }

  console.log(`
생성될 정보:
  id          : ${id}
  slug        : ${finalSlug}
  uksc_code   : ${uksc_code}
  image_file  : ${image_file}
  category    : ${category}
  is_published: FALSE
`);

  const { proceed } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'proceed',
      message: '진행할까요?',
      default: true
    }
  ]);

  if (!proceed) {
    console.log('취소되었습니다.');
    return;
  }

  backupExcel();

  const today = new Date().toISOString().split('T')[0];

  const newMetaRow = {
    id, slug: finalSlug, uksc_code, name: nameKo, image_file, category, 
    is_published: false, published_date: today, modified_date: today,
    description: '', summary: '', difficulty: '', total_time: '',
    storage_days: '', storage_method: '', origin: '', spicy_level: '',
    rank: '', author_id: '', translator_id: '', reviewer_id: '',
    ingredients: '', instructions: '', calories: '', protein_g: '',
    carbohydrate_g: '', fat_g: '', sodium_mg: '', allergy_info: ''
  };

  meta.push(newMetaRow);
  const wsMeta = xlsx.utils.json_to_sheet(meta, { header: Object.keys(meta[0] || newMetaRow) });
  // 저장하기 전 방어 로직 검증
  const metaOld = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' });
  const koOld = xlsx.utils.sheet_to_json(wb.Sheets['ko'] || [], { defval: '' });
  
  wb.Sheets['_meta'] = wsMeta;
  
  const langs = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'];
  for (const lang of langs) {
    if (!wb.Sheets[lang]) continue;
    const langData = xlsx.utils.sheet_to_json(wb.Sheets[lang], { defval: '' }) as any[];
    const newLangRow = { id };
    const headers = Object.keys(langData[0] || { id: '' });
    for (const h of headers) {
      if (h !== 'id') (newLangRow as any)[h] = '';
    }
    if (lang === 'ko') (newLangRow as any)['name'] = nameKo;
    
    langData.push(newLangRow);
    wb.Sheets[lang] = xlsx.utils.json_to_sheet(langData, { header: headers });
  }

  const metaNew = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' });
  const koNew = xlsx.utils.sheet_to_json(wb.Sheets['ko'] || [], { defval: '' });
  
  compareAndValidate(metaOld, metaNew, koOld, koNew);

  xlsx.writeFile(wb, EXCEL_PATH);
  console.log('✓ 엑셀에 데이터 추가 완료');

  console.log('서식 재적용 중 (data:format)...');
  execSync('npm run data:format', { stdio: 'inherit' });

  console.log('\\n검증 실행 중 (data:check)...');
  try {
    execSync('npm run data:check', { stdio: 'inherit' });
  } catch(e) {
    console.log('data:check 도중 문제가 발생했습니다.');
  }

  console.log('\\n다음 단계: 엑셀을 열어 나머지 정보를 입력하세요.');
}

run();
