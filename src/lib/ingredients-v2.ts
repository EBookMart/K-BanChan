import ingredientsData from "../../data/generated/ingredients.json";
import ingredientsLinkedData from "../../data/generated/ingredients_linked.json";
import backRefsData from "../../data/generated/back_references.json";
import type { Locale } from "../types/banchan-v2";
import type {
  Ingredient,
  IngredientSection,
  ObangsaekColor,
} from "../types/ingredients-v2";

const ingredients = ingredientsData as unknown as Ingredient[];

export interface LocalizedIngredient
  extends Omit<Ingredient, "translations" | "availableLocales"> {
  name: string;
  alt_names: string[];
  description: string;
  summary: string;
  prep_method: string;
  storage_method: string;
  season: string;
  keywords: string[];
}

export interface DishBackReference {
  id?: string;
  title: string;
  url: string;
  type: string;
  dishCategory?: "banchan" | "main_dish" | "dessert" | string;
  section?: string;
}

const SECTION_LABELS: Record<IngredientSection, Record<Locale, string>> = {
  main: {
    ko: "주재료",
    en: "Main Ingredients",
    ja: "主材料",
    zh: "主料",
    es: "Ingredientes principales",
    fr: "Ingrédients principaux",
    ar: "المكونات الرئيسية",
    ru: "Основные ингредиенты",
  },
  seasoning: {
    ko: "양념",
    en: "Seasonings & Condiments",
    ja: "薬味・調味料",
    zh: "调料",
    es: "Condimentos",
    fr: "Assaisonnements",
    ar: "التوابل والمنكهات",
    ru: "Приправы и соусы",
  },
  garnish: {
    ko: "고명",
    en: "Garnishes (Obangsaek)",
    ja: "飾り（五方色の薬味）",
    zh: "点缀配菜（五方色）",
    es: "Guarniciones (Obangsaek)",
    fr: "Garnitures (Obangsaek)",
    ar: "التزيين (الألوان الخمسة)",
    ru: "Украшения (Обансэк)",
  },
};

const SECTION_DESCRIPTIONS: Record<IngredientSection, Record<Locale, string>> = {
  main: {
    ko: "곡류, 채소류, 과실류, 육류, 알류, 어패류 등 한식 반찬과 요리의 바탕을 이루는 핵심 재료입니다.",
    en: "Core ingredients forming the foundation of Korean dishes: grains, vegetables, fruits, meats, eggs, and seafood.",
    ja: "穀類、野菜類、果物類、肉類、卵類、魚介類など韓国料理の土台となる基本食材です。",
    zh: "谷类、蔬菜类、果品类、肉类、蛋类、海鲜类等构成韩食料理基础的核心食材。",
    es: "Ingredientes esenciales que forman la base de la cocina coreana: cereales, verduras, frutas, carnes, huevos y mariscos.",
    fr: "Ingrédients de base de la cuisine coréenne : céréales, légumes, fruits, viandes, œufs et produits de la mer.",
    ar: "المكونات الأساسية التي تشكل قاعدة الأطباق الكورية من الحبوب والخضروات والفواكه واللحوم والبيض والمأكولات البحرية.",
    ru: "Базовые ингредиенты корейской кухни: злаки, овощи, фрукты, мясо, яйца и морепродукты.",
  },
  seasoning: {
    ko: "소금과 장류, 향신채, 기름, 당류 및 가공식재료 등 한식 고유의 맛과 발효 풍미를 완성하는 양념 체계입니다.",
    en: "Fermented pastes, aromatics, oils, sweeteners, and processed pantry staples that define Korean flavor.",
    ja: "塩や醤類、香味野菜、油、甘味料、加工食材など韓国料理の風味を完成させる調味料体系です。",
    zh: "盐、酱类、香辛菜、食用油、糖类及加工食材等决定韩食风味的调味体系。",
    es: "Pastas fermentadas, aromáticos, aceites, endulzantes e ingredientes procesados que definen el sabor coreano.",
    fr: "Pâtes fermentées, aromates, huiles, sucres et ingrédients transformés qui signent la saveur coréenne.",
    ar: "الصلصات المخمرة والتوابل والزيوت والمحليات والمكونات المصنعة التي تمنح المطبخ الكوري نكهته.",
    ru: "Ферментированные пасты, специи, масла, подсластители и базовые продукты, создающие вкус корейских блюд.",
  },
  garnish: {
    ko: "청(녹)·적(홍)·황·백·흑 오방색의 조화를 음식 위에 올려 시각적 아름다움과 음양오행의 균형을 담는 고명입니다. 요즘에는 전통 고명 말고도 대파 흰 부분을 가늘게 채 썬 파채, 파슬리, 아보카도처럼 가까이 있는 재료로 색을 맞추기도 합니다. 색의 어울림과 맛의 균형이라는 고명의 원리만 지키면 재료는 자유롭게 골라도 좋습니다.",
    en: "Traditional Korean garnishes classified by Obangsaek (five cardinal colors) to bring harmony, nutrition, and visual beauty.",
    ja: "青（緑）・赤（紅）・黄・白・黒の五方色の調和を料理に添え、美しさと陰陽五行の均衡を表す飾り（薬味）です。",
    zh: "将青（绿）、红、黄、白、黑五方色之和谐呈现在菜肴之上，兼具视觉美感与五行平衡的点缀食材。",
    es: "Guarniciones tradicionales clasificadas según Obangsaek (cinco colores cardinales) para aportar equilibrio y estética.",
    fr: "Garnitures traditionnelles classées selon l'Obangsaek (cinq couleurs cardinales) pour l'harmonie visuelle et nutritionnelle.",
    ar: "مكونات التزيين التقليدية المصنفة وفق الألوان الخمسة (أوبانغ سيك) لتحقيق التناغم والجمال.",
    ru: "Традиционные украшения, классифицированные по пяти цветам Обансэк для визуальной и вкусовой гармонии.",
  },
};

const CATEGORY_LABELS: Record<string, Record<Locale, string>> = {
  "곡류": {
    ko: "곡류", en: "Grains & Legumes", ja: "穀類", zh: "谷类",
    es: "Cereales y legumbres", fr: "Céréales et légumineuses", ar: "الحبوب والبقوليات", ru: "Злаки и бобовые"
  },
  "채소류": {
    ko: "채소류", en: "Vegetables & Mushrooms", ja: "野菜・きのこ類", zh: "蔬菜与菌菇类",
    es: "Verduras y setas", fr: "Légumes et champignons", ar: "الخضروات والفطر", ru: "Овощи и грибы"
  },
  "과실류": {
    ko: "과실류", en: "Fruits", ja: "果物類", zh: "果品类",
    es: "Frutas", fr: "Fruits", ar: "الفواكه", ru: "Фрукты и плоды"
  },
  "육류": {
    ko: "육류", en: "Meats", ja: "肉類", zh: "肉类",
    es: "Carnes", fr: "Viandes", ar: "اللحوم", ru: "Мясо"
  },
  "알류": {
    ko: "알류", en: "Eggs", ja: "卵類", zh: "蛋类",
    es: "Huevos", fr: "Œufs", ar: "البيض", ru: "Яйца"
  },
  "어패류": {
    ko: "어패류", en: "Seafood & Seaweed", ja: "魚介・海藻類", zh: "鱼介与海藻类",
    es: "Pescados, mariscos y algas", fr: "Poissons, fruits de mer et algues", ar: "المأكولات البحرية والأعشاب", ru: "Морепродукты и водоросли"
  },
  "기초 조미료": {
    ko: "기초 조미료", en: "Basic Seasonings", ja: "基本調味料", zh: "基础调料",
    es: "Condimentos básicos", fr: "Condiments de base", ar: "التوابل الأساسية", ru: "Базовые приправы"
  },
  "발효식재료": {
    ko: "발효식재료", en: "", ja: "", zh: "",
    es: "", fr: "", ar: "", ru: ""
  },
  "장류": {
    ko: "장류", en: "Fermented Pastes & Soy Sauce (Jang)", ja: "醤類（ジャン）", zh: "酱类",
    es: "Pastas fermentadas (Jang)", fr: "Pâtes fermentées (Jang)", ar: "الصلصات المخمرة (جانغ)", ru: "Ферментированные пасты (Чан)"
  },
  "향신채·향신료": {
    ko: "향신채·향신료", en: "Aromatics & Spices", ja: "香味野菜・香辛料", zh: "香辛菜与香料",
    es: "Aromáticos y especias", fr: "Aromates et épices", ar: "الأعشاب والتوابل العطرية", ru: "Пряные овощи и специи"
  },
  "식용유": {
    ko: "식용유", en: "Culinary Oils", ja: "食用油", zh: "食用油",
    es: "Aceites culinarios", fr: "Huiles culinaires", ar: "زيوت الطهي", ru: "Растительные масла"
  },
  "당류": {
    ko: "당류", en: "Sweeteners", ja: "糖類", zh: "糖类",
    es: "Endulzantes", fr: "Sucres et sirops", ar: "المحليات", ru: "Подсластители"
  },
  "가공식재료": {
    ko: "가공식재료", en: "Processed Ingredients", ja: "加工食材", zh: "加工食材",
    es: "Ingredientes procesados", fr: "Ingrédients transformés", ar: "المكونات المصنعة", ru: "Переработанные продукты"
  },
  "물": {
    ko: "물", en: "Water", ja: "", zh: "",
    es: "", fr: "", ar: "", ru: ""
  },
  "오방색 고명": {
    ko: "오방색 고명", en: "Obangsaek Garnishes", ja: "五方色飾り", zh: "五方色点缀",
    es: "Guarniciones Obangsaek", fr: "Garnitures Obangsaek", ar: "تزيين الألوان الخمسة", ru: "Украшения Обансэк"
  },
};

export const SUBCATEGORY_ORDER: readonly string[] = [
  "어류",
  "패류·갑각류",
  "연체류·기타",
  "해조류",
  "장류",
  "젓갈류",
];

const SUBCATEGORY_LABELS: Record<string, Record<Locale, string>> = {
  "어류": {
    ko: "어류", en: "Fish", ja: "魚類", zh: "鱼类",
    es: "Pescados", fr: "Poissons", ar: "الأسماك", ru: "Рыба"
  },
  "패류·갑각류": {
    ko: "패류·갑각류", en: "Shellfish & Crustaceans", ja: "貝類・甲殻類", zh: "贝类与甲壳类",
    es: "Mariscos y crustáceos", fr: "Coquillages et crustacés", ar: "المحار والقشريات", ru: "Моллюски и ракообразные"
  },
  "연체류·기타": {
    ko: "연체류·기타", en: "Mollusks & Others", ja: "", zh: "",
    es: "", fr: "", ar: "", ru: ""
  },
  "패류": {
    ko: "패류", en: "Shellfish", ja: "貝類", zh: "贝类",
    es: "Moluscos", fr: "Coquillages", ar: "المحار والرخويات", ru: "Моллюски"
  },
  "갑각류": {
    ko: "갑각류", en: "Crustaceans", ja: "甲殻類", zh: "甲壳类",
    es: "Crustáceos", fr: "Crustacés", ar: "القشريات", ru: "Ракообразные"
  },
  "해조류": {
    ko: "해조류", en: "Seaweeds", ja: "海藻類", zh: "海藻类",
    es: "Algas marinas", fr: "Algues", ar: "الأعشاب البحرية", ru: "Морские водоросли"
  },
  "장류": {
    ko: "장류", en: "", ja: "", zh: "",
    es: "", fr: "", ar: "", ru: ""
  },
  "젓갈류": {
    ko: "젓갈류", en: "", ja: "", zh: "",
    es: "", fr: "", ar: "", ru: ""
  },
};

export interface ObangsaekMeta {
  color: ObangsaekColor;
  labels: Record<Locale, string>;
  hanja: string;
  badgeClass: string;
  borderClass: string;
  dotClass: string;
}

export const OBANGSAEK_LIST: ObangsaekMeta[] = [
  {
    color: "red",
    hanja: "赤",
    labels: {
      ko: "홍 (붉은색)", en: "Red (Jeok)", ja: "紅（赤）", zh: "红（赤）",
      es: "Rojo (Jeok)", fr: "Rouge (Jeok)", ar: "الأحمر", ru: "Красный (Чок)"
    },
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/40",
    borderClass: "border-rose-500/30 hover:border-rose-400/60",
    dotClass: "bg-rose-500",
  },
  {
    color: "green",
    hanja: "靑",
    labels: {
      ko: "녹 (푸른색)", en: "Green / Blue (Cheong)", ja: "緑（青）", zh: "绿（青）",
      es: "Verde (Cheong)", fr: "Vert (Cheong)", ar: "الأخضر", ru: "Зелёный (Чхон)"
    },
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    borderClass: "border-emerald-500/30 hover:border-emerald-400/60",
    dotClass: "bg-emerald-500",
  },
  {
    color: "yellow",
    hanja: "黃",
    labels: {
      ko: "황 (노란색)", en: "Yellow (Hwang)", ja: "黄", zh: "黄",
      es: "Amarillo (Hwang)", fr: "Jaune (Hwang)", ar: "الأصفر", ru: "Жёлтый (Хван)"
    },
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    borderClass: "border-amber-500/30 hover:border-amber-400/60",
    dotClass: "bg-amber-400",
  },
  {
    color: "white",
    hanja: "白",
    labels: {
      ko: "백 (흰색)", en: "White (Baek)", ja: "白", zh: "白",
      es: "Blanco (Baek)", fr: "Blanc (Baek)", ar: "الأبيض", ru: "Белый (Пэк)"
    },
    badgeClass: "bg-slate-200/15 text-slate-100 border-slate-300/40",
    borderClass: "border-slate-300/30 hover:border-slate-200/60",
    dotClass: "bg-slate-100",
  },
  {
    color: "black",
    hanja: "黑",
    labels: {
      ko: "흑 (검은색)", en: "Black (Heuk)", ja: "黒", zh: "黑",
      es: "Negro (Heuk)", fr: "Noir (Heuk)", ar: "الأسود", ru: "Чёрный (Хык)"
    },
    badgeClass: "bg-zinc-700/40 text-zinc-200 border-zinc-500/50",
    borderClass: "border-zinc-600/50 hover:border-zinc-400/70",
    dotClass: "bg-zinc-900 ring-1 ring-zinc-400",
  },
];

function localizeIngredient(item: Ingredient, locale: Locale): LocalizedIngredient {
  const trans = item.translations[locale] || item.translations["en"] || item.translations["ko"] || { name: item.slug };
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { translations: _t, availableLocales: _a, ...rest } = item;
  return {
    ...rest,
    name: trans.name || item.slug,
    alt_names: trans.alt_names || [],
    description: trans.description || "",
    summary: trans.summary || "",
    prep_method: trans.prep_method || "",
    storage_method: trans.storage_method || "",
    season: trans.season || "",
    keywords: trans.keywords || [],
  };
}

export function isValidSection(section: string): section is IngredientSection {
  return section === "main" || section === "seasoning" || section === "garnish";
}

export function getAllIngredients(
  locale: Locale,
  options?: { publishedOnly?: boolean }
): LocalizedIngredient[] {
  const publishedOnly = options?.publishedOnly ?? false;
  return ingredients
    .filter((item) => {
      if (!item.availableLocales.includes(locale)) return false;
      if (publishedOnly) return item.is_published === true;
      return true;
    })
    .map((item) => localizeIngredient(item, locale));
}

export function getIngredientsBySection(
  section: IngredientSection,
  locale: Locale,
  options?: { publishedOnly?: boolean }
): LocalizedIngredient[] {
  const all = getAllIngredients(locale, options);
  if (section === "garnish") {
    return all.filter((item) => item.section === "garnish" || Boolean(item.obangsaek));
  }
  return all.filter((item) => item.section === section);
}

export function getGarnishIngredientsByColor(
  locale: Locale
): { meta: ObangsaekMeta; items: LocalizedIngredient[] }[] {
  const garnishItems = getIngredientsBySection("garnish", locale);
  return OBANGSAEK_LIST.map((meta) => ({
    meta,
    items: garnishItems.filter((item) => item.obangsaek === meta.color),
  }));
}

export function getIngredientBySlug(
  slug: string,
  locale: Locale,
  section?: IngredientSection
): LocalizedIngredient | undefined {
  const found = ingredients.find((item) => {
    if (item.slug !== slug) return false;
    if (section && item.section !== section) return false;
    return item.availableLocales.includes(locale);
  });
  return found ? localizeIngredient(found, locale) : undefined;
}

export function getIngredientStaticParams(): { section: IngredientSection; slug: string }[] {
  return ingredients.map((item) => ({
    section: item.section,
    slug: item.slug,
  }));
}

export function getSectionLabel(section: IngredientSection, locale: Locale): string {
  return SECTION_LABELS[section]?.[locale] || SECTION_LABELS[section]?.en || section;
}

export function getSectionDescription(section: IngredientSection, locale: Locale): string {
  return SECTION_DESCRIPTIONS[section]?.[locale] || SECTION_DESCRIPTIONS[section]?.en || "";
}

export function getCategoryLabel(categoryKo: string, locale: Locale): string {
  return CATEGORY_LABELS[categoryKo]?.[locale] || categoryKo;
}

export function getSubcategoryLabel(subcategoryKo: string, locale: Locale): string {
  if (!subcategoryKo) return "";
  return SUBCATEGORY_LABELS[subcategoryKo]?.[locale] || subcategoryKo;
}

export function getObangsaekMeta(color: string | undefined): ObangsaekMeta | undefined {
  if (!color) return undefined;
  return OBANGSAEK_LIST.find((m) => m.color === color);
}

export function getIngredientPath(item: Pick<Ingredient, "section" | "slug">): string {
  return `/ingredients/${item.section}/${item.slug}`;
}

export function getDishesUsingIngredient(slug: string, locale: Locale): DishBackReference[] {
  const map = backRefsData as unknown as Record<string, DishBackReference[]>;
  const entries = map[slug] || map[`ing:${slug}`] || [];
  return entries.filter(
    (ref) =>
      ref.url.startsWith(`/${locale}/`) &&
      (ref.type === "dish" || ref.type === "banchan")
  );
}

export function getCookingMethodsUsingIngredient(
  slug: string,
  locale: Locale
): DishBackReference[] {
  const map = backRefsData as unknown as Record<string, DishBackReference[]>;
  const entries = map[slug] || map[`ing:${slug}`] || [];
  return entries.filter(
    (ref) =>
      ref.url.startsWith(`/${locale}/`) && ref.type === "cooking_method"
  );
}

export function getStoriesUsingIngredient(
  slug: string,
  locale: Locale
): DishBackReference[] {
  const map = backRefsData as unknown as Record<string, DishBackReference[]>;
  const entries = map[slug] || map[`ing:${slug}`] || [];
  return entries.filter(
    (ref) => ref.url.startsWith(`/${locale}/`) && ref.type === "story"
  );
}

export function getIngredientBySlugAnySection(
  slug: string,
  locale: Locale,
  options?: { publishedOnly?: boolean }
): LocalizedIngredient | undefined {
  const publishedOnly = options?.publishedOnly ?? false;
  const found = ingredients.find((item) => {
    if (item.slug !== slug) return false;
    if (publishedOnly && item.is_published !== true) return false;
    return item.availableLocales.includes(locale);
  });
  return found ? localizeIngredient(found, locale) : undefined;
}

export function getLinkedIngredientSummary(
  slug: string,
  locale: Locale,
  fallback: string
): string {
  const map = ingredientsLinkedData as unknown as Record<string, Record<string, string>>;
  return map[slug]?.[locale] || fallback;
}
