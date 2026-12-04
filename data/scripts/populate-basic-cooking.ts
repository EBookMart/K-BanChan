const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const SOURCE_MD_PATH = path.join(process.cwd(), 'data/source/cooking-methods/cooking-methods_ko_source.md');
const DESC_MD_PATH = path.join(process.cwd(), 'data/source/cooking-methods/basic-cooking_description_ko.md');
const OUT_XLSX_PATH = path.join(process.cwd(), 'data/source/basic-cooking.xlsx');
const PUBLISH_FLAG = process.argv.includes('--publish');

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

const ITEM_WEB_REFS: Record<string, string[]> = {
  'KCM-TOL-001': [
    '숫돌 400/1000방과 15~20° 각도(위키트리)::https://www.wikitree.co.kr/articles/1164960',
    "How to use a whetstone(America's Test Kitchen)::https://www.americastestkitchen.com/cooksillustrated/articles/275-how-to-use-a-whetstone",
    '칼 종류와 숫돌 사용(만개의레시피, 정발쌤TV)::https://www.10000recipe.com/recipe/6883300',
  ],
  'KCM-TOL-002': [
    '식약처 권고를 정리한 도마 위생 기사(위키트리)::https://www.wikitree.co.kr/articles/1172758',
    '나무·플라스틱 도마 관리법(코메디닷컴)::https://kormedi.com/2756507/',
  ],
  'KCM-STK-001': [
    '멸치·다시마 우림 시간(뉴스와)::https://news-wa.com/article/life/lifeinfo/2026/11/19/20261119500076',
    '다시마·표고·멸치 육수(뉴스와)::https://news-wa.com/article/life/lifeinfo/2026/11/15/20261115500007',
  ],
  'KCM-STK-003': [
    '사골국 끓이는 법(만개의레시피)::https://www.10000recipe.com/recipe/7074686',
  ],
  'KCM-STK-008': [
    '김장·만능 육수(만개의레시피, 곰배밥상)::https://www.10000recipe.com/recipe/6970169',
  ],
  'KCM-SAU-001': [
    '불고기·제육 양념 기본 비율(틸노트)::https://tilnote.io/en/books/6a18fe6fbbdbcae87fe511aa/6a18fe6ebbdbcae87fe51196',
  ],
  'KCM-SAU-002': [
    '불고기·제육 양념 기본 비율(틸노트)::https://tilnote.io/en/books/6a18fe6fbbdbcae87fe511aa/6a18fe6ebbdbcae87fe51196',
  ],
  'KCM-SAU-007': [
    '백종원 만능간장(텐아시아, tvN 집밥 백선생)::https://www.tenasia.co.kr/article/2016020206104',
  ],
  'KCM-SAU-016': [
    '초고추장 고추장2:식초2:설탕1(만개의레시피)::https://www.10000recipe.com/recipe/6954263',
  ],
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

interface ItemMeta {
  id: string;
  slug: string;
  section: string;
  group: string;
  order: number;
  koName: string;
  aka: [string, string];
  related_ingredients: string[];
  related_methods: string[];
}

const ITEMS: ItemMeta[] = [
  // TOL 5
  {
    id: 'KCM-TOL-001', slug: 'kal', section: 'tools', group: '', order: 1, koName: '칼',
    aka: ['Kal', 'Kitchen knives'],
    related_ingredients: [], related_methods: ['doma'],
  },
  {
    id: 'KCM-TOL-002', slug: 'doma', section: 'tools', group: '', order: 2, koName: '도마',
    aka: ['Doma', 'Cutting boards'],
    related_ingredients: [], related_methods: ['kal', 'haengju'],
  },
  {
    id: 'KCM-TOL-003', slug: 'haengju', section: 'tools', group: '', order: 3, koName: '행주',
    aka: ['Haengju', 'Kitchen cloths & cheesecloth'],
    related_ingredients: [], related_methods: ['doma', 'bojo-dogu'],
  },
  {
    id: 'KCM-TOL-004', slug: 'gayeol-jori-dogu', section: 'tools', group: '', order: 4, koName: '가열 조리도구',
    aka: ['Gayeol jori-dogu', 'Cookware (pots, pans, steamers & earthenware)'],
    related_ingredients: [], related_methods: ['bojo-dogu'],
  },
  {
    id: 'KCM-TOL-005', slug: 'bojo-dogu', section: 'tools', group: '', order: 5, koName: '그 밖의 도구',
    aka: ['Bojo-dogu', 'Essential prep & measuring tools'],
    related_ingredients: [], related_methods: ['haengju', 'gayeol-jori-dogu'],
  },

  // CUT 21 (basic 16 + decorative 5) — updated slugs: kkakduk-sseolgi, kaljip-neoki
  {
    id: 'KCM-CUT-001', slug: 'tong-sseolgi', section: 'cutting', group: 'basic', order: 1, koName: '통(둥글)썰기',
    aka: ['Tong-sseolgi', 'Round slicing (coins)'],
    related_ingredients: ['cucumber', 'carrot', 'squash'], related_methods: ['bandal-sseolgi', 'eunhaengip-sseolgi'],
  },
  {
    id: 'KCM-CUT-002', slug: 'bandal-sseolgi', section: 'cutting', group: 'basic', order: 2, koName: '반달썰기',
    aka: ['Bandal-sseolgi', 'Half-moon slicing'],
    related_ingredients: ['squash', 'radish', 'carrot'], related_methods: ['tong-sseolgi', 'eunhaengip-sseolgi'],
  },
  {
    id: 'KCM-CUT-003', slug: 'eunhaengip-sseolgi', section: 'cutting', group: 'basic', order: 3, koName: '은행잎썰기',
    aka: ['Eunhaengip-sseolgi', 'Quarter-moon slicing (ginkgo-leaf cut)'],
    related_ingredients: ['radish', 'carrot'], related_methods: ['bandal-sseolgi', 'tong-sseolgi'],
  },
  {
    id: 'KCM-CUT-004', slug: 'yalpak-sseolgi', section: 'cutting', group: 'basic', order: 4, koName: '얄팍썰기(편썰기)',
    aka: ['Yalpak-sseolgi / Pyeon-sseolgi', 'Thin flat slicing'],
    related_ingredients: ['garlic', 'ginger', 'radish'], related_methods: ['chae-sseolgi', 'nabak-sseolgi'],
  },
  {
    id: 'KCM-CUT-005', slug: 'eoseut-sseolgi', section: 'cutting', group: 'basic', order: 5, koName: '어슷썰기',
    aka: ['Eoseut-sseolgi', 'Diagonal slicing (bias cut)'],
    related_ingredients: ['green-onion', 'red-chili-pepper', 'green-chili-pepper', 'cucumber'], related_methods: ['songsong-sseolgi', 'tong-sseolgi'],
  },
  {
    id: 'KCM-CUT-006', slug: 'songsong-sseolgi', section: 'cutting', group: 'basic', order: 6, koName: '송송썰기',
    aka: ['Songsong-sseolgi', 'Thin round slicing (for scallions & chilies)'],
    related_ingredients: ['scallion', 'green-chili-pepper'], related_methods: ['eoseut-sseolgi', 'dajigi'],
  },
  {
    id: 'KCM-CUT-007', slug: 'golpae-sseolgi', section: 'cutting', group: 'basic', order: 7, koName: '골패썰기',
    aka: ['Golpae-sseolgi', 'Domino-shaped slicing (flat rectangles)'],
    related_ingredients: ['radish', 'carrot', 'cucumber'], related_methods: ['nabak-sseolgi', 'makdae-sseolgi'],
  },
  {
    id: 'KCM-CUT-008', slug: 'nabak-sseolgi', section: 'cutting', group: 'basic', order: 8, koName: '나박썰기',
    aka: ['Nabak-sseolgi', 'Thin square slicing'],
    related_ingredients: ['radish', 'napa-cabbage'], related_methods: ['golpae-sseolgi', 'yalpak-sseolgi'],
  },
  {
    id: 'KCM-CUT-009', slug: 'kkakduk-sseolgi', section: 'cutting', group: 'basic', order: 9, koName: '깍둑썰기',
    aka: ['Kkakduk-sseolgi', 'Cubing / Dicing'],
    related_ingredients: ['radish', 'tofu'], related_methods: ['makdae-sseolgi', 'doryeonaeeo-sseolgi'],
  },
  {
    id: 'KCM-CUT-010', slug: 'makdae-sseolgi', section: 'cutting', group: 'basic', order: 10, koName: '막대썰기',
    aka: ['Makdae-sseolgi', 'Batonnet / Stick cutting'],
    related_ingredients: ['radish', 'cucumber', 'doraji'], related_methods: ['kkakduk-sseolgi', 'chae-sseolgi'],
  },
  {
    id: 'KCM-CUT-011', slug: 'chae-sseolgi', section: 'cutting', group: 'basic', order: 11, koName: '채썰기',
    aka: ['Chae-sseolgi', 'Julienne / Shredding'],
    related_ingredients: ['radish', 'carrot', 'cucumber'], related_methods: ['yalpak-sseolgi', 'dajigi', 'dollyeo-kkakgi'],
  },
  {
    id: 'KCM-CUT-012', slug: 'dajigi', section: 'cutting', group: 'basic', order: 12, koName: '다지기(다져썰기)',
    aka: ['Dajigi', 'Mincing / Fine chopping'],
    related_ingredients: ['green-onion', 'garlic', 'ginger'], related_methods: ['chae-sseolgi', 'songsong-sseolgi'],
  },
  {
    id: 'KCM-CUT-013', slug: 'magu-sseolgi', section: 'cutting', group: 'basic', order: 13, koName: '마구(돌려)썰기',
    aka: ['Magu-sseolgi', 'Roll-cutting (irregular bite-size chunks)'],
    related_ingredients: ['cucumber', 'carrot'], related_methods: ['hanip-sseolgi', 'kkakka-sseolgi'],
  },
  {
    id: 'KCM-CUT-014', slug: 'kkakka-sseolgi', section: 'cutting', group: 'basic', order: 14, koName: '깎아썰기',
    aka: ['Kkakka-sseolgi', 'Shaving cut (pencil-sharpening style)'],
    related_ingredients: [], related_methods: ['magu-sseolgi', 'dollyeo-kkakgi'],
  },
  {
    id: 'KCM-CUT-015', slug: 'jeomyeo-sseolgi', section: 'cutting', group: 'basic', order: 15, koName: '저며썰기',
    aka: ['Jeomyeo-sseolgi', 'Thin slicing with the blade held flat (fillet slices)'],
    related_ingredients: ['shiitake-mushroom'], related_methods: ['yalpak-sseolgi'],
  },
  {
    id: 'KCM-CUT-016', slug: 'hanip-sseolgi', section: 'cutting', group: 'basic', order: 16, koName: '한입 크기 썰기',
    aka: ['Hanip keugi sseolgi', 'Bite-sized cutting'],
    related_ingredients: [], related_methods: ['magu-sseolgi', 'kkakduk-sseolgi'],
  },
  {
    id: 'KCM-CUT-017', slug: 'dollyeo-kkakgi', section: 'cutting', group: 'decorative', order: 17, koName: '돌려깎기',
    aka: ['Dollyeo-kkakgi', 'Rotary peeling / Sheet peeling'],
    related_ingredients: ['cucumber', 'carrot'], related_methods: ['chae-sseolgi', 'kkakka-sseolgi'],
  },
  {
    id: 'KCM-CUT-018', slug: 'doryeonaeeo-sseolgi', section: 'cutting', group: 'decorative', order: 18, koName: '도려내어 썰기',
    aka: ['Doryeonaeeo-sseolgi', 'Chamfering (rounding off edges)'],
    related_ingredients: ['radish'], related_methods: ['kkakduk-sseolgi'],
  },
  {
    id: 'KCM-CUT-019', slug: 'solbangul-kaljip', section: 'cutting', group: 'decorative', order: 19, koName: '솔방울 칼집',
    aka: ['Solbangul kaljip', 'Pinecone scoring (diamond-scored squid)'],
    related_ingredients: ['squid'], related_methods: ['kaljip-neoki'],
  },
  {
    id: 'KCM-CUT-020', slug: 'kaljip-neoki', section: 'cutting', group: 'decorative', order: 20, koName: '칼집 넣기',
    aka: ['Kaljip neoki', 'Scoring / Slitting'],
    related_ingredients: ['cucumber'], related_methods: ['solbangul-kaljip'],
  },
  {
    id: 'KCM-CUT-021', slug: 'kkotmoyang-sseolgi', section: 'cutting', group: 'decorative', order: 21, koName: '꽃모양 썰기',
    aka: ['Kkotmoyang sseolgi', 'Flower-shaped decorative slicing'],
    related_ingredients: ['carrot'], related_methods: ['tong-sseolgi', 'dalgyal-jidan'],
  },

  // STK 8 (approved reduced proposal)
  {
    id: 'KCM-STK-001', slug: 'myeolchi-dasima-yuksu', section: 'stocks', group: '', order: 1, koName: '멸치다시마 육수',
    aka: ['Myeolchi-dasima yuksu', 'Anchovy and kelp stock'],
    related_ingredients: ['anchovy', 'dashima'], related_methods: ['manneung-yuksu', 'hwangtae-yuksu'],
  },
  {
    id: 'KCM-STK-002', slug: 'sogogi-yuksu', section: 'stocks', group: '', order: 2, koName: '소고기 육수(양지·사태)',
    aka: ['Sogogi yuksu', 'Beef brisket & shank broth'],
    related_ingredients: ['beef', 'radish'], related_methods: ['sagol-yuksu', 'jangjorimjang'],
  },
  {
    id: 'KCM-STK-003', slug: 'sagol-yuksu', section: 'stocks', group: '', order: 3, koName: '사골 육수',
    aka: ['Sagol yuksu', 'Beef bone broth'],
    related_ingredients: ['beef'], related_methods: ['sogogi-yuksu'],
  },
  {
    id: 'KCM-STK-004', slug: 'dak-yuksu', section: 'stocks', group: '', order: 4, koName: '닭 육수',
    aka: ['Dak yuksu', 'Korean chicken broth'],
    related_ingredients: ['chicken'], related_methods: ['sogogi-yuksu'],
  },
  {
    id: 'KCM-STK-005', slug: 'chaesu', section: 'stocks', group: '', order: 5, koName: '채소 육수(채수)',
    aka: ['Chaesu', 'Korean vegetable stock'],
    related_ingredients: ['radish', 'shiitake-mushroom', 'dashima', 'carrot', 'napa-cabbage'], related_methods: ['myeolchi-dasima-yuksu'],
  },
  {
    id: 'KCM-STK-006', slug: 'jogae-yuksu', section: 'stocks', group: '', order: 6, koName: '조개 육수',
    aka: ['Jogae yuksu', 'Clam broth'],
    related_ingredients: ['manila-clam', 'venus-clam'], related_methods: ['myeolchi-dasima-yuksu'],
  },
  {
    id: 'KCM-STK-007', slug: 'hwangtae-yuksu', section: 'stocks', group: '', order: 7, koName: '황태(북어) 육수',
    aka: ['Hwangtae yuksu', 'Dried pollack stock'],
    related_ingredients: ['pollack', 'dashima', 'radish'], related_methods: ['myeolchi-dasima-yuksu', 'kimchi-yangnyeom'],
  },
  {
    id: 'KCM-STK-008', slug: 'manneung-yuksu', section: 'stocks', group: '', order: 8, koName: '만능(김장) 육수',
    aka: ['Manneung yuksu', 'All-purpose Korean stock (for kimchi & stews)'],
    related_ingredients: ['anchovy', 'dashima', 'pollack', 'shiitake-mushroom', 'shrimp'], related_methods: ['myeolchi-dasima-yuksu', 'kimchi-yangnyeom'],
  },

  // SAU 19 (approved reduced proposal + updated aka)
  {
    id: 'KCM-SAU-001', slug: 'ganjang-yangnyeomjang', section: 'sauces', group: 'marinade', order: 1, koName: '간장 양념장(불고기·갈비)',
    aka: ['Ganjang yangnyeomjang', 'Soy sauce meat marinade (Bulgogi & Galbi)'],
    related_ingredients: ['ganjang', 'korean-pear', 'sugar'], related_methods: ['maeun-yangnyeomjang', 'gogi-mitgan'],
  },
  {
    id: 'KCM-SAU-002', slug: 'maeun-yangnyeomjang', section: 'sauces', group: 'marinade', order: 2, koName: '매운 양념장(제육·닭볶음탕)',
    aka: ['Maeun yangnyeomjang', 'Spicy chili meat marinade (Jeyuk & braised chicken)'],
    related_ingredients: ['chili-powder', 'gochujang', 'ganjang', 'jocheong'], related_methods: ['ganjang-yangnyeomjang'],
  },
  {
    id: 'KCM-SAU-003', slug: 'gogi-mitgan', section: 'sauces', group: 'marinade', order: 3, koName: '고기 밑간',
    aka: ['Gogi mitgan', 'Basic meat seasoning (small portions)'],
    related_ingredients: ['ganjang', 'sugar', 'sesame-oil'], related_methods: ['ganjang-yangnyeomjang', 'yakgochujang'],
  },
  {
    id: 'KCM-SAU-004', slug: 'danmat-jorimjang', section: 'sauces', group: 'braising', order: 4, koName: '단맛 조림장',
    aka: ['Danmat jorimjang', 'Sweet soy braising sauce'],
    related_ingredients: ['ganjang', 'sugar', 'jocheong', 'red-chili-pepper'], related_methods: ['maekomhan-jorimjang', 'jangjorimjang', 'manneung-ganjang'],
  },
  {
    id: 'KCM-SAU-005', slug: 'maekomhan-jorimjang', section: 'sauces', group: 'braising', order: 5, koName: '매콤한 조림장',
    aka: ['Maekomhan jorimjang', 'Spicy soy braising sauce'],
    related_ingredients: ['ganjang', 'chili-powder'], related_methods: ['danmat-jorimjang'],
  },
  {
    id: 'KCM-SAU-006', slug: 'jangjorimjang', section: 'sauces', group: 'braising', order: 6, koName: '장조림장',
    aka: ['Jangjorimjang', 'Braising liquid for jangjorim (soy-braised beef)'],
    related_ingredients: ['ganjang', 'sugar'], related_methods: ['danmat-jorimjang', 'sogogi-yuksu'],
  },
  {
    id: 'KCM-SAU-007', slug: 'manneung-ganjang', section: 'sauces', group: 'braising', order: 7, koName: '만능간장',
    aka: ['Manneung ganjang', 'All-purpose soy sauce with ground pork'],
    related_ingredients: ['pork', 'ganjang', 'sugar'], related_methods: ['danmat-jorimjang'],
  },
  {
    id: 'KCM-SAU-008', slug: 'gukganjang-namul-yangnyeom', section: 'sauces', group: 'seasoning', order: 8, koName: '국간장 나물양념',
    aka: ['Gukganjang namul yangnyeom', 'Soup soy sauce dressing for namul'],
    related_ingredients: ['ganjang', 'sesame-oil'], related_methods: ['doenjang-namul-yangnyeom'],
  },
  {
    id: 'KCM-SAU-009', slug: 'doenjang-namul-yangnyeom', section: 'sauces', group: 'seasoning', order: 9, koName: '된장 나물양념',
    aka: ['Doenjang namul yangnyeom', 'Fermented soybean paste dressing for namul'],
    related_ingredients: ['doenjang', 'gochujang'], related_methods: ['gukganjang-namul-yangnyeom', 'ssamjang'],
  },
  {
    id: 'KCM-SAU-010', slug: 'chomuchim-yangnyeom', section: 'sauces', group: 'seasoning', order: 10, koName: '초무침양념',
    aka: ['Chomuchim yangnyeom', 'Sweet, sour & spicy dressing'],
    related_ingredients: ['gochujang', 'chili-powder', 'vinegar', 'sugar'], related_methods: ['chogochujang', 'saengchae-yangnyeom'],
  },
  {
    id: 'KCM-SAU-011', slug: 'saengchae-yangnyeom', section: 'sauces', group: 'seasoning', order: 11, koName: '생채양념',
    aka: ['Saengchae yangnyeom', 'Seasoning for fresh vegetable salads (saengchae)'],
    related_ingredients: ['chili-powder', 'vinegar', 'sugar', 'radish'], related_methods: ['chomuchim-yangnyeom', 'chae-sseolgi'],
  },
  {
    id: 'KCM-SAU-012', slug: 'geotjeori-yangnyeom', section: 'sauces', group: 'kimchi', order: 12, koName: '겉절이 양념',
    aka: ['Geotjeori yangnyeom', 'Seasoning for geotjeori (fresh, unfermented kimchi)'],
    related_ingredients: ['chili-powder', 'ganjang'], related_methods: ['kimchi-yangnyeom'],
  },
  {
    id: 'KCM-SAU-013', slug: 'kimchi-yangnyeom', section: 'sauces', group: 'kimchi', order: 13, koName: '배추김치 양념(소)',
    aka: ['Baechu-kimchi yangnyeom', 'Napa cabbage kimchi paste'],
    related_ingredients: ['chili-powder', 'glutinous-rice-flour', 'radish', 'napa-cabbage'], related_methods: ['geotjeori-yangnyeom', 'manneung-yuksu', 'hwangtae-yuksu'],
  },
  {
    id: 'KCM-SAU-014', slug: 'choganjang', section: 'sauces', group: 'dipping', order: 14, koName: '초간장',
    aka: ['Choganjang', 'Vinegared soy dipping sauce'],
    related_ingredients: ['ganjang', 'vinegar'], related_methods: ['yangnyeom-ganjang', 'gyeojajang'],
  },
  {
    id: 'KCM-SAU-015', slug: 'yangnyeom-ganjang', section: 'sauces', group: 'dipping', order: 15, koName: '양념간장',
    aka: ['Yangnyeom ganjang', 'Seasoned soy dipping sauce'],
    related_ingredients: ['ganjang', 'chili-powder', 'green-onion'], related_methods: ['choganjang'],
  },
  {
    id: 'KCM-SAU-016', slug: 'chogochujang', section: 'sauces', group: 'dipping', order: 16, koName: '초고추장',
    aka: ['Chogochujang', 'Vinegared red pepper paste'],
    related_ingredients: ['gochujang', 'vinegar', 'sugar'], related_methods: ['chomuchim-yangnyeom'],
  },
  {
    id: 'KCM-SAU-017', slug: 'gyeojajang', section: 'sauces', group: 'dipping', order: 17, koName: '겨자장',
    aka: ['Gyeojajang', 'Fermented Korean mustard sauce'],
    related_ingredients: ['mustard', 'vinegar', 'sugar'], related_methods: ['choganjang'],
  },
  {
    id: 'KCM-SAU-018', slug: 'ssamjang', section: 'sauces', group: 'dipping', order: 18, koName: '쌈장',
    aka: ['Ssamjang', 'Savory dipping paste for wraps'],
    related_ingredients: ['doenjang', 'gochujang'], related_methods: ['yakgochujang', 'doenjang-namul-yangnyeom'],
  },
  {
    id: 'KCM-SAU-019', slug: 'yakgochujang', section: 'sauces', group: 'dipping', order: 19, koName: '약고추장',
    aka: ['Yakgochujang', 'Stir-fried beef & honey red pepper paste'],
    related_ingredients: ['gochujang', 'beef', 'honey', 'pine-nut'], related_methods: ['ssamjang', 'gogi-mitgan'],
  },

  // GAR 2 (salt removed from dalgyal-jidan)
  {
    id: 'KCM-GAR-001', slug: 'dalgyal-jidan', section: 'garnish-prep', group: '', order: 1, koName: '달걀지단(황백지단)',
    aka: ['Dalgyal jidan', 'Separated egg crepe garnish (yellow & white)'],
    related_ingredients: ['egg', 'egg-yolk-jidan', 'egg-white-jidan'], related_methods: ['silkkae', 'chae-sseolgi', 'golpae-sseolgi'],
  },
  {
    id: 'KCM-GAR-002', slug: 'silkkae', section: 'garnish-prep', group: '', order: 2, koName: '실깨',
    aka: ['Silkkae', 'Hulled white sesame seeds'],
    related_ingredients: ['sesame-seed', 'whole-sesame'], related_methods: ['dalgyal-jidan'],
  },
];

const LANGS = ['ko', 'en', 'ja', 'zh', 'es', 'fr', 'ar', 'ru'];

function unescapeMd(s: string): string {
  return s.replace(/\\~/g, '~').trim();
}

function getLinesRange(lines: string[], start1: number, end1: number): string {
  return unescapeMd(lines.slice(start1 - 1, end1).join('\n'));
}

function parseTableRows(md: string): string[][] {
  return md
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('|') && l.endsWith('|'))
    .slice(2) // skip header & separator
    .map((row) =>
      row
        .split('|')
        .slice(1, -1)
        .map((c) => unescapeMd(c))
    );
}

/**
 * Split comma-separated ingredient list into 1-ingredient-per-line,
 * expanding bundled items like "다진 파·마늘 각 1작은술" or "깨소금·후추 약간"
 * without changing any numeric value.
 */
function splitIngredientList(raw: string): string[] {
  // Split by top-level commas (not inside parentheses)
  const parts: string[] = [];
  let depth = 0;
  let buf = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      parts.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) parts.push(buf.trim());

  const out: string[] = [];
  for (let p of parts) {
    // Handle "(선택: a, b, c)" -> individual "(선택) ..." lines
    const optColon = p.match(/^\(선택:\s*(.+)\)$/);
    if (optColon) {
      optColon[1].split(',').forEach((sub) => {
        if (sub.trim()) out.push(`(선택) ${sub.trim()}`);
      });
      continue;
    }

    // Handle trailing "(고기 100g)" or "(고기 500g)" kept on spec, strip from last item if standalone
    p = p.replace(/\s*\(고기 \d+g\)$/, '').trim();

    // Handle "(선택) 다진 소고기·표고·풋고추"
    if (p === '(선택) 다진 소고기·표고·풋고추') {
      out.push('(선택) 다진 소고기', '(선택) 표고', '(선택) 풋고추');
      continue;
    }
    // Handle "(선택) 잣가루·고춧가루"
    if (p === '(선택) 잣가루·고춧가루') {
      out.push('(선택) 잣가루', '(선택) 고춧가루');
      continue;
    }
    // Handle "다진 파·마늘 각 1작은술"
    if (p === '다진 파·마늘 각 1작은술') {
      out.push('다진 파 1작은술', '다진 마늘 1작은술');
      continue;
    }
    // Handle "깨소금·후추 약간"
    if (p === '깨소금·후추 약간') {
      out.push('깨소금 약간', '후추 약간');
      continue;
    }
    // Handle "참기름·깨 약간"
    if (p === '참기름·깨 약간') {
      out.push('참기름 약간', '깨 약간');
      continue;
    }
    // Handle "다진 마늘·깨 약간"
    if (p === '다진 마늘·깨 약간') {
      out.push('다진 마늘 약간', '깨 약간');
      continue;
    }
    // Handle "통마늘·꽈리고추 적당량"
    if (p === '통마늘·꽈리고추 적당량') {
      out.push('통마늘 적당량', '꽈리고추 적당량');
      continue;
    }
    // Handle "무채·쪽파·갓"
    if (p === '무채·쪽파·갓') {
      out.push('무채', '쪽파', '갓');
      continue;
    }
    // Handle "고추장 2 : 식초 2 : 설탕 1 (취향에 따라 1:1:1)"
    if (p.startsWith('고추장 2 : 식초 2 : 설탕 1')) {
      out.push('고추장 2 (취향에 따라 1:1:1)', '식초 2', '설탕 1');
      continue;
    }

    if (p) out.push(p);
  }
  return out;
}

function parseNumberedSteps(mdBlock: string): string[] {
  return mdBlock
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^\d+\.\s+/.test(l))
    .map((l) => unescapeMd(l.replace(/^\d+\.\s+/, '')));
}

function parseBullets(mdBlock: string): string[] {
  return mdBlock
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^-\s+/.test(l))
    .map((l) => unescapeMd(l.replace(/^-\s+/, '')));
}

function firstSentence(text: string): string {
  const m = text.match(/^.+?[.다](?:\s|$)/);
  return m ? m[0].trim() : text;
}

async function populate() {
  const rawMd = fs.readFileSync(SOURCE_MD_PATH, 'utf-8').replace(/\r\n/g, '\n');
  const lines = rawMd.split('\n');

  // Helper to locate exact heading line (1-based)
  const findLine = (prefix: string): number => {
    const idx = lines.findIndex((l: string) => l.startsWith(prefix));
    if (idx === -1) throw new Error(`원고에서 찾을 수 없는 구문: ${prefix}`);
    return idx + 1;
  };

  // === SECTION TEXTS (ko) ===
  const lIntro = findLine('## 개요와 계량 기초');
  const lStdUnit = findLine('### 표준 계량 단위');
  const lWeight = findLine('### 자주 쓰는 조미료 무게');
  const lMeasTip = findLine('### 계량 요령');
  const lCh1 = findLine('## 1장. 조리도구');
  const l11 = findLine('### 1-1. 칼');
  const l12 = findLine('### 1-2. 도마');
  const l13 = findLine('### 1-3. 행주');
  const l14 = findLine('### 1-4. 가열 조리도구');
  const l15 = findLine('### 1-5. 그 밖의 도구');
  const l16 = findLine('### 1-6. 처음 갖추는 기본 세트');
  const lCh2 = findLine('## 2장. 썰기');
  const l21 = findLine('### 2-1. 칼질의 기본 동작');
  const l22 = findLine('### 2-2. 기본 썰기 한눈에 보기');
  const l23 = findLine('### 2-3. 모양내기 썰기');
  const l24 = findLine('### 2-4. 썰기 실전 요령');
  const lCh3 = findLine('## 3장. 육수 내기');
  const l31 = findLine('### 3-1. 육수의 기본 원칙');
  const l32 = findLine('### 3-2. 육수별 만드는 법');
  const l33 = findLine('### 3-3. 음식별 육수 고르기');
  const l34 = findLine('### 3-4. 보관과 간 맞추기');
  const lCh4 = findLine('## 4장. 양념장 만들기');
  const l41 = findLine('### 4-1. 기본 양념 이해하기');
  const l42 = findLine('### 4-2. 재움 양념장');
  const l43 = findLine('### 4-3. 조림장');
  const l44 = findLine('### 4-4. 무침양념');
  const l45 = findLine('### 4-5. 겉절이·김치 양념');
  const l46 = findLine('### 4-6. 찍어 먹는 양념장');
  const l47 = findLine('### 4-7. 양념장 만들 때 기억할 점');
  const lCh5 = findLine('## 5장. 부록');
  const l51 = findLine('### 5-1. 고명 만들기');
  const l52 = findLine('### 5-2. 단위 환산');
  const l53 = findLine('### 5-3. 참고문헌');

  const sectionKo: Record<string, { description: string; body: string; tips: string }> = {
    hub: {
      // 개요 첫 문단 (구성 문단은 섹션 카드로 대체: 4-1항)
      description: getLinesRange(lines, lIntro + 2, lIntro + 2),
      body: '',
      tips: '',
    },
    measuring: {
      description: getLinesRange(lines, lStdUnit + 2, lStdUnit + 2),
      body: `### 계량 요령\n\n${getLinesRange(lines, lMeasTip + 2, lCh1 - 1)}`,
      tips: '',
    },
    tools: {
      description: getLinesRange(lines, lCh1 + 2, l11 - 1),
      body: '',
      tips: `### 처음 갖추는 기본 세트\n\n${getLinesRange(lines, l16 + 2, lCh2 - 1)}`,
    },
    cutting: {
      description: getLinesRange(lines, lCh2 + 2, l21 - 1),
      body: getLinesRange(lines, l22 + 2, l22 + 2), // 규격 안내 문장
      tips: `### 썰기 실전 요령\n\n${getLinesRange(lines, l24 + 2, lCh3 - 1)}`,
    },
    stocks: {
      description: getLinesRange(lines, lCh3 + 2, l31 - 1),
      body: `### 육수의 기본 원칙\n\n${getLinesRange(lines, l31 + 2, l32 - 1)}`,
      tips: `### 보관과 간 맞추기\n\n${getLinesRange(lines, l34 + 2, lCh4 - 1)}`,
    },
    sauces: {
      description: getLinesRange(lines, lCh4 + 2, l41 - 1),
      body: getLinesRange(lines, findLine('**양념 넣는 순서**'), l42 - 1),
      tips: `### 양념장 만들 때 기억할 점\n\n${getLinesRange(lines, l47 + 2, lCh5 - 1)}`,
    },
    'garnish-prep': {
      description: '',
      body: '',
      tips: getLinesRange(lines, findLine('그 밖에 실고추'), l52 - 1),
    },
  };

  // === SECTION TABLES (6개) ===
  const tables: {
    table_id: string;
    section: string;
    locale: string;
    placement: 'top' | 'bottom';
    order: number;
    title: string;
    markdown: string;
  }[] = [
    {
      table_id: 'TBL-MEAS-01',
      section: 'measuring',
      locale: 'ko',
      placement: 'top',
      order: 1,
      title: '표준 계량 단위',
      markdown: getLinesRange(lines, lStdUnit + 4, lWeight - 1),
    },
    {
      table_id: 'TBL-MEAS-02',
      section: 'measuring',
      locale: 'ko',
      placement: 'top',
      order: 2,
      title: '자주 쓰는 조미료 무게 (1큰술 기준)',
      markdown: getLinesRange(lines, lWeight + 2, lMeasTip - 1),
    },
    {
      table_id: 'TBL-MEAS-03',
      section: 'measuring',
      locale: 'ko',
      placement: 'bottom',
      order: 3,
      title: '단위 환산',
      markdown: getLinesRange(lines, l52 + 2, l53 - 1),
    },
    {
      table_id: 'TBL-CUT-01',
      section: 'cutting',
      locale: 'ko',
      placement: 'top',
      order: 1,
      title: '칼질의 기본 동작',
      markdown: getLinesRange(lines, l21 + 2, l22 - 1),
    },
    {
      table_id: 'TBL-STK-01',
      section: 'stocks',
      locale: 'ko',
      placement: 'bottom',
      order: 1,
      title: '음식별 육수 고르기',
      markdown: getLinesRange(lines, l33 + 2, l34 - 1),
    },
    {
      table_id: 'TBL-SAU-01',
      section: 'sauces',
      locale: 'ko',
      placement: 'top',
      order: 1,
      title: '기본 양념 이해하기',
      markdown: getLinesRange(lines, l41 + 2, findLine('**양념 넣는 순서**') - 1),
    },
  ];

  // === ITEM CONTENTS (ko, 55개) ===
  interface KoItemContent {
    description?: string;
    method?: string[];
    ingredients_amount?: string[];
    spec?: string;
    target?: string;
    uses?: string;
    tips?: string[];
    body?: string;
  }
  const koItems: Record<string, KoItemContent> = {};

  // --- TOL 5 ---
  const lKalSharpen = findLine('**갈기와 손질**');
  const lKalWash = findLine('**세척·보관**');
  koItems['KCM-TOL-001'] = {
    method: parseNumberedSteps(getLinesRange(lines, lKalSharpen + 1, lKalWash - 1)),
    body: [
      getLinesRange(lines, l11 + 2, lKalSharpen - 1),
      '',
      getLinesRange(lines, lKalWash, l12 - 1),
    ].join('\n'),
  };

  const lDomaTip = findLine('**사용 요령**');
  koItems['KCM-TOL-002'] = {
    body: getLinesRange(lines, l12 + 2, lDomaTip - 1),
    tips: [getLinesRange(lines, lDomaTip, l13 - 1).replace(/^\*\*사용 요령\*\*:\s*/, '')],
  };

  koItems['KCM-TOL-003'] = {
    body: getLinesRange(lines, l13 + 2, l14 - 1),
  };

  koItems['KCM-TOL-004'] = {
    body: getLinesRange(lines, l14 + 2, l15 - 1),
  };

  koItems['KCM-TOL-005'] = {
    body: getLinesRange(lines, l15 + 2, l16 - 1),
  };

  // --- CUT 16 basic (from 2-2 table) ---
  const cutTableRows = parseTableRows(getLinesRange(lines, l22 + 4, l23 - 1));
  if (cutTableRows.length !== 16) {
    throw new Error(`2-2 기본 썰기 표 행 수가 16이 아닙니다: ${cutTableRows.length}`);
  }
  cutTableRows.forEach((row, idx) => {
    const [, methodText, targetText, specText, usesText] = row;
    const id = `KCM-CUT-${String(idx + 1).padStart(3, '0')}`;
    koItems[id] = {
      description: methodText,
      method: [methodText],
      target: targetText,
      spec: specText,
      uses: usesText,
    };
  });

  // --- CUT 5 decorative (from 2-3 bullets) ---
  const decoBullets = parseBullets(getLinesRange(lines, l23 + 2, l24 - 1));
  if (decoBullets.length !== 5) {
    throw new Error(`2-3 모양내기 썰기 항목 수가 5가 아닙니다: ${decoBullets.length}`);
  }
  decoBullets.forEach((bullet, idx) => {
    const id = `KCM-CUT-${String(idx + 17).padStart(3, '0')}`;
    const cleaned = bullet.replace(/^\*\*[^*]+\*\*:\s*/, '');
    koItems[id] = {
      description: firstSentence(cleaned),
      body: cleaned,
    };
  });

  // --- STK 8 ---
  const stockStarts = [
    findLine('**① 멸치다시마 육수**'),
    findLine('**② 소고기 육수(양지·사태)**'),
    findLine('**③ 사골 육수**'),
    findLine('**④ 닭 육수**'),
    findLine('**⑤ 채소 육수(채수)**'),
    findLine('**⑥ 조개 육수**'),
    findLine('**⑦ 황태(북어) 육수**'),
    findLine('**⑧ 만능(김장) 육수**'),
    l33,
  ];

  for (let s = 0; s < 8; s++) {
    const start = stockStarts[s];
    const end = stockStarts[s + 1] - 1;
    const headerLine = unescapeMd(lines[start - 1]);
    const usesMatch = headerLine.match(/—\s*(.+)$/);
    const uses = usesMatch ? usesMatch[1].trim() : '';
    const block = getLinesRange(lines, start + 1, end);
    const id = `KCM-STK-${String(s + 1).padStart(3, '0')}`;

    // Extract "- 재료: ..." line if present
    const blockLines = block.split('\n');
    const ingLine = blockLines.find((l) => l.startsWith('- 재료:'));
    const ingredients_amount = ingLine
      ? splitIngredientList(ingLine.replace(/^- 재료:\s*/, ''))
      : [];

    const steps = parseNumberedSteps(block);
    const quoteLines = blockLines
      .filter((l) => l.startsWith('> '))
      .map((l) => l.replace(/^>\s*/, '').trim());

    // ⑧ 만능(김장) 육수 is a paragraph without numbered steps
    const plainBody =
      steps.length === 0
        ? blockLines.filter((l) => l.trim() && !l.startsWith('- 재료:') && !l.startsWith('> ')).join('\n')
        : '';

    koItems[id] = {
      ingredients_amount,
      method: steps,
      uses,
      tips: quoteLines,
      body: plainBody,
    };
  }

  // --- SAU 19 ---
  // 4-2 재움 양념장 (3행: KCM-SAU-001~003)
  const l42TipsStart = findLine('- 배·키위·파인애플은');
  const sau42Rows = parseTableRows(getLinesRange(lines, l42 + 2, l42TipsStart - 1));
  const sau42Tips = parseBullets(getLinesRange(lines, l42TipsStart, l43 - 1));
  // 001: 간장 양념장
  koItems['KCM-SAU-001'] = {
    ingredients_amount: splitIngredientList(sau42Rows[0][1]),
    spec: '고기 500g 기준',
    uses: sau42Rows[0][2],
    tips: [sau42Tips[0], sau42Tips[2]],
  };
  // 002: 매운 양념장
  koItems['KCM-SAU-002'] = {
    ingredients_amount: splitIngredientList(sau42Rows[1][1]),
    spec: '고기 500g 기준',
    uses: sau42Rows[1][2],
    tips: [sau42Tips[1], sau42Tips[2]],
  };
  // 003: 고기 밑간
  koItems['KCM-SAU-003'] = {
    ingredients_amount: splitIngredientList(sau42Rows[2][1]),
    spec: '고기 100g',
    uses: sau42Rows[2][2],
  };

  // 4-3 조림장 (3행: KCM-SAU-004~006 + 만능간장 KCM-SAU-007)
  const l43Note = findLine('조림장은 한 번 끓여 쓰면');
  const lManneung = findLine('**만능간장(백종원식)**');
  const sau43Rows = parseTableRows(getLinesRange(lines, l43 + 2, l43Note - 1));
  const sau43CommonTip = getLinesRange(lines, l43Note, l43Note);
  koItems['KCM-SAU-004'] = {
    ingredients_amount: splitIngredientList(sau43Rows[0][1]),
    uses: sau43Rows[0][2],
    tips: [sau43CommonTip],
  };
  koItems['KCM-SAU-005'] = {
    ingredients_amount: splitIngredientList(sau43Rows[1][1]),
    uses: sau43Rows[1][2],
    tips: [sau43CommonTip],
  };
  koItems['KCM-SAU-006'] = {
    ingredients_amount: splitIngredientList(sau43Rows[2][1]),
    spec: '고기 500g',
    uses: sau43Rows[2][2],
    tips: [sau43CommonTip],
  };
  const manneungBody = getLinesRange(lines, lManneung, lManneung);
  koItems['KCM-SAU-007'] = {
    ingredients_amount: [
      '다진 돼지고기 3 (종이컵 기준)',
      '간장 6 (종이컵 기준)',
      '설탕 1 (종이컵 기준)',
    ],
    uses: '두부조림·꽈리고추볶음·마늘종볶음·궁중떡볶이',
    body: manneungBody,
  };

  // 4-4 무침양념 (4행: KCM-SAU-008~011)
  const l44Lead = l44 + 2;
  const l44Tips = findLine('- 생채는 고춧가루로');
  const sau44Lead = getLinesRange(lines, l44Lead, l44Lead);
  const sau44Rows = parseTableRows(getLinesRange(lines, l44Lead + 2, l44Tips - 1));
  const sau44TipsList = parseBullets(getLinesRange(lines, l44Tips, l45 - 1));
  koItems['KCM-SAU-008'] = {
    ingredients_amount: splitIngredientList(sau44Rows[0][1]),
    spec: '주재료 300g 기준',
    uses: sau44Rows[0][2],
    tips: [sau44Lead, sau44TipsList[1]],
  };
  koItems['KCM-SAU-009'] = {
    ingredients_amount: splitIngredientList(sau44Rows[1][1]),
    spec: '주재료 300g 기준',
    uses: sau44Rows[1][2],
    tips: [sau44Lead, sau44TipsList[1]],
  };
  koItems['KCM-SAU-010'] = {
    ingredients_amount: splitIngredientList(sau44Rows[2][1]),
    spec: '주재료 300g 기준',
    uses: sau44Rows[2][2],
    tips: [sau44Lead],
  };
  koItems['KCM-SAU-011'] = {
    ingredients_amount: splitIngredientList(sau44Rows[3][1]),
    spec: '주재료 300g 기준',
    uses: sau44Rows[3][2],
    tips: [sau44Lead, sau44TipsList[0]],
  };

  // 4-5 겉절이·김치 양념 (2행: KCM-SAU-012~013)
  const l45Note = findLine('찹쌀풀은 물 1컵에');
  const sau45Rows = parseTableRows(getLinesRange(lines, l45 + 2, l45Note - 1));
  const sau45Tip = getLinesRange(lines, l45Note, l45Note);
  koItems['KCM-SAU-012'] = {
    ingredients_amount: splitIngredientList(sau45Rows[0][1]),
    spec: sau45Rows[0][2],
  };
  koItems['KCM-SAU-013'] = {
    ingredients_amount: splitIngredientList(sau45Rows[1][1]),
    spec: sau45Rows[1][2],
    tips: [sau45Tip],
  };

  // 4-6 찍어 먹는 양념장 (6행: KCM-SAU-014~019)
  const lGyeoja = findLine('**겨자 발효법**');
  const lYakgo = findLine('**약고추장 만드는 법**');
  const sau46Rows = parseTableRows(getLinesRange(lines, l46 + 2, lGyeoja - 1));
  const gyeojaText = getLinesRange(lines, lGyeoja, lGyeoja);
  const yakgoText = getLinesRange(lines, lYakgo, lYakgo);
  koItems['KCM-SAU-014'] = {
    ingredients_amount: splitIngredientList(sau46Rows[0][1]),
    uses: sau46Rows[0][2],
  };
  koItems['KCM-SAU-015'] = {
    ingredients_amount: splitIngredientList(sau46Rows[1][1]),
    uses: sau46Rows[1][2],
  };
  koItems['KCM-SAU-016'] = {
    ingredients_amount: splitIngredientList(sau46Rows[2][1]),
    spec: '고추장 2 : 식초 2 : 설탕 1 (취향에 따라 1:1:1)',
    uses: sau46Rows[2][2],
  };
  koItems['KCM-SAU-017'] = {
    ingredients_amount: splitIngredientList(sau46Rows[3][1]),
    uses: sau46Rows[3][2],
    body: gyeojaText,
  };
  koItems['KCM-SAU-018'] = {
    ingredients_amount: splitIngredientList(sau46Rows[4][1]),
    uses: sau46Rows[4][2],
  };
  koItems['KCM-SAU-019'] = {
    ingredients_amount: splitIngredientList(sau46Rows[5][1]),
    uses: sau46Rows[5][2],
    body: yakgoText,
  };

  // --- GAR 2 (5-1) ---
  const lJidan = findLine('**달걀지단(황백지단)**');
  const lSilkkae = findLine('**실깨(거피한 흰깨)**');
  const lObang = findLine('그 밖에 실고추');
  koItems['KCM-GAR-001'] = {
    method: parseNumberedSteps(getLinesRange(lines, lJidan + 1, lSilkkae - 1)),
  };
  koItems['KCM-GAR-002'] = {
    method: parseNumberedSteps(getLinesRange(lines, lSilkkae + 1, lObang - 1)),
  };

  // --- Load 34 ko descriptions verbatim by ID (never touch 21 KCM-CUT-* descriptions) ---
  if (fs.existsSync(DESC_MD_PATH)) {
    const descMd = fs.readFileSync(DESC_MD_PATH, 'utf-8').replace(/\r\n/g, '\n');
    const descRows = parseTableRows(descMd);
    let applied = 0;
    for (const [id, , descText] of descRows) {
      if (!id || id.startsWith('KCM-CUT-')) continue;
      if (!koItems[id]) throw new Error(`알 수 없는 description ID: ${id}`);
      koItems[id].description = descText;
      applied++;
    }
    console.log(`basic-cooking_description_ko.md 로드 완료: ${applied}건 적용`);
  }

  // Verify 0 empty item descriptions
  const emptyDescIds = ITEMS.filter((it) => !(koItems[it.id]?.description || '').trim()).map((it) => it.id);
  console.log(`항목 description 검증: 전체 ${ITEMS.length}개 중 채워짐 ${ITEMS.length - emptyDescIds.length}개, 빈 값 ${emptyDescIds.length}개`);
  if (emptyDescIds.length > 0) {
    console.warn('빈 description ID:', emptyDescIds.join(', '));
  }

  // === WRITE WORKBOOK (11 SHEETS) ===
  const wb = new ExcelJS.Workbook();
  const pubStr = PUBLISH_FLAG ? 'TRUE' : 'FALSE';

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
      is_published: pubStr,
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
    { header: 'related_ingredients', key: 'related_ingredients', width: 40 },
    { header: 'related_methods', key: 'related_methods', width: 32 },
    { header: 'image_file', key: 'image_file', width: 22 },
    { header: 'refs', key: 'refs', width: 28 },
    { header: 'web_refs', key: 'web_refs', width: 52 },
    { header: 'is_published', key: 'is_published', width: 14 },
  ];
  for (const item of ITEMS) {
    metaSheet.addRow({
      id: item.id,
      slug: item.slug,
      section: item.section,
      group: item.group,
      order: item.order,
      related_ingredients: item.related_ingredients.join(','),
      related_methods: item.related_methods.join(','),
      image_file: '',
      refs: '', // Inherits section's KBC 20 refs
      web_refs: (ITEM_WEB_REFS[item.id] || []).join('\n'),
      is_published: pubStr,
    });
  }

  // 3. 8 language sheets
  for (const lang of LANGS) {
    const lSheet = wb.addWorksheet(lang);
    lSheet.columns = [
      { header: 'id', key: 'id', width: 16 },
      { header: 'name', key: 'name', width: 30 },
      { header: 'aka', key: 'aka', width: 42 },
      { header: 'description', key: 'description', width: 46 },
      { header: 'method', key: 'method', width: 52 },
      { header: 'ingredients_amount', key: 'ingredients_amount', width: 40 },
      { header: 'spec', key: 'spec', width: 30 },
      { header: 'target', key: 'target', width: 30 },
      { header: 'uses', key: 'uses', width: 36 },
      { header: 'tips', key: 'tips', width: 46 },
      { header: 'body', key: 'body', width: 64 },
    ];

    for (const s of SECTIONS) {
      const koSec = sectionKo[s.section_id];
      lSheet.addRow({
        id: s.section_id,
        name: SECTION_NAMES[s.section_id][lang] || '',
        aka: '',
        description: lang === 'ko' ? koSec.description : '',
        method: '',
        ingredients_amount: '',
        spec: '',
        target: '',
        uses: '',
        tips: lang === 'ko' ? koSec.tips : '',
        body: lang === 'ko' ? koSec.body : '',
      });
    }

    for (const item of ITEMS) {
      const c = koItems[item.id] || {};
      const akaText = `${item.aka[0]}\n${item.aka[1]}`;
      lSheet.addRow({
        id: item.id,
        name: lang === 'ko' ? item.koName : '',
        aka: lang === 'ko' || lang === 'en' ? akaText : '',
        description: lang === 'ko' ? (c.description || '') : '',
        method: lang === 'ko' ? (c.method || []).join('\n') : '',
        ingredients_amount: lang === 'ko' ? (c.ingredients_amount || []).join('\n') : '',
        spec: lang === 'ko' ? (c.spec || '') : '',
        target: lang === 'ko' ? (c.target || '') : '',
        uses: lang === 'ko' ? (c.uses || '') : '',
        tips: lang === 'ko' ? (c.tips || []).join('\n') : '',
        body: lang === 'ko' ? (c.body || '') : '',
      });
    }
  }

  // 4. _tables
  const tblSheet = wb.addWorksheet('_tables');
  tblSheet.columns = [
    { header: 'table_id', key: 'table_id', width: 18 },
    { header: 'section', key: 'section', width: 15 },
    { header: 'locale', key: 'locale', width: 8 },
    { header: 'placement', key: 'placement', width: 12 },
    { header: 'order', key: 'order', width: 8 },
    { header: 'title', key: 'title', width: 34 },
    { header: 'markdown', key: 'markdown', width: 90 },
  ];
  for (const t of tables) {
    tblSheet.addRow(t);
  }

  await wb.xlsx.writeFile(OUT_XLSX_PATH);
  console.log(`basic-cooking.xlsx 콘텐츠 입력 완료: 섹션 ${SECTIONS.length}, 항목 ${ITEMS.length}, 표 ${tables.length}`);
}

populate().catch((err) => {
  console.error(err);
  process.exit(1);
});
