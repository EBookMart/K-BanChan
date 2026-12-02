import React from "react";
import { Metadata } from "next";
import { Link, routing } from "@/i18n/routing";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SectionSwitcher from "@/components/ingredients/SectionSwitcher";
import { getPortalCopy } from "@/data/i18n/ingredients-portal";
import { buildBreadcrumbListSchema } from "@/lib/schema/ingredient";
import { ArrowLeft, ChefHat, Clock } from "lucide-react";

type Props = {
  params: { locale: string };
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params: { locale },
}: Props): Promise<Metadata> {
  const copy = getPortalCopy(locale);
  const title = `${copy.sectionB} (${copy.comingSoon}) | ${copy.categoryTitle} | K-BanChan`;
  return {
    title,
    description: copy.comingSoonDetail,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description: copy.comingSoonDetail,
      url: `https://k-banchan.net/${locale}/cooking-methods`,
      locale,
      siteName: "K-BanChan",
    },
  };
}

export default function CookingMethodsPage({ params: { locale } }: Props) {
  const isRtl = locale === "ar";
  const copy = getPortalCopy(locale);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    ...buildBreadcrumbListSchema([
      { name: copy.homeLabel, url: `https://k-banchan.net/${locale}` },
      {
        name: copy.categoryTitle,
        url: `https://k-banchan.net/${locale}/ingredients`,
      },
      {
        name: copy.sectionB,
        url: `https://k-banchan.net/${locale}/cooking-methods`,
      },
    ]),
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Header />
      <SectionSwitcher locale={locale} activeArea="cooking-methods" />

      <main
        className="flex-grow max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 md:py-20 flex flex-col justify-center"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-8 md:p-12 text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <ChefHat className="w-8 h-8" />
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-800 text-amber-300 text-xs font-bold border border-slate-700">
            <Clock className="w-3.5 h-3.5" />
            <span>{copy.comingSoon}</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-white font-serif tracking-tight">
            {copy.sectionB}
          </h1>

          <p className="text-base md:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {copy.sectionBDesc}
          </p>

          <p className="text-sm text-slate-400 max-w-xl mx-auto leading-relaxed border-t border-slate-800 pt-5">
            {copy.comingSoonDetail}
          </p>

          <div className="pt-2">
            <Link
              href="/ingredients"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 text-sm font-bold transition-colors"
            >
              <ArrowLeft className={`w-4 h-4 ${isRtl ? "rotate-180" : ""}`} />
              <span>{copy.sectionA}</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
