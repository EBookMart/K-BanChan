import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link, routing } from "@/i18n/routing";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SectionSwitcher from "@/components/ingredients/SectionSwitcher";
import CookingMarkdown from "@/components/basic-cooking/CookingMarkdown";
import ReferencesBlock from "@/components/basic-cooking/ReferencesBlock";
import LinkedInlineText from "@/components/LinkedInlineText";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { getBasicCookingUiCopy } from "@/data/i18n/basic-cooking-ui";
import {
  getBasicCookingGroupLabel,
  getBasicCookingHub,
  getBasicCookingItemBySlug,
  getBasicCookingItemsByRefList,
  getBasicCookingSection,
  getBasicCookingStaticParams,
  isValidBasicCookingSection,
} from "@/lib/basic-cooking-v2";
import { getIngredientBySlug, getObangsaekMeta } from "@/lib/ingredients-v2";
import { getBasicCookingItemGraph } from "@/lib/schema/basic-cooking";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";
import {
  ArrowLeft,
  BookOpen,
  ChefHat,
  Info,
  Lightbulb,
  ListChecks,
  Ruler,
  Sprout,
  Utensils,
} from "lucide-react";

type Props = {
  params: { locale: string; section: string; slug: string };
};

export function generateStaticParams() {
  const items = getBasicCookingStaticParams();
  const paths: { locale: string; section: string; slug: string }[] = [];
  routing.locales.forEach((locale) => {
    items.forEach((item) => {
      paths.push({
        locale,
        section: item.section,
        slug: item.slug,
      });
    });
  });
  return paths;
}

export async function generateMetadata({
  params: { locale, section, slug },
}: Props): Promise<Metadata> {
  if (!isValidBasicCookingSection(section)) return { title: "Not Found" };
  const typedLocale = locale as Locale;
  const item = getBasicCookingItemBySlug(section, slug, typedLocale);
  const sec = getBasicCookingSection(section, typedLocale);
  if (!item || !sec) return { title: "Not Found" };

  const portalCopy = getPortalCopy(locale);
  const hub = getBasicCookingHub(typedLocale);
  const title = `${item.name} | ${sec.name} | ${hub.name} | K-BanChan`;
  const description =
    item.description || `${item.name} — ${sec.name} (${portalCopy.categoryTitle})`;

  // 6-3항: 본문이 없는 언어의 항목 페이지는 noindex + hreflang 제외
  const shouldIndex = item.is_published && item.hasBody;
  const languages: Record<string, string> = {};
  if (shouldIndex) {
    item.availableBodyLocales.forEach((loc) => {
      languages[loc] =
        `${SITE_URL}/${loc}/cooking-methods/${section}/${slug}`;
    });
  }

  return {
    title,
    description,
    ...(!shouldIndex
      ? { robots: { index: false, follow: false } }
      : {
          alternates: {
            canonical: `${SITE_URL}/${locale}/cooking-methods/${section}/${slug}`,
            ...(Object.keys(languages).length > 0 ? { languages } : {}),
          },
        }),
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/cooking-methods/${section}/${slug}`,
      locale,
      siteName: "K-BanChan",
      images: [{ url: `${SITE_URL}/logos/kbanchan-logo.png`, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/logos/kbanchan-logo.png`],
    },
  };
}

export default function BasicCookingDetailPage({
  params: { locale, section, slug },
}: Props) {
  if (!isValidBasicCookingSection(section)) {
    notFound();
  }

  const typedLocale = locale as Locale;
  const isRtl = typedLocale === "ar";
  const item = getBasicCookingItemBySlug(section, slug, typedLocale);
  const sec = getBasicCookingSection(section, typedLocale);
  if (!item || !sec) {
    notFound();
  }

  const portalCopy = getPortalCopy(locale);
  const uiCopy = getBasicCookingUiCopy(locale);
  const hub = getBasicCookingHub(typedLocale);
  const groupLabel = getBasicCookingGroupLabel(item.group, typedLocale);

  const relatedIngredients = item.related_ingredients
    .map((ingSlug) => getIngredientBySlug(ingSlug, typedLocale))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const relatedMethods = getBasicCookingItemsByRefList(
    item.related_methods,
    typedLocale
  );

  const schemaGraph = getBasicCookingItemGraph({
    item,
    section: sec,
    locale: typedLocale,
    homeLabel: portalCopy.homeLabel,
    categoryTitle: portalCopy.categoryTitle,
    hubLabel: hub.name,
  });

  const isForeignWithoutBody = locale !== "ko" && !item.hasBody;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }}
      />
      <Header />
      <SectionSwitcher locale={locale} activeArea={section} />

      <main
        className="flex-grow max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* 브레드크럼: 홈 › 한식의 식재료와 기본 조리법 › 기본 조리법 › 섹션 › 항목 */}
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition-colors">
            {portalCopy.homeLabel}
          </Link>
          <span>›</span>
          <Link
            href="/ingredients"
            className="hover:text-white transition-colors"
          >
            {portalCopy.categoryTitle}
          </Link>
          <span>›</span>
          <Link
            href="/cooking-methods"
            className="hover:text-white transition-colors"
          >
            {hub.name}
          </Link>
          <span>›</span>
          <Link
            href={`/cooking-methods/${section}`}
            className="hover:text-white transition-colors"
          >
            {sec.name}
          </Link>
          <span>›</span>
          <span className="text-amber-400 font-semibold">{item.name}</span>
        </nav>

        {/* 초안 안내 (한국어 미공개 시) */}
        {locale === "ko" && !item.is_published && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-center gap-3 text-xs md:text-sm text-amber-200">
            <Info className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{portalCopy.draftNotice}</span>
          </div>
        )}

        {/* 상단 타이틀 및 메타 배지 */}
        <header className="space-y-4 border-b border-slate-900 pb-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/40">
              {sec.name}
            </span>
            {groupLabel && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-900 text-slate-300 border border-slate-800">
                {groupLabel}
              </span>
            )}
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-900 text-slate-400 border border-slate-800">
              {item.id}
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white font-serif tracking-tight">
            {item.name}
          </h1>

          {item.aka.length > 0 && (
            <p className="text-sm text-slate-400">{item.aka.join(" · ")}</p>
          )}

          {item.description && (
            <p className="text-base md:text-lg text-slate-300 leading-relaxed">
              {item.description}
            </p>
          )}
        </header>

        {/* 본문 영역: 외국어 미번역 시 '준비 중' 표시 */}
        {isForeignWithoutBody ? (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-8 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
              <Info className="w-3.5 h-3.5" />
              <span>{uiCopy.translationPreparingTitle}</span>
            </div>
            <p className="text-sm md:text-base text-slate-300 max-w-xl mx-auto">
              {uiCopy.translationPreparingBody}
            </p>
            <div>
              <Link
                href={`/cooking-methods/${section}/${slug}`}
                locale="ko"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 text-xs md:text-sm font-bold transition-colors"
              >
                <span>{uiCopy.viewKoreanOriginal}</span>
              </Link>
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {/* 핵심 속성 카드 (비어있는 필드는 숨김: 4-3항) */}
            {(item.spec || item.target || item.uses) && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {item.spec && (
                  <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <Ruler className="w-4 h-4" />
                      <span>{uiCopy.specLabel}</span>
                    </h2>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {item.spec}
                    </p>
                  </section>
                )}

                {item.target && (
                  <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <Sprout className="w-4 h-4" />
                      <span>{uiCopy.targetLabel}</span>
                    </h2>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      <LinkedInlineText text={item.target} />
                    </p>
                  </section>
                )}

                {item.uses && (
                  <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Utensils className="w-4 h-4" />
                      <span>{uiCopy.usesLabel}</span>
                    </h2>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      <LinkedInlineText text={item.uses} />
                    </p>
                  </section>
                )}
              </div>
            )}

            {/* 재료와 분량 */}
            {item.ingredients_amount.length > 0 && (
              <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-3">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-emerald-400" />
                  <span>{uiCopy.ingredientsAmountLabel}</span>
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-300">
                  {item.ingredients_amount.map((line, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2"
                    >
                      <LinkedInlineText text={line} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 방법 / 단계 */}
            {item.method.length > 0 && (
              <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-3">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <ChefHat className="w-5 h-5 text-amber-400" />
                  <span>{uiCopy.methodLabel}</span>
                </h2>
                <ol className="space-y-2.5 text-sm md:text-base text-slate-300 leading-relaxed list-decimal pl-5">
                  {item.method.map((step, idx) => (
                    <li key={idx}>
                      <LinkedInlineText text={step} />
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* 마크다운 본문 (표 포함) */}
            {item.body && (
              <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-3">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-400" />
                  <span>{portalCopy.shortIntroLabel}</span>
                </h2>
                <CookingMarkdown text={item.body} />
              </section>
            )}

            {/* 실전 요령 */}
            {item.tips.length > 0 && (
              <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-3">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-400" />
                  <span>{uiCopy.tipsLabel}</span>
                </h2>
                <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-5">
                  {item.tips.map((tip, idx) => (
                    <li key={idx}>
                      <LinkedInlineText text={tip} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 한국어 초안 본문 미입력 상태 안내 (2단계 구조 검증용) */}
            {!item.hasBody && (
              <section className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 text-sm text-slate-400">
                {portalCopy.preparingField}
              </section>
            )}
          </div>
        )}

        {/* 관련 식재료 */}
        {relatedIngredients.length > 0 && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sprout className="w-5 h-5 text-emerald-400" />
              <span>{uiCopy.relatedIngredientsLabel}</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {relatedIngredients.map((ing) => {
                const obMeta = getObangsaekMeta(ing.obangsaek);
                return (
                  <Link
                    key={ing.id}
                    href={`/ingredients/${ing.section}/${ing.slug}`}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 hover:border-emerald-500/50 transition-colors flex flex-col gap-1"
                  >
                    <span className="text-sm font-bold text-emerald-300">
                      {ing.name}
                    </span>
                    {obMeta && (
                      <span className="text-[10px] text-slate-400">
                        {obMeta.labels[typedLocale] || obMeta.labels.en}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 관련 기본 조리법 */}
        {relatedMethods.length > 0 && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-amber-400" />
              <span>{uiCopy.relatedMethodsLabel}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {relatedMethods.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/cooking-methods/${rel.section}/${rel.slug}`}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm font-bold text-amber-300 hover:border-amber-500/50 transition-colors"
                >
                  {rel.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 참고문헌 + 웹 참고자료 */}
        <ReferencesBlock
          locale={locale}
          refIds={item.refs}
          webRefs={item.web_refs}
        />

        {/* 하단 목록 복귀 */}
        <div className="pt-4 border-t border-slate-900">
          <Link
            href={`/cooking-methods/${section}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-amber-400 transition-colors"
          >
            <ArrowLeft className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
            <span>
              {sec.name} — {uiCopy.backToSection}
            </span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
