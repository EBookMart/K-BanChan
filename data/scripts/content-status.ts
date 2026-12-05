import fs from 'fs';
import path from 'path';
import xlsx from 'xlsx';

const BANCHAN_XLSX = path.join(process.cwd(), 'data/source/banchan.xlsx');
const PUBLIC_IMG_DIR = path.join(process.cwd(), 'public/images/banchan');
const REPORT_PATH = path.join(process.cwd(), 'data/reports/content-status.md');

function splitLines(val: unknown): string[] {
  if (!val) return [];
  return String(val).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
}

function getPhotoKind(metaRow: any): '자체' | '무료' | '없음' {
  const imageFile = String(metaRow.image_file || '').trim();
  if (!imageFile || !fs.existsSync(path.join(PUBLIC_IMG_DIR, imageFile))) {
    return '없음';
  }
  const license = String(metaRow.image_license || '').trim();
  const credit = String(metaRow.image_credit || '').trim();
  if (license === '자체 촬영' || credit === '사진: K-BanChan') {
    return '자체';
  }
  return '무료';
}

function main() {
  if (!fs.existsSync(BANCHAN_XLSX)) {
    console.error(`[오류] 파일을 찾을 수 없습니다: ${BANCHAN_XLSX}`);
    process.exit(1);
  }

  const wb = xlsx.readFile(BANCHAN_XLSX);
  const metaSheet = xlsx.utils.sheet_to_json(wb.Sheets['_meta'] || [], { defval: '' }) as any[];
  const koSheet = xlsx.utils.sheet_to_json(wb.Sheets['ko'] || [], { defval: '' }) as any[];
  const foodTypesSheet = xlsx.utils.sheet_to_json(wb.Sheets['_food_types'] || [], { defval: '' }) as any[];

  const koMap = new Map<string, any>();
  koSheet.forEach((r) => {
    if (r.id) koMap.set(String(r.id).trim(), r);
  });

  const typeMap = new Map<string, string>();
  foodTypesSheet.forEach((r) => {
    if (r.id) typeMap.set(String(r.id).trim(), `${r.id} ${r.type_name}`);
  });

  interface StatusRow {
    slug: string;
    name: string;
    foodType: string;
    published: string;
    descLen: number;
    summaryLen: number;
    stepCount: number;
    refCount: number;
    photo: '자체' | '무료' | '없음';
    modifiedDate: string;
    score: number;
  }

  const rows: StatusRow[] = metaSheet.map((meta) => {
    const id = String(meta.id || '').trim();
    const ko = koMap.get(id) || {};
    const slug = String(meta.slug || '').trim();
    const name = String(ko.name || '').trim() || '(이름없음)';
    const foodTypeCode = String(meta.food_type || '').trim();
    const foodType = typeMap.get(foodTypeCode) || foodTypeCode;
    const isPub = String(meta.is_published).toUpperCase() === 'TRUE';
    const descLen = String(ko.description || '').trim().length;
    const summaryLen = String(ko.summary || '').trim().length;
    const stepCount = splitLines(ko.instructions).length;
    const refCount = String(meta.refs || '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean).length;
    const photo = getPhotoKind(meta);
    const tipsCount = splitLines(ko.tips).length;
    const modifiedDate = String(meta.modified_date || '').trim().slice(0, 10) || '-';

    let score = 0;
    if (descLen >= 80 && descLen <= 155) score++;
    if (summaryLen >= 600) score++;
    if (stepCount >= 4) score++;
    if (refCount >= 2) score++;
    if (photo !== '없음') score++;
    if (tipsCount >= 1) score++;

    return {
      slug,
      name,
      foodType,
      published: isPub ? '공개' : '비공개',
      descLen,
      summaryLen,
      stepCount,
      refCount,
      photo,
      modifiedDate,
      score,
    };
  });

  // Console output (one-line table)
  console.log('\n[콘텐츠 진행 현황]');
  console.log(
    'slug | 이름 | 세부유형 | 공개 | desc | summary | 단계 | refs | 사진 | 수정일 | 완성도'
  );
  console.log('-'.repeat(95));
  for (const r of rows) {
    console.log(
      `${r.slug} | ${r.name} | ${r.foodType} | ${r.published} | ${r.descLen} | ${r.summaryLen} | ${r.stepCount} | ${r.refCount} | ${r.photo} | ${r.modifiedDate} | ${r.score}/6`
    );
  }

  const pubCount = rows.filter((r) => r.published === '공개').length;
  const fullCount = rows.filter((r) => r.score === 6).length;
  const photoCount = rows.filter((r) => r.photo !== '없음').length;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

  const mdLines: string[] = [
    `# 콘텐츠 진행 현황 (${today})`,
    '',
    `- 전체 등록: **${rows.length}종** (공개 **${pubCount}종** / 사진 보유 **${photoCount}종** / 완성도 6/6 **${fullCount}종**)`,
    '- 완성도 기준 (6개): ① `description` 80~155자 ② `summary` 600자 이상 ③ `instructions` 4단계 이상 ④ `refs` 2건 이상 ⑤ 사진 있음(실파일 기준) ⑥ `tips` 있음',
    '',
    '| slug | 이름 | 세부유형 | 공개 여부 | description 글자수 | summary 글자수 | instructions 단계 수 | refs 수 | 사진 | modified_date | 완성도 |',
    '| --- | --- | --- | :---: | ---: | ---: | ---: | ---: | :---: | :---: | :---: |',
    ...rows.map(
      (r) =>
        `| \`${r.slug}\` | ${r.name} | ${r.foodType} | ${r.published} | ${r.descLen} | ${r.summaryLen} | ${r.stepCount} | ${r.refCount} | ${r.photo} | ${r.modifiedDate} | ${r.score}/6 |`
    ),
    '',
  ];

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, mdLines.join('\n'), 'utf-8');
  console.log(`\n[저장] ${REPORT_PATH} (${rows.length}종)`);
}

main();
