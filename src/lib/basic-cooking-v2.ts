import basicCookingData from "../../data/generated/basic-cooking_linked.json";
import type { Locale } from "@/types/banchan-v2";
import type {
  BasicCookingDataset,
  BasicCookingGroup,
  BasicCookingItem,
  BasicCookingSection,
  BasicCookingSectionId,
  BasicCookingSectionOrHub,
  BasicCookingTable,
  BasicCookingTranslation,
} from "@/types/basic-cooking-v2";

const dataset = basicCookingData as unknown as BasicCookingDataset;

export const BASIC_COOKING_SECTION_IDS: BasicCookingSectionId[] = [
  "measuring",
  "tools",
  "cutting",
  "stocks",
  "sauces",
  "garnish-prep",
];

export interface LocalizedBasicCookingSection
  extends Omit<BasicCookingSection, "translations"> {
  name: string;
  description: string;
  body: string;
  tips: string[];
  hasBody: boolean;
}

export interface LocalizedBasicCookingItem
  extends Omit<BasicCookingItem, "translations"> {
  name: string;
  koName: string;
  aka: string[];
  description: string;
  method: string[];
  ingredients_amount: string[];
  spec: string;
  target: string;
  uses: string;
  tips: string[];
  body: string;
  hasBody: boolean;
}

const SECTION_SHORT_DESCRIPTIONS: Record<
  BasicCookingSectionOrHub,
  Record<Locale, string>
> = {
  hub: {
    ko: "계량, 조리도구, 썰기, 육수 내기, 양념장, 고명 만들기까지 한식 조리의 기본 요령을 순서대로 정리합니다.",
    en: "Core Korean cooking fundamentals in sequence: measuring, kitchen tools, knife cuts, stocks, sauces, and garnishes.",
    ja: "計量、調理道具、切り方、出汁のとり方、合わせ調味料、飾りの作り方まで韓国料理の基本を体系的に紹介します。",
    zh: "按顺序整理韩食料理的基本要领：计量基础、厨房工具、刀工、熬制高汤、调味酱汁与配饰制作。",
    es: "Fundamentos esenciales de la cocina coreana: medición, utensilios, técnicas de corte, caldos, salsas y guarniciones.",
    fr: "Les bases de la cuisine coréenne dans l'ordre : mesure, ustensiles, découpe, bouillons, sauces et garnitures.",
    ar: "أساسيات الطهي الكوري بالترتيب: القياس وأدوات المطبخ وتقنيات التقطيع وتحضير المرق والصلصات ومكونات التزيين.",
    ru: "Основы корейской кулинарии по порядку: измерение, утварь, техники нарезки, бульоны, соусы и украшения.",
  },
  measuring: {
    ko: "표준 계량 단위(1컵 200mL·1큰술 15mL), 자주 쓰는 조미료 무게, 계량 요령과 단위 환산 기준입니다.",
    en: "Standard Korean measuring units (1 cup = 200mL), common seasoning weights, measuring tips, and unit conversions.",
    ja: "韓国の標準計量単位、主な調味料の重量、計量のコツと単位換算の基準です。",
    zh: "标准计量单位、常用调料重量、计量要领以及单位换算标准。",
    es: "Unidades estándar de medición coreanas, pesos de condimentos comunes y tabla de conversión.",
    fr: "Unités de mesure standard coréennes, poids des condiments courants et conversions d'unités.",
    ar: "وحدات القياس الكورية القياسية وأوزان التوابل الشائعة وإرشادات القياس وتحويل الوحدات.",
    ru: "Стандартные корейские меры объёма и веса, советы по измерению и таблица перевода единиц.",
  },
  tools: {
    ko: "칼, 도마, 행주, 가열 조리도구 및 보조 도구의 선택·관리법과 처음 갖추는 기본 세트입니다.",
    en: "Selecting and caring for knives, cutting boards, kitchen cloths, cookware, and essential beginner tools.",
    ja: "包丁、まな板、ふきん、加熱調理器具や補助道具の選び方と手入れ方法です。",
    zh: "刀具、砧板、抹布、加热炊具及其他辅助工具的挑选、保养与入门套装。",
    es: "Selección y cuidado de cuchillos, tablas de cortar, paños de cocina y utensilios de cocción.",
    fr: "Choix et entretien des couteaux, planches à découper, torchons et ustensiles de cuisson.",
    ar: "اختيار السكاكين وألواح التقطيع ومناشف المطبخ وأدوات الطهي والعناية بها.",
    ru: "Выбор и уход за ножами, разделочными досками, кухонными полотенцами и посудой.",
  },
  cutting: {
    ko: "칼질의 기본 동작, 한식 기본 썰기 16종, 모양내기 썰기 5종과 실전 요령입니다.",
    en: "Basic knife motions, 16 foundational Korean knife cuts, 5 decorative cuts, and practical tips.",
    ja: "包丁の基本動作、基本の切り方16種、飾り切り5種と実践のコツです。",
    zh: "基本运刀动作、16种基础刀工、5种花样切法与实战技巧。",
    es: "Movimientos básicos del cuchillo, 16 cortes fundamentales y 5 cortes decorativos.",
    fr: "Gestes de base au couteau, 16 découpes fondamentales et 5 découpes décoratives.",
    ar: "حركات السكين الأساسية و16 طريقة تقطيع أساسية و5 طرق تقطيع تزيينية.",
    ru: "Базовые движения ножом, 16 основных и 5 декоративных техник нарезки.",
  },
  stocks: {
    ko: "멸치다시마, 소고기, 사골, 닭, 채수, 조개, 황태, 만능 육수 8종의 기본 원칙과 활용법입니다.",
    en: "Core principles and recipes for 8 essential Korean stocks including anchovy-kelp, beef, bone, chicken, and vegetable.",
    ja: "煮干し昆布、牛肉、牛骨、鶏、野菜、貝、干しスケトウダラ、万能出汁の8種の基本と活用法です。",
    zh: "鳀鱼海带、牛肉、牛骨、鸡肉、蔬菜、贝类、明太鱼干与万能高汤等8种基础高汤做法。",
    es: "Principios básicos y preparación de 8 caldos esenciales de la cocina coreana.",
    fr: "Principes essentiels et préparation des 8 bouillons fondamentaux de la cuisine coréenne.",
    ar: "المبادئ الأساسية وطرق تحضير 8 أنواع رئيسية من المرق الكوري.",
    ru: "Основные правила и рецепты 8 базовых бульонов корейской кухни.",
  },
  sauces: {
    ko: "재움·조림·무침·겉절이·김치·찍어 먹는 양념장까지 한식 핵심 양념장 19종의 비율과 요령입니다.",
    en: "Ratios and techniques for 19 foundational Korean marinades, braising sauces, dressings, kimchi pastes, and dipping sauces.",
    ja: "漬け込み・煮物・和え物・キムチ・つけだれなど韓国料理の基本合わせ調味料19種の配合とコツです。",
    zh: "腌渍、炖煮、凉拌、泡菜与蘸料等19种韩食核心调味酱汁的配比与要领。",
    es: "Proporciones y técnicas para 19 salsas, marinadas y pastas de condimento coreanas.",
    fr: "Proportions et techniques pour 19 marinades, sauces mijotées, assaisonnements et sauces d'accompagnement.",
    ar: "النسب الأساسية وطرق إعداد 19 نوعاً من الصلصات والتتبيلات ومعاجين المطبخ الكوري.",
    ru: "Пропорции и способы приготовления 19 базовых маринадов, соусов и приправных паст.",
  },
  "garnish-prep": {
    ko: "황백지단(달걀지단)과 실깨 만들기, 그리고 오방색 고명으로 상차림을 완성하는 요령입니다.",
    en: "Preparing egg garnishes (jidan) and hulled sesame seeds, and completing Korean dishes with Obangsaek colors.",
    ja: "錦糸卵（チダン）や皮むき白ごまの作り方、五方色の飾りで仕上げるコツです。",
    zh: "鸡蛋丝（蛋皮）与去皮白芝麻的制作方法，以及运用五方色配饰点缀菜肴的要领。",
    es: "Preparación de tiras de huevo (jidan), sésamo pelado y guarniciones de cinco colores Obangsaek.",
    fr: "Préparation des lanières d'œuf (jidan), du sésame décortiqué et des garnitures aux cinq couleurs Obangsaek.",
    ar: "تحضير شرائط البيض (جيدان) والسمسم المقشور وتنسيق مكونات التزيين بالألوان الخمسة.",
    ru: "Приготовление яичного гарнира (чидан), очищенного кунжута и украшений Обансэк.",
  },
};

const GROUP_LABELS: Record<Exclude<BasicCookingGroup, "">, Record<Locale, string>> = {
  basic: {
    ko: "기본 썰기",
    en: "Basic Cuts",
    ja: "基本の切り方",
    zh: "基础刀工",
    es: "Cortes básicos",
    fr: "Découpes de base",
    ar: "التقطيع الأساسي",
    ru: "Базовая нарезка",
  },
  decorative: {
    ko: "모양내기 썰기",
    en: "Decorative Cuts",
    ja: "飾り切り",
    zh: "花样切法",
    es: "Cortes decorativos",
    fr: "Découpes décoratives",
    ar: "التقطيع التزييني",
    ru: "Фигурная нарезка",
  },
  marinade: {
    ko: "재움 양념장",
    en: "Marinades",
    ja: "漬け込みだれ",
    zh: "腌渍酱料",
    es: "Marinadas",
    fr: "Marinades",
    ar: "تتبيلات النقع",
    ru: "Маринады",
  },
  braising: {
    ko: "조림장",
    en: "Braising Sauces",
    ja: "煮物だれ",
    zh: "炖煮酱汁",
    es: "Salsas para guisar",
    fr: "Sauces pour braiser",
    ar: "صلصات الطهي البطيء",
    ru: "Соусы для тушения",
  },
  seasoning: {
    ko: "무침양념",
    en: "Seasoning Dressings",
    ja: "和え物だれ",
    zh: "凉拌调料",
    es: "Aderezos para mezclar",
    fr: "Assaisonnements pour salades",
    ar: "تتبيلات السلطات والخضار",
    ru: "Заправки для салатов и намуль",
  },
  kimchi: {
    ko: "겉절이·김치 양념",
    en: "Kimchi & Geotjeori Pastes",
    ja: "キムチ・浅漬けヤンニョム",
    zh: "泡菜与凉拌菜调料",
    es: "Pastas para kimchi",
    fr: "Pâtes à kimchi",
    ar: "خلطات الكيمتشي",
    ru: "Заправки для кимчи",
  },
  dipping: {
    ko: "찍어 먹는 양념장",
    en: "Dipping Sauces",
    ja: "つけだれ",
    zh: "蘸料酱汁",
    es: "Salsas para mojar",
    fr: "Sauces à tremper",
    ar: "صلصات التغميس",
    ru: "Соусы для макания",
  },
};

export function isValidBasicCookingSection(
  section: string
): section is BasicCookingSectionId {
  return (BASIC_COOKING_SECTION_IDS as string[]).includes(section);
}

function emptyTranslation(): BasicCookingTranslation {
  return {
    name: "",
    aka: [],
    description: "",
    method: [],
    ingredients_amount: [],
    spec: "",
    target: "",
    uses: "",
    tips: [],
    body: "",
  };
}

function localizeSection(
  sec: BasicCookingSection,
  locale: Locale
): LocalizedBasicCookingSection {
  const tr = sec.translations[locale] || emptyTranslation();
  const fallbackEn = sec.translations.en || sec.translations.ko || emptyTranslation();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { translations: _t, ...rest } = sec;
  return {
    ...rest,
    name: tr.name || fallbackEn.name || sec.section_id,
    description:
      tr.description ||
      SECTION_SHORT_DESCRIPTIONS[sec.section_id]?.[locale] ||
      SECTION_SHORT_DESCRIPTIONS[sec.section_id]?.en ||
      "",
    body: tr.body || "",
    tips: tr.tips || [],
    hasBody: sec.availableBodyLocales.includes(locale),
  };
}

function localizeItem(
  item: BasicCookingItem,
  locale: Locale
): LocalizedBasicCookingItem {
  const tr = item.translations[locale] || emptyTranslation();
  const koTr = item.translations.ko || emptyTranslation();
  const enTr = item.translations.en || emptyTranslation();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { translations: _t, ...rest } = item;
  const displayName =
    tr.name ||
    (locale !== "ko" ? enTr.name || enTr.aka?.[0] || koTr.name : koTr.name) ||
    item.slug;

  return {
    ...rest,
    name: displayName,
    koName: koTr.name || item.slug,
    aka: tr.aka?.length ? tr.aka : enTr.aka || [],
    description: tr.description || "",
    method: tr.method || [],
    ingredients_amount: tr.ingredients_amount || [],
    spec: tr.spec || "",
    target: tr.target || "",
    uses: tr.uses || "",
    tips: tr.tips || [],
    body: tr.body || "",
    hasBody: item.availableBodyLocales.includes(locale),
  };
}

export function getBasicCookingHub(locale: Locale): LocalizedBasicCookingSection {
  const found = dataset.sections.find((s) => s.section_id === "hub");
  if (!found) {
    return {
      section_id: "hub",
      slug: "hub",
      order: 0,
      refs: [],
      web_refs: [],
      is_published: false,
      availableBodyLocales: [],
      name: SECTION_SHORT_DESCRIPTIONS.hub[locale] ? "Basic Cooking Methods" : "hub",
      description: SECTION_SHORT_DESCRIPTIONS.hub[locale] || "",
      body: "",
      tips: [],
      hasBody: false,
    };
  }
  return localizeSection(found, locale);
}

export function getBasicCookingSections(
  locale: Locale
): LocalizedBasicCookingSection[] {
  return dataset.sections
    .filter((s) => s.section_id !== "hub")
    .sort((a, b) => a.order - b.order)
    .map((s) => localizeSection(s, locale));
}

export function getBasicCookingSection(
  sectionId: BasicCookingSectionOrHub,
  locale: Locale
): LocalizedBasicCookingSection | undefined {
  const found = dataset.sections.find((s) => s.section_id === sectionId);
  return found ? localizeSection(found, locale) : undefined;
}

export function getBasicCookingSectionLabel(
  sectionId: BasicCookingSectionOrHub,
  locale: Locale
): string {
  const sec = getBasicCookingSection(sectionId, locale);
  return sec?.name || sectionId;
}

export function getBasicCookingGroupLabel(
  group: BasicCookingGroup | string,
  locale: Locale
): string {
  if (!group) return "";
  const entry = GROUP_LABELS[group as Exclude<BasicCookingGroup, "">];
  return entry?.[locale] || entry?.en || group;
}

export function getAllBasicCookingItems(
  locale: Locale,
  options?: { publishedOnly?: boolean }
): LocalizedBasicCookingItem[] {
  const publishedOnly = options?.publishedOnly ?? false;
  return dataset.items
    .filter((item) => (publishedOnly ? item.is_published === true : true))
    .map((item) => localizeItem(item, locale));
}

export function getBasicCookingItemsBySection(
  section: BasicCookingSectionId,
  locale: Locale,
  options?: { publishedOnly?: boolean }
): LocalizedBasicCookingItem[] {
  const publishedOnly = options?.publishedOnly ?? false;
  return dataset.items
    .filter(
      (item) =>
        item.section === section &&
        (publishedOnly ? item.is_published === true : true)
    )
    .sort((a, b) => a.order - b.order)
    .map((item) => localizeItem(item, locale));
}

export function getBasicCookingItemBySlug(
  section: BasicCookingSectionId,
  slug: string,
  locale: Locale
): LocalizedBasicCookingItem | undefined {
  const found = dataset.items.find(
    (item) => item.section === section && item.slug === slug
  );
  return found ? localizeItem(found, locale) : undefined;
}

export function getBasicCookingItemsByRefList(
  refs: string[],
  locale: Locale
): LocalizedBasicCookingItem[] {
  const set = new Set(refs);
  return dataset.items
    .filter((item) => set.has(item.slug) || set.has(item.id))
    .map((item) => localizeItem(item, locale));
}

export function getBasicCookingTables(
  section: BasicCookingSectionOrHub,
  locale: Locale,
  placement?: "top" | "bottom"
): BasicCookingTable[] {
  return dataset.tables
    .filter(
      (t) =>
        t.section === section &&
        t.locale === locale &&
        (!placement || t.placement === placement)
    )
    .sort((a, b) => a.order - b.order);
}

export function getBasicCookingStaticParams(): {
  section: BasicCookingSectionId;
  slug: string;
}[] {
  return dataset.items.map((item) => ({
    section: item.section,
    slug: item.slug,
  }));
}
