import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link, routing } from "@/i18n/routing";
import { toInternalPath } from "@/lib/locale-url";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SimpleMarkdown from "@/components/SimpleMarkdown";
import SectionSwitcher from "@/components/ingredients/SectionSwitcher";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { getBasicCookingUiCopy } from "@/data/i18n/basic-cooking-ui";
import {
  getCategoryLabel,
  getCookingMethodsUsingIngredient,
  getDishesUsingIngredient,
  getIngredientBySlug,
  getIngredientStaticParams,
  getLinkedIngredientSummary,
  getObangsaekMeta,
  getSectionLabel,
  getStoriesUsingIngredient,
  getSubcategoryLabel,
  isValidSection,
} from "@/lib/ingredients-v2";
import { getIngredientSchemaGraph } from "@/lib/schema/ingredient";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Calendar,
  ChefHat,
  Info,
  Palette,
  Scissors,
  Utensils,
} from "lucide-react";

type Props = {
  params: { locale: string; section: string; slug: string };
};

export function generateStaticParams() {
  const items = getIngredientStaticParams();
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
  if (!isValidSection(section)) return { title: "Not Found" };
  const typedLocale = locale as Locale;
  const ingredient = getIngredientBySlug(slug, typedLocale, section);
  if (!ingredient) return { title: "Not Found" };

  const copy = getPortalCopy(locale);
  const sectionLabel = getSectionLabel(section, typedLocale);
  const categoryLabel = getCategoryLabel(ingredient.category, typedLocale);
  const title = `${ingredient.name} | ${sectionLabel} | ${copy.categoryTitle} | K-BanChan`;
  const description =
    ingredient.description || `${ingredient.name} (${categoryLabel})`;

  return {
    title,
    description,
    ...(!ingredient.is_published
      ? { robots: { index: false, follow: false } }
      : {
          alternates: {
            canonical: `${SITE_URL}/${locale}/ingredients/${section}/${slug}`,
          },
        }),
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/ingredients/${section}/${slug}`,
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

export default function IngredientDetailPage({
  params: { locale, section, slug },
}: Props) {
  if (!isValidSection(section)) {
    notFound();
  }

  const typedLocale = locale as Locale;
  const isRtl = typedLocale === "ar";
  const ingredient = getIngredientBySlug(slug, typedLocale, section);
  if (!ingredient) {
    notFound();
  }

  const copy = getPortalCopy(locale);
  const basicCookingCopy = getBasicCookingUiCopy(locale);
  const sectionLabel = getSectionLabel(section, typedLocale);
  const categoryLabel = getCategoryLabel(ingredient.category, typedLocale);
  const subcategoryLabel = getSubcategoryLabel(
    ingredient.subcategory || "",
    typedLocale
  );
  const obangsaekMeta = getObangsaekMeta(ingredient.obangsaek);
  const dishes = getDishesUsingIngredient(slug, typedLocale);
  const cookingMethods = getCookingMethodsUsingIngredient(slug, typedLocale);
  const stories = getStoriesUsingIngredient(slug, typedLocale);
  const linkedSummary = getLinkedIngredientSummary(slug, typedLocale, ingredient.summary);

  const schemaGraph = getIngredientSchemaGraph({
    ingredient,
    locale: typedLocale,
    homeLabel: copy.homeLabel,
    hubLabel: copy.categoryTitle,
  });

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
        {/* 브레드크럼: 홈 › 한식의 식재료와 기본 조리법 › 주재료 › 곡류 › 멥쌀 */}
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition-colors">
            {copy.homeLabel}
          </Link>
          <span>›</span>
          <Link
            href="/ingredients"
            className="hover:text-white transition-colors"
          >
            {copy.categoryTitle}
          </Link>
          <span>›</span>
          <Link
            href={`/ingredients/${section}`}
            className="hover:text-white transition-colors"
          >
            {sectionLabel}
          </Link>
          <span>›</span>
          <span>{categoryLabel}</span>
          {subcategoryLabel && (
            <>
              <span>›</span>
              <span>{subcategoryLabel}</span>
            </>
          )}
          <span>›</span>
          <span className="text-emerald-400 font-semibold">
            {ingredient.name}
          </span>
        </nav>

        {/* 초안(비공개 골격) 안내 배너 */}
        {!ingredient.is_published && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-center gap-3 text-xs md:text-sm text-amber-200">
            <Info className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{copy.draftNotice}</span>
          </div>
        )}

        {/* 상단 타이틀 및 메타 배지 */}
        <header className="space-y-4 border-b border-slate-900 pb-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
              {sectionLabel}
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-900 text-slate-300 border border-slate-800">
              {subcategoryLabel
                ? `${categoryLabel} · ${subcategoryLabel}`
                : categoryLabel}
            </span>
            {obangsaekMeta && (
              <Link
                href="/articles/obangsaek"
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border transition-opacity hover:opacity-90 ${obangsaekMeta.badgeClass}`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>
                  {copy.obangsaekTagLabel}:{" "}
                  {obangsaekMeta.labels[typedLocale] ||
                    obangsaekMeta.labels.en}
                </span>
              </Link>
            )}
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white font-serif tracking-tight">
            {ingredient.name}
          </h1>

          {ingredient.alt_names.length > 0 && (
            <p className="text-sm text-slate-400">
              {ingredient.alt_names.join(" · ")}
            </p>
          )}

          <p className="text-base md:text-lg text-slate-300 leading-relaxed">
            {ingredient.description || copy.preparingField}
          </p>
        </header>

        {/* 본문 필드 그리드 */}
        {(() => {
          const hasRightCards = Boolean(
            ingredient.prep_method || ingredient.storage_method || ingredient.season
          );
          return (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* 좌측: 특징·역사·영양 (summary) */}
              <section
                className={`${hasRightCards ? "md:col-span-7" : "md:col-span-12"} rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-3`}
              >
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-400" />
                  <span>{copy.summaryLabel}</span>
                </h2>
                {linkedSummary ? (
                  <div className="text-sm md:text-base leading-relaxed">
                    <SimpleMarkdown text={linkedSummary} />
                  </div>
                ) : (
                  <p className="text-sm md:text-base text-slate-300 leading-relaxed">
                    {copy.preparingField}
                  </p>
                )}
              </section>

              {/* 우측: 손질법 / 보관법 / 제철 (값이 있는 항목만 표시) */}
              {hasRightCards && (
                <div className="md:col-span-5 space-y-4">
                  {ingredient.prep_method && (
                    <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-2">
                      <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                        <Scissors className="w-4 h-4" />
                        <span>{copy.prepMethodLabel}</span>
                      </h2>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {ingredient.prep_method}
                      </p>
                    </section>
                  )}

                  {ingredient.storage_method && (
                    <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-2">
                      <h2 className="text-sm font-bold text-sky-300 flex items-center gap-2">
                        <Archive className="w-4 h-4" />
                        <span>{copy.storageMethodLabel}</span>
                      </h2>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {ingredient.storage_method}
                      </p>
                    </section>
                  )}

                  {ingredient.season && (
                    <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 space-y-2">
                      <h2 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{copy.seasonLabel}</span>
                      </h2>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {ingredient.season}
                      </p>
                    </section>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* 이 재료로 만드는 요리 (반찬 등 향후 주식·후식 확장 대응) */}
        {ingredient.slug !== "water" && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Utensils className="w-5 h-5 text-amber-400" />
              <span>{copy.usedInDishesLabel}</span>
            </h2>
            {dishes.length > 0 ? (
              <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {dishes.map((dish, idx) => (
                  <li key={idx}>
                    <Link
                      href={toInternalPath(dish.url)}
                      className="block rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm font-semibold text-emerald-300 hover:border-emerald-500/50 transition-colors"
                    >
                      {dish.title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">{copy.usedInDishesEmpty}</p>
            )}
          </section>
        )}

        {/* 이 재료를 쓰는 기본 조리법 (역참조 자동 생성) */}
        {cookingMethods.length > 0 && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-amber-400" />
              <span>{basicCookingCopy.usedInMethodsLabel}</span>
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {cookingMethods.map((method, idx) => (
                <li key={idx}>
                  <Link
                    href={toInternalPath(method.url)}
                    className="block rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm font-semibold text-amber-300 hover:border-amber-500/50 transition-colors"
                  >
                    {method.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 관련 스토리 한식 (역참조 자동 생성) */}
        {stories.length > 0 && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              <span>{copy.usedInStoriesLabel}</span>
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {stories.map((st, idx) => (
                <li key={idx}>
                  <Link
                    href={toInternalPath(st.url)}
                    className="block rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm font-semibold text-indigo-300 hover:border-indigo-500/50 transition-colors"
                  >
                    {st.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 참고자료 (KBC-####) */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-200">
            {copy.referencesLabel}
          </h2>
          {ingredient.refs.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {ingredient.refs.map((refCode) => (
                <span
                  key={refCode}
                  className="text-xs font-mono px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
                >
                  {refCode}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">{copy.referencesEmpty}</p>
          )}
        </section>

        {/* 하단 목록 복귀 */}
        <div className="pt-4 border-t border-slate-900">
          <Link
            href={`/ingredients/${section}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
            <span>
              {sectionLabel} — {copy.backToSection}
            </span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
