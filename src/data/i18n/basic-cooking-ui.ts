import type { Locale } from "@/types/banchan-v2";

export interface BasicCookingUiCopy {
  allGroups: string;
  searchPlaceholder: string;
  noResults: string;
  methodLabel: string;
  ingredientsAmountLabel: string;
  specLabel: string;
  targetLabel: string;
  usesLabel: string;
  tipsLabel: string;
  relatedIngredientsLabel: string;
  relatedMethodsLabel: string;
  usedInMethodsLabel: string;
  referencesTitle: string;
  webReferencesTitle: string;
  translationPreparingTitle: string;
  translationPreparingBody: string;
  viewKoreanOriginal: string;
  sectionGuideBadge: string;
  backToHub: string;
  backToSection: string;
  garnishPrepLinkLabel: string;
}

export const BASIC_COOKING_UI_COPY: Record<Locale, BasicCookingUiCopy> = {
  ko: {
    allGroups: "전체 분류",
    searchPlaceholder: "기본 조리법 이름으로 검색...",
    noResults: "조건에 맞는 항목이 없습니다.",
    methodLabel: "방법 · 단계",
    ingredientsAmountLabel: "재료와 분량",
    specLabel: "규격 · 기준량",
    targetLabel: "대표 재료",
    usesLabel: "쓰이는 음식",
    tipsLabel: "실전 요령",
    relatedIngredientsLabel: "관련 식재료",
    relatedMethodsLabel: "관련 기본 조리법",
    usedInMethodsLabel: "이 재료를 쓰는 기본 조리법",
    referencesTitle: "참고문헌",
    webReferencesTitle: "참고 웹자료",
    translationPreparingTitle: "준비 중",
    translationPreparingBody: "본문 내용을 준비 중입니다.",
    viewKoreanOriginal: "한국어 원문 보기",
    sectionGuideBadge: "기초 안내",
    backToHub: "기본 조리법 목록으로",
    backToSection: "목록으로 돌아가기",
    garnishPrepLinkLabel: "고명 만들기 요령 보기",
  },
  en: {
    allGroups: "All Categories",
    searchPlaceholder: "Search cooking methods...",
    noResults: "No matching items found.",
    methodLabel: "Method & Steps",
    ingredientsAmountLabel: "Ingredients & Amounts",
    specLabel: "Standard Spec",
    targetLabel: "Typical Ingredients",
    usesLabel: "Common Dishes",
    tipsLabel: "Practical Tips",
    relatedIngredientsLabel: "Related Ingredients",
    relatedMethodsLabel: "Related Cooking Methods",
    usedInMethodsLabel: "Basic Cooking Methods Using This Ingredient",
    referencesTitle: "References",
    webReferencesTitle: "Web References",
    translationPreparingTitle: "Coming Soon",
    translationPreparingBody:
      "Content in this language is currently being prepared. The Korean original is available first.",
    viewKoreanOriginal: "View Korean Original",
    sectionGuideBadge: "Reference Guide",
    backToHub: "Back to Basic Cooking Methods",
    backToSection: "Back to list",
    garnishPrepLinkLabel: "How to Prepare Garnishes",
  },
  ja: {
    allGroups: "すべての分類",
    searchPlaceholder: "基本調理法を検索...",
    noResults: "該当する項目がありません。",
    methodLabel: "方法・手順",
    ingredientsAmountLabel: "材料と分量",
    specLabel: "規格・基準量",
    targetLabel: "主な材料",
    usesLabel: "使われる料理",
    tipsLabel: "実践のコツ",
    relatedIngredientsLabel: "関連食材",
    relatedMethodsLabel: "関連する基本調理法",
    usedInMethodsLabel: "この食材を使う基本調理法",
    referencesTitle: "参考文献",
    webReferencesTitle: "参考ウェブ資料",
    translationPreparingTitle: "準備中",
    translationPreparingBody:
      "この言語の本文は現在準備中です。韓国語原文を先に公開しています。",
    viewKoreanOriginal: "韓国語原文を見る",
    sectionGuideBadge: "基本ガイド",
    backToHub: "基本調理法一覧へ",
    backToSection: "一覧に戻る",
    garnishPrepLinkLabel: "飾りの作り方を見る",
  },
  zh: {
    allGroups: "全部分类",
    searchPlaceholder: "搜索基本烹饪法...",
    noResults: "未找到符合条件的项目。",
    methodLabel: "方法与步骤",
    ingredientsAmountLabel: "材料与分量",
    specLabel: "规格与基准量",
    targetLabel: "代表食材",
    usesLabel: "适用菜肴",
    tipsLabel: "实战要领",
    relatedIngredientsLabel: "相关食材",
    relatedMethodsLabel: "相关基本烹饪法",
    usedInMethodsLabel: "使用该食材的基本烹饪法",
    referencesTitle: "参考文献",
    webReferencesTitle: "参考网络资料",
    translationPreparingTitle: "准备中",
    translationPreparingBody:
      "该语言正文内容正在准备中，目前先行提供韩语原文。",
    viewKoreanOriginal: "查看韩语原文",
    sectionGuideBadge: "基础指南",
    backToHub: "返回基本烹饪法",
    backToSection: "返回列表",
    garnishPrepLinkLabel: "查看配饰制作方法",
  },
  es: {
    allGroups: "Todas las categorías",
    searchPlaceholder: "Buscar métodos de cocina...",
    noResults: "No se encontraron resultados.",
    methodLabel: "Método y pasos",
    ingredientsAmountLabel: "Ingredientes y cantidades",
    specLabel: "Medida estándar",
    targetLabel: "Ingredientes habituales",
    usesLabel: "Platos relacionados",
    tipsLabel: "Consejos prácticos",
    relatedIngredientsLabel: "Ingredientes relacionados",
    relatedMethodsLabel: "Métodos relacionados",
    usedInMethodsLabel: "Métodos básicos con este ingrediente",
    referencesTitle: "Referencias",
    webReferencesTitle: "Referencias web",
    translationPreparingTitle: "En preparación",
    translationPreparingBody:
      "El contenido en este idioma está en preparación. El texto original en coreano ya está disponible.",
    viewKoreanOriginal: "Ver original en coreano",
    sectionGuideBadge: "Guía básica",
    backToHub: "Volver a Métodos básicos de cocina",
    backToSection: "Volver a la lista",
    garnishPrepLinkLabel: "Ver preparación de guarniciones",
  },
  fr: {
    allGroups: "Toutes les catégories",
    searchPlaceholder: "Rechercher une technique...",
    noResults: "Aucun élément trouvé.",
    methodLabel: "Méthode et étapes",
    ingredientsAmountLabel: "Ingrédients et quantités",
    specLabel: "Format standard",
    targetLabel: "Ingrédients principaux",
    usesLabel: "Plats associés",
    tipsLabel: "Conseils pratiques",
    relatedIngredientsLabel: "Ingrédients associés",
    relatedMethodsLabel: "Techniques associées",
    usedInMethodsLabel: "Techniques culinaires de base avec cet ingrédient",
    referencesTitle: "Références",
    webReferencesTitle: "Ressources web",
    translationPreparingTitle: "En préparation",
    translationPreparingBody:
      "Le contenu dans cette langue est en cours de préparation. La version originale en coréen est disponible.",
    viewKoreanOriginal: "Voir l'original en coréen",
    sectionGuideBadge: "Guide de base",
    backToHub: "Retour aux Techniques culinaires de base",
    backToSection: "Retour à la liste",
    garnishPrepLinkLabel: "Voir la préparation des garnitures",
  },
  ar: {
    allGroups: "جميع الفئات",
    searchPlaceholder: "ابحث في طرق الطهي...",
    noResults: "لم يتم العثور على نتائج.",
    methodLabel: "الطريقة والخطوات",
    ingredientsAmountLabel: "المكونات والمقادير",
    specLabel: "المقاس القياسي",
    targetLabel: "المكونات الشائعة",
    usesLabel: "الأطباق المناسبة",
    tipsLabel: "نصائح عملية",
    relatedIngredientsLabel: "مكونات ذات صلة",
    relatedMethodsLabel: "طرق طهي ذات صلة",
    usedInMethodsLabel: "طرق الطهي الأساسية التي تستخدم هذا المكون",
    referencesTitle: "المراجع",
    webReferencesTitle: "مراجع إلكترونية",
    translationPreparingTitle: "قيد الإعداد",
    translationPreparingBody:
      "المحتوى بهذه اللغة قيد الإعداد حالياً. النص الأصلي باللغة الكورية متاح الآن.",
    viewKoreanOriginal: "عرض الأصل الكوري",
    sectionGuideBadge: "دليل أساسي",
    backToHub: "العودة إلى طرق الطهي الأساسية",
    backToSection: "العودة إلى القائمة",
    garnishPrepLinkLabel: "عرض طرق تحضير مكونات التزيين",
  },
  ru: {
    allGroups: "Все категории",
    searchPlaceholder: "Поиск по способам приготовления...",
    noResults: "Подходящие пункты не найдены.",
    methodLabel: "Способ и шаги",
    ingredientsAmountLabel: "Ингредиенты и пропорции",
    specLabel: "Стандартный размер",
    targetLabel: "Основные продукты",
    usesLabel: "Подходящие блюда",
    tipsLabel: "Практические советы",
    relatedIngredientsLabel: "Связанные ингредиенты",
    relatedMethodsLabel: "Связанные приёмы",
    usedInMethodsLabel: "Базовые приёмы с этим ингредиентом",
    referencesTitle: "Источники",
    webReferencesTitle: "Веб-источники",
    translationPreparingTitle: "В разработке",
    translationPreparingBody:
      "Текст на этом языке находится в разработке. Оригинальная версия на корейском уже доступна.",
    viewKoreanOriginal: "Открыть оригинал на корейском",
    sectionGuideBadge: "Справочник",
    backToHub: "К базовым способам приготовления",
    backToSection: "Назад к списку",
    garnishPrepLinkLabel: "Как готовить украшения",
  },
};

export function getBasicCookingUiCopy(locale: string): BasicCookingUiCopy {
  return BASIC_COOKING_UI_COPY[
    (locale as Locale) in BASIC_COOKING_UI_COPY ? (locale as Locale) : "en"
  ];
}
