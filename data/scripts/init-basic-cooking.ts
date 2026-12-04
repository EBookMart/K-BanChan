const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const OUT_PATH = path.join(process.cwd(), 'data/source/basic-cooking.xlsx');

const KBC_20 = [
  'KBC-0001', 'KBC-0002', 'KBC-0027', 'KBC-0031', 'KBC-0034',
  'KBC-0036', 'KBC-0037', 'KBC-0043', 'KBC-0044', 'KBC-0045',
  'KBC-0047', 'KBC-0052', 'KBC-0068', 'KBC-0075', 'KBC-0087',
  'KBC-0092', 'KBC-0094', 'KBC-0124', 'KBC-0130', 'KBC-0138',
].join(',');

const WEB_REFS_BY_SECTION: Record<string, string[]> = {
  hub: [],
  measuring: [],
  tools: [
    '식약처 권고를 정리한 도마 위생 기사(위키트리)::https://www.wikitree.co.kr/articles/1172758',
    '나무·플라스틱 도마 관리법(코메디닷컴)::https://kormedi.com/2756507/',
    '숫돌 400/1000방과 15~20° 각도(위키트리)::https://www.wikitree.co.kr/articles/1164960',
    "How to use a whetstone(America's Test Kitchen)::https://www.americastestkitchen.com/cooksillustrated/articles/275-how-to-use-a-whetstone",
    '칼 종류와 숫돌 사용(만개의레시피, 정발쌤TV)::https://www.10000recipe.com/recipe/6883300',
  ],
  cutting: [
    '한식조리기능사 실기 과제별 규격 정리::https://geteduify.com/career-guidance/%ED%95%9C%EC%8B%9D%EC%A1%B0%EB%A6%AC%EA%B8%B0%EB%8A%A5%EC%82%AC-%EC%8B%A4%EA%B8%B0-33%EA%B0%80%EC%A7%80-%EB%A9%94%EB%89%B4-%EB%B6%84%EB%A5%98-%EB%B0%8F-%ED%95%84%EC%88%98-%EC%A4%80%EB%B9%84%EB%AC%BC/',
    '무생채 규격(만개의레시피, 한식조리기능사)::https://www.10000recipe.com/recipe/6919883',
  ],
  stocks: [
    '멸치·다시마 우림 시간(뉴스와)::https://news-wa.com/article/life/lifeinfo/2026/11/19/20261119500076',
    '다시마·표고·멸치 육수(뉴스와)::https://news-wa.com/article/life/lifeinfo/2026/11/15/20261115500007',
    '국·찌개·육수의 기본(틸노트)::https://tilnote.io/pages/6a1807c2bbdbcae87fdef7db',
    '사골국 끓이는 법(만개의레시피)::https://www.10000recipe.com/recipe/7074686',
    '김장·만능 육수(만개의레시피, 곰배밥상)::https://www.10000recipe.com/recipe/6970169',
  ],
  sauces: [
    '백종원 만능간장(텐아시아, tvN 집밥 백선생)::https://www.tenasia.co.kr/article/2016020206104',
    '불고기·제육 양념 기본 비율(틸노트)::https://tilnote.io/en/books/6a18fe6fbbdbcae87fe511aa/6a18fe6ebbdbcae87fe51196',
    '초고추장 고추장2:식초2:설탕1(만개의레시피)::https://www.10000recipe.com/recipe/6954263',
  ],
  'garnish-prep': [],
};

const SECTIONS = [
  { section_id: 'hub', slug: 'hub', order: 0 },
  { section_id: 'measuring', slug: 'measuring', order: 1 },
  { section_id: 'tools', slug: 'tools', order: 2 },
  { section_id: 'cutting', slug: 'cutting', order: 3 },
  { section_id: 'stocks', slug: 'stocks', order: 4 },
  { section_id: 'sauces', slug: 'sauces', order: 5 },
  { section_id: 'garnish-prep', slug: 'garnish-prep', order: 6 },
];

const SECTION_NAMES: Record<string, Record<string, string>> = {
  hub: {
    ko: '기본 조리법',
    en: 'Basic Cooking Methods',
    ja: '基本調理法',
    zh: '基本烹饪法',
    es: 'Métodos básicos de cocina',
    fr: 'Techniques culinaires de base',
    ar: 'طرق الطهي الأساسية',
    ru: 'Базовые способы приготовления',
  },
  measuring: {
    ko: '계량의 기초',
    en: 'Measuring Basics',
    ja: '計量の基礎',
    zh: '计量基础',
    es: 'Fundamentos de medición',
    fr: 'Bases de la mesure',
    ar: 'أساسيات القياس',
    ru: 'Основы измерения',
  },
  tools: {
    ko: '조리도구',
    en: 'Kitchen Tools',
    ja: '調理道具',
    zh: '厨房工具',
    es: 'Utensilios de cocina',
    fr: 'Ustensiles de cuisine',
    ar: 'أدوات المطبخ',
    ru: 'Кухонная утварь',
  },
  cutting: {
    ko: '썰기',
    en: 'Knife Cuts',
    ja: '切り方',
    zh: '刀工',
    es: 'Técnicas de corte',
    fr: 'Techniques de découpe',
    ar: 'تقنيات التقطيع',
    ru: 'Техники нарезки',
  },
  stocks: {
    ko: '육수 내기',
    en: 'Making Stocks',
    ja: '出汁のとり方',
    zh: '熬制高汤',
    es: 'Preparación de caldos',
    fr: 'Préparation des bouillons',
    ar: 'تحضير المرق',
    ru: 'Приготовление бульонов',
  },
  sauces: {
    ko: '양념장',
    en: 'Sauces & Seasoning Pastes',
    ja: '合わせ調味料',
    zh: '调味酱汁',
    es: 'Salsas y pastas de condimento',
    fr: "Sauces et pâtes d'assaisonnement",
    ar: 'الصلصات ومعاجين التتبيل',
    ru: 'Соусы и приправные пасты',
  },
  'garnish-prep': {
    ko: '고명 만들기',
    en: 'Preparing Garnishes',
    ja: '飾りの作り方',
    zh: '配饰制作',
    es: 'Preparación de guarniciones',
    fr: 'Préparation des garnitures',
    ar: 'تحضير مكونات التزيين',
    ru: 'Приготовление украшений',
  },
};

const ITEMS: { id: string; slug: string; section: string; group: string; order: number; koName: string }[] = [
  // TOL 5
  { id: 'KCM-TOL-001', slug: 'kal', section: 'tools', group: '', order: 1, koName: '칼' },
  { id: 'KCM-TOL-002', slug: 'doma', section: 'tools', group: '', order: 2, koName: '도마' },
  { id: 'KCM-TOL-003', slug: 'haengju', section: 'tools', group: '', order: 3, koName: '행주' },
  { id: 'KCM-TOL-004', slug: 'gayeol-jori-dogu', section: 'tools', group: '', order: 4, koName: '가열 조리도구' },
  { id: 'KCM-TOL-005', slug: 'bojo-dogu', section: 'tools', group: '', order: 5, koName: '그 밖의 도구' },
  // CUT 21 (basic 16 + decorative 5)
  { id: 'KCM-CUT-001', slug: 'tong-sseolgi', section: 'cutting', group: 'basic', order: 1, koName: '통(둥글)썰기' },
  { id: 'KCM-CUT-002', slug: 'bandal-sseolgi', section: 'cutting', group: 'basic', order: 2, koName: '반달썰기' },
  { id: 'KCM-CUT-003', slug: 'eunhaengip-sseolgi', section: 'cutting', group: 'basic', order: 3, koName: '은행잎썰기' },
  { id: 'KCM-CUT-004', slug: 'yalpak-sseolgi', section: 'cutting', group: 'basic', order: 4, koName: '얄팍썰기(편썰기)' },
  { id: 'KCM-CUT-005', slug: 'eoseut-sseolgi', section: 'cutting', group: 'basic', order: 5, koName: '어슷썰기' },
  { id: 'KCM-CUT-006', slug: 'songsong-sseolgi', section: 'cutting', group: 'basic', order: 6, koName: '송송썰기' },
  { id: 'KCM-CUT-007', slug: 'golpae-sseolgi', section: 'cutting', group: 'basic', order: 7, koName: '골패썰기' },
  { id: 'KCM-CUT-008', slug: 'nabak-sseolgi', section: 'cutting', group: 'basic', order: 8, koName: '나박썰기' },
  { id: 'KCM-CUT-009', slug: 'kkakduk-sseolgi', section: 'cutting', group: 'basic', order: 9, koName: '깍둑썰기' },
  { id: 'KCM-CUT-010', slug: 'makdae-sseolgi', section: 'cutting', group: 'basic', order: 10, koName: '막대썰기' },
  { id: 'KCM-CUT-011', slug: 'chae-sseolgi', section: 'cutting', group: 'basic', order: 11, koName: '채썰기' },
  { id: 'KCM-CUT-012', slug: 'dajigi', section: 'cutting', group: 'basic', order: 12, koName: '다지기(다져썰기)' },
  { id: 'KCM-CUT-013', slug: 'magu-sseolgi', section: 'cutting', group: 'basic', order: 13, koName: '마구(돌려)썰기' },
  { id: 'KCM-CUT-014', slug: 'kkakka-sseolgi', section: 'cutting', group: 'basic', order: 14, koName: '깎아썰기' },
  { id: 'KCM-CUT-015', slug: 'jeomyeo-sseolgi', section: 'cutting', group: 'basic', order: 15, koName: '저며썰기' },
  { id: 'KCM-CUT-016', slug: 'hanip-sseolgi', section: 'cutting', group: 'basic', order: 16, koName: '한입 크기 썰기' },
  { id: 'KCM-CUT-017', slug: 'dollyeo-kkakgi', section: 'cutting', group: 'decorative', order: 17, koName: '돌려깎기' },
  { id: 'KCM-CUT-018', slug: 'doryeonaeeo-sseolgi', section: 'cutting', group: 'decorative', order: 18, koName: '도려내어 썰기' },
  { id: 'KCM-CUT-019', slug: 'solbangul-kaljip', section: 'cutting', group: 'decorative', order: 19, koName: '솔방울 칼집' },
  { id: 'KCM-CUT-020', slug: 'kaljip-neoki', section: 'cutting', group: 'decorative', order: 20, koName: '칼집 넣기' },
  { id: 'KCM-CUT-021', slug: 'kkotmoyang-sseolgi', section: 'cutting', group: 'decorative', order: 21, koName: '꽃모양 썰기' },
  // STK 8
  { id: 'KCM-STK-001', slug: 'myeolchi-dasima-yuksu', section: 'stocks', group: '', order: 1, koName: '멸치다시마 육수' },
  { id: 'KCM-STK-002', slug: 'sogogi-yuksu', section: 'stocks', group: '', order: 2, koName: '소고기 육수(양지·사태)' },
  { id: 'KCM-STK-003', slug: 'sagol-yuksu', section: 'stocks', group: '', order: 3, koName: '사골 육수' },
  { id: 'KCM-STK-004', slug: 'dak-yuksu', section: 'stocks', group: '', order: 4, koName: '닭 육수' },
  { id: 'KCM-STK-005', slug: 'chaesu', section: 'stocks', group: '', order: 5, koName: '채소 육수(채수)' },
  { id: 'KCM-STK-006', slug: 'jogae-yuksu', section: 'stocks', group: '', order: 6, koName: '조개 육수' },
  { id: 'KCM-STK-007', slug: 'hwangtae-yuksu', section: 'stocks', group: '', order: 7, koName: '황태(북어) 육수' },
  { id: 'KCM-STK-008', slug: 'manneung-yuksu', section: 'stocks', group: '', order: 8, koName: '만능(김장) 육수' },
  // SAU 19
  { id: 'KCM-SAU-001', slug: 'ganjang-yangnyeomjang', section: 'sauces', group: 'marinade', order: 1, koName: '간장 양념장(불고기·갈비)' },
  { id: 'KCM-SAU-002', slug: 'maeun-yangnyeomjang', section: 'sauces', group: 'marinade', order: 2, koName: '매운 양념장(제육·닭볶음탕)' },
  { id: 'KCM-SAU-003', slug: 'gogi-mitgan', section: 'sauces', group: 'marinade', order: 3, koName: '고기 밑간' },
  { id: 'KCM-SAU-004', slug: 'danmat-jorimjang', section: 'sauces', group: 'braising', order: 4, koName: '단맛 조림장' },
  { id: 'KCM-SAU-005', slug: 'maekomhan-jorimjang', section: 'sauces', group: 'braising', order: 5, koName: '매콤한 조림장' },
  { id: 'KCM-SAU-006', slug: 'jangjorimjang', section: 'sauces', group: 'braising', order: 6, koName: '장조림장' },
  { id: 'KCM-SAU-007', slug: 'manneung-ganjang', section: 'sauces', group: 'braising', order: 7, koName: '만능간장' },
  { id: 'KCM-SAU-008', slug: 'gukganjang-namul-yangnyeom', section: 'sauces', group: 'seasoning', order: 8, koName: '국간장 나물양념' },
  { id: 'KCM-SAU-009', slug: 'doenjang-namul-yangnyeom', section: 'sauces', group: 'seasoning', order: 9, koName: '된장 나물양념' },
  { id: 'KCM-SAU-010', slug: 'chomuchim-yangnyeom', section: 'sauces', group: 'seasoning', order: 10, koName: '초무침양념' },
  { id: 'KCM-SAU-011', slug: 'saengchae-yangnyeom', section: 'sauces', group: 'seasoning', order: 11, koName: '생채양념' },
  { id: 'KCM-SAU-012', slug: 'geotjeori-yangnyeom', section: 'sauces', group: 'kimchi', order: 12, koName: '겉절이 양념' },
  { id: 'KCM-SAU-013', slug: 'kimchi-yangnyeom', section: 'sauces', group: 'kimchi', order: 13, koName: '배추김치 양념(소)' },
  { id: 'KCM-SAU-014', slug: 'choganjang', section: 'sauces', group: 'dipping', order: 14, koName: '초간장' },
  { id: 'KCM-SAU-015', slug: 'yangnyeom-ganjang', section: 'sauces', group: 'dipping', order: 15, koName: '양념간장' },
  { id: 'KCM-SAU-016', slug: 'chogochujang', section: 'sauces', group: 'dipping', order: 16, koName: '초고추장' },
  { id: 'KCM-SAU-017', slug: 'gyeojajang', section: 'sauces', group: 'dipping', order: 17, koName: '겨자장' },
  { id: 'KCM-SAU-018', slug: 'ssamjang', section: 'sauces', group: 'dipping', order: 18, koName: '쌈장' },
  { id: 'KCM-SAU-019', slug: 'yakgochujang', section: 'sauces', group: 'dipping', order: 19, koName: '약고추장' },
  // GAR 2
  { id: 'KCM-GAR-001', slug: 'dalgyal-jidan', section: 'garnish-prep', group: '', order: 1, koName: '달걀지단(황백지단)' },
  { id: 'KCM-GAR-002', slug: 'silkkae', section: 'garnish-prep', group: '', order: 2, koName: '실깨' },
];

const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'fr', 'ar', 'ru'];

async function initBasicCookingXlsx() {
  const wb = new ExcelJS.Workbook();

  // 1. _sections
  const secSheet = wb.addWorksheet('_sections');
  secSheet.columns = [
    { header: 'section_id', key: 'section_id', width: 16 },
    { header: 'slug', key: 'slug', width: 16 },
    { header: 'order', key: 'order', width: 8 },
    { header: 'refs', key: 'refs', width: 48 },
    { header: 'web_refs', key: 'web_refs', width: 64 },
    { header: 'is_published', key: 'is_published', width: 14 },
  ];
  for (const s of SECTIONS) {
    secSheet.addRow({
      section_id: s.section_id,
      slug: s.slug,
      order: s.order,
      refs: KBC_20,
      web_refs: (WEB_REFS_BY_SECTION[s.section_id] || []).join('\n'),
      is_published: 'FALSE',
    });
  }

  // 2. _meta
  const metaSheet = wb.addWorksheet('_meta');
  metaSheet.columns = [
    { header: 'id', key: 'id', width: 15 },
    { header: 'slug', key: 'slug', width: 30 },
    { header: 'section', key: 'section', width: 15 },
    { header: 'group', key: 'group', width: 14 },
    { header: 'order', key: 'order', width: 8 },
    { header: 'related_ingredients', key: 'related_ingredients', width: 36 },
    { header: 'related_methods', key: 'related_methods', width: 30 },
    { header: 'image_file', key: 'image_file', width: 22 },
    { header: 'refs', key: 'refs', width: 28 },
    { header: 'web_refs', key: 'web_refs', width: 44 },
    { header: 'is_published', key: 'is_published', width: 14 },
  ];
  for (const item of ITEMS) {
    metaSheet.addRow({
      id: item.id,
      slug: item.slug,
      section: item.section,
      group: item.group,
      order: item.order,
      related_ingredients: '',
      related_methods: '',
      image_file: '',
      refs: '',
      web_refs: '',
      is_published: 'FALSE',
    });
  }

  // 3. 8 language sheets
  for (const lang of LANGS) {
    const lSheet = wb.addWorksheet(lang);
    lSheet.columns = [
      { header: 'id', key: 'id', width: 16 },
      { header: 'name', key: 'name', width: 30 },
      { header: 'aka', key: 'aka', width: 28 },
      { header: 'description', key: 'description', width: 42 },
      { header: 'method', key: 'method', width: 48 },
      { header: 'ingredients_amount', key: 'ingredients_amount', width: 36 },
      { header: 'spec', key: 'spec', width: 24 },
      { header: 'target', key: 'target', width: 28 },
      { header: 'uses', key: 'uses', width: 32 },
      { header: 'tips', key: 'tips', width: 42 },
      { header: 'body', key: 'body', width: 56 },
    ];

    // Section rows (7)
    for (const s of SECTIONS) {
      lSheet.addRow({
        id: s.section_id,
        name: SECTION_NAMES[s.section_id][lang] || '',
        aka: '',
        description: '',
        method: '',
        ingredients_amount: '',
        spec: '',
        target: '',
        uses: '',
        tips: '',
        body: '',
      });
    }

    // Item skeleton rows (55) — ko has item names; 7 foreign languages await Stage 3 aka approval
    for (const item of ITEMS) {
      lSheet.addRow({
        id: item.id,
        name: lang === 'ko' ? item.koName : '',
        aka: '',
        description: '',
        method: '',
        ingredients_amount: '',
        spec: '',
        target: '',
        uses: '',
        tips: '',
        body: '',
      });
    }
  }

  // 4. _tables
  const tblSheet = wb.addWorksheet('_tables');
  tblSheet.columns = [
    { header: 'table_id', key: 'table_id', width: 24 },
    { header: 'section', key: 'section', width: 15 },
    { header: 'locale', key: 'locale', width: 8 },
    { header: 'placement', key: 'placement', width: 12 },
    { header: 'order', key: 'order', width: 8 },
    { header: 'title', key: 'title', width: 32 },
    { header: 'markdown', key: 'markdown', width: 80 },
  ];

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  await wb.xlsx.writeFile(OUT_PATH);
  console.log(`basic-cooking.xlsx 초기 구조 생성 완료: ${OUT_PATH} (11개 시트, 섹션 ${SECTIONS.length}, 항목 ${ITEMS.length})`);
}

initBasicCookingXlsx().catch((err) => {
  console.error(err);
  process.exit(1);
});
