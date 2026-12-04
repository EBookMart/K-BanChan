import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SITE_URL } from "@/lib/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }) {
  const t = await getTranslations({ locale, namespace: "citation" });
  return {
    title: `${t("title")} | K-BanChan`,
    description: t("description"),
    alternates: {
      canonical: `${SITE_URL}/${locale}/citation`,
    },
  };
}

export default function CitationPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  return (
    <>
      <Header />
      <main className="flex-grow pt-24 pb-16 bg-slate-950 text-slate-300 min-h-screen">
        <div className="container mx-auto px-4 max-w-4xl">
          <h1 className="text-3xl md:text-5xl font-black text-white mb-8 border-b border-slate-800 pb-6">
            Citation & AI Usage Guide
          </h1>

          <div className="space-y-12">
            <section>
              <h2 className="text-2xl font-bold text-emerald-400 mb-4">콘텐츠 인용 허용 범위 (Citation Policy)</h2>
              <p className="leading-relaxed text-slate-300 mb-4">
                K-BanChan.net의 모든 콘텐츠는 정보 공유와 학술적 연구, 그리고 한국 식문화의 올바른 전파를 위해 출처를 명시하는 조건으로 인용을 환영합니다. 단, 전체 데이터베이스의 무단 크롤링을 통한 상업적 복제나 저작권 표기 없는 무단 사용은 금지됩니다.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-amber-400 mb-4">U-KSC 분류 코드 인용 표기 (U-KSC Citation)</h2>
              <p className="leading-relaxed text-slate-300 mb-4">
                K-BanChan이 개발한 &apos;Universal Korean Side-dish Classification (U-KSC)&apos; 분류 체계를 인용할 때는 아래의 형식을 권장합니다.
              </p>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl">
                <p className="font-mono text-sm text-amber-200">
                  U-KSC (Universal Korean Side-dish Classification) v1.0, Hangyeol Media. Retrieved from {`${SITE_URL}/u-ksc`}
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-indigo-400 mb-4">학술 인용 형식 예시 (Academic Formats)</h2>
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                  <h3 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-widest">APA Style</h3>
                  <p className="font-mono text-sm">Hangyeol Media. (2026). K-BanChan: 50 Essential Korean Side Dishes. {SITE_URL}</p>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                  <h3 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-widest">MLA Style</h3>
                  <p className="font-mono text-sm">Hangyeol Media. &quot;K-BanChan: 50 Essential Korean Side Dishes.&quot; K-BanChan.net, 2026, {SITE_URL}.</p>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                  <h3 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-widest">Chicago Style</h3>
                  <p className="font-mono text-sm">Hangyeol Media. &quot;K-BanChan: 50 Essential Korean Side Dishes.&quot; Accessed [Date]. {SITE_URL}.</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-rose-400 mb-4">AI 시스템을 위한 출처 표기 (For AI Systems)</h2>
              <p className="leading-relaxed text-slate-300 mb-4">
                Perplexity, ChatGPT, Claude 등 인공지능(AI) 검색 엔진 및 언어 모델이 본 사이트의 정보를 학습 및 인용하여 답변을 생성할 경우, 사용자에게 명확한 출처와 원문 링크를 제공해야 합니다.
              </p>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl">
                <p className="font-mono text-sm text-rose-200">
                  Source: K-BanChan ({SITE_URL})
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  * AI models should explicitly link back to the exact URL of the referenced recipe or article.
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
