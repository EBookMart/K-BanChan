import { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getAllFoodGroups, getAllFoodTypes, getFoodGroupInfo, getFoodTypeInfo, getAllBanchan } from "@/lib/banchan-v2";
import { getUkscDefinedTermSet } from "@/lib/schema/uksc";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";

interface Props {
  params: {
    locale: string;
  };
}

export async function generateMetadata({ params: { locale } }: Props): Promise<Metadata> {
  // TODO: Add proper translation for metadata later, keeping it simple for now
  return {
    title: "U-KSC 한식 반찬 분류 체계 | K-BanChan",
    description: "완성 음식형을 주분류로 하고 조리법·재료를 속성으로 기록하는 한식 반찬 3계층 분류 체계",
    alternates: {
      canonical: `${SITE_URL}/${locale}/u-ksc`,
    },
    robots: {
      index: true,
      follow: true,
    }
  };
}

export default async function UkscPage({ params: { locale } }: Props) {
  const typedLocale = locale as Locale;
  const groups = getAllFoodGroups();
  const types = getAllFoodTypes();
  const allBanchan = getAllBanchan(typedLocale);

  const countByGroup: Record<string, number> = {};
  const countByType: Record<string, number> = {};
  allBanchan.forEach(b => {
    const typeCode = b.food_type; // e.g. "C4"
    if (typeCode) {
      const groupCode = typeCode.charAt(0); // e.g. "C"
      countByGroup[groupCode] = (countByGroup[groupCode] || 0) + 1;
      countByType[typeCode] = (countByType[typeCode] || 0) + 1;
    }
  });

  // Group types by their parent group
  const typesByGroup: Record<string, typeof types> = {};
  groups.forEach(g => {
    typesByGroup[g.id] = types.filter(t => t.id.startsWith(g.id));
  });

  const isCompleteLocale = locale === 'ko' || locale === 'en';
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 no-auto-link">
      <Header />
      
      <main className="max-w-5xl mx-auto px-4 py-12 md:py-16 space-y-16">
        {/* 1. 도입부 */}
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-950 tracking-tight">
            U-KSC 한식 반찬 분류 체계
          </h1>
          <p className="text-lg md:text-xl text-slate-600 leading-relaxed">
            <strong className="text-emerald-700">Universal Korean Side-dish Classification</strong>은 
            완성 음식형을 주분류로 삼고, 조리법과 재료를 다차원 속성으로 기록하는 차세대 한식 반찬 3계층 분류 모형입니다.
          </p>
          <p className="text-slate-500">
            기존의 단편적 분류(조리법 위주 또는 재료 위주)가 갖는 한계를 극복하고, 
            한식 고유의 문화적 정체성과 조리 과학적 특징을 동시에 보존하기 위해 제안되었습니다.
          </p>
        </section>

        {/* 2. 3계층 트리 시각화 */}
        <section className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8 md:p-12">
          <h2 className="text-2xl font-bold mb-8 text-center text-slate-800">U-KSC 3계층 구조도</h2>
          <div className="flex flex-col gap-4 bg-slate-950 text-slate-100 p-6 rounded-2xl">
            <div className="font-bold text-lg text-emerald-400 border-b border-slate-800 pb-2 mb-2">
              [최상위] 한식 반찬 (Korean Side-dishes)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {groups.map(g => {
                const groupInfo = getFoodGroupInfo(g.id, typedLocale);
                return (
                  <div key={g.id} className="space-y-3">
                    <div className="font-semibold text-slate-50 border-l-2 border-emerald-500 pl-3">
                      {groupInfo.label}
                    </div>
                    <ul className="pl-4 space-y-1 text-sm text-slate-400 border-l border-slate-800 ml-1">
                      {typesByGroup[g.id]?.map(t => (
                        <li key={t.id}>{getFoodTypeInfo(t.id, typedLocale).label}</li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 3 & 4. 찬품군 및 세부유형 상세 */}
        <section className="space-y-12">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-slate-900">8대 찬품군과 32개 세부유형</h2>
            <p className="text-slate-500 mt-3">각 분류군의 상세 판정 기준과 대표 음식을 안내합니다.</p>
          </div>
          
          {groups.map(g => {
            const groupInfo = getFoodGroupInfo(g.id, typedLocale);
            return (
            <div key={g.id} className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-slate-900 p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="bg-emerald-500/20 text-emerald-300 font-mono font-bold px-3 py-1 rounded-lg text-sm border border-emerald-500/30">
                      Group {g.id}
                    </span>
                    <h3 className="text-2xl font-bold">
                      {groupInfo.label}
                    </h3>
                  </div>
                  {groupInfo.description && (
                    <p className="text-slate-300 max-w-2xl leading-relaxed">
                      {groupInfo.description}
                    </p>
                  )}
                  <div className="mt-4 flex gap-2">
                    <span className="bg-white/10 text-white text-xs px-2.5 py-1 rounded">
                      총 {(countByGroup[g.id] || 0)}개 반찬
                      {(countByGroup[g.id] || 0) === 0 && ' (콘텐츠 준비 중)'}
                    </span>
                  </div>
                </div>
                <a href={`/${locale}/banchan/group/${g.id}`} className="shrink-0 bg-white/10 hover:bg-white/20 transition-colors px-5 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2">
                  찬품군 모아보기 →
                </a>
              </div>

              <div className="p-8 grid gap-6 md:grid-cols-2">
                {typesByGroup[g.id]?.map(t => {
                  const typeInfo = getFoodTypeInfo(t.id, typedLocale);
                  return (
                  <div key={t.id} className="bg-slate-50 rounded-2xl p-6 border border-slate-100 hover:border-emerald-200 transition-colors">
                    <div className="flex items-start justify-between mb-3 gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-emerald-600 font-mono text-xs font-bold bg-emerald-50 px-2 py-0.5 rounded">{t.id}</span>
                          <h4 className="font-bold text-lg text-slate-900">{typeInfo.label}</h4>
                        </div>
                        <div className="text-xs text-slate-500 font-medium">
                          {(countByType[t.id] || 0)}개 반찬
                          {(countByType[t.id] || 0) === 0 && ' (준비 중)'}
                        </div>
                      </div>
                      <a href={`/${locale}/banchan/type/${t.id}`} className="text-slate-400 hover:text-emerald-600">
                        탐색 ↗
                      </a>
                    </div>
                    {isCompleteLocale ? (
                      typeInfo.criteria && (
                        <p className="text-sm text-slate-600 leading-relaxed mb-4">
                          {typeInfo.criteria}
                        </p>
                      )
                    ) : (
                      <p className="text-sm text-slate-400 italic mb-4">
                        (Detailed criteria translation is pending for this language)
                      </p>
                    )}
                  </div>
                )})}
              </div>
            </div>
          )})}
        </section>

        {/* 5. 6가지 판정 원칙 */}
        <section className="bg-emerald-900 text-emerald-50 rounded-3xl p-8 md:p-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-white">U-KSC 6대 판정 원칙</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-emerald-950/50 p-5 rounded-2xl border border-emerald-800/50">
                <h4 className="font-bold text-emerald-300 mb-2">1. 완성 음식형 우선</h4>
                <p className="text-sm text-emerald-100/80">상차림에서 독립적으로 인식되는 음식의 정체성을 주분류로 삼는다.</p>
              </div>
              <div className="bg-emerald-950/50 p-5 rounded-2xl border border-emerald-800/50">
                <h4 className="font-bold text-emerald-300 mb-2">2. 조리법 분리</h4>
                <p className="text-sm text-emerald-100/80">데치기, 삶기, 끓이기, 굽기, 볶기, 튀기기, 무치기, 발효 등은 별도의 조리법 속성으로 기록한다.</p>
              </div>
              <div className="bg-emerald-950/50 p-5 rounded-2xl border border-emerald-800/50">
                <h4 className="font-bold text-emerald-300 mb-2">3. 복수 조리 허용</h4>
                <p className="text-sm text-emerald-100/80">시금치나물의 &apos;데치기＋무치기&apos;, 김부각의 &apos;풀 바르기＋건조＋튀기기&apos;처럼 조리 공정을 순서대로 복수 기록한다.</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="bg-emerald-950/50 p-5 rounded-2xl border border-emerald-800/50">
                <h4 className="font-bold text-emerald-300 mb-2">4. 고유 음식군 보존</h4>
                <p className="text-sm text-emerald-100/80">김치, 젓갈, 장아찌, 순대, 족편, 묵 등 문화적으로 독립된 음식군은 단순 조리법에 흡수하지 않는다.</p>
              </div>
              <div className="bg-emerald-950/50 p-5 rounded-2xl border border-emerald-800/50">
                <h4 className="font-bold text-emerald-300 mb-2">5. 관습명과 기술명 병기</h4>
                <p className="text-sm text-emerald-100/80">갈비찜처럼 명칭상 찜이지만 기술적으로 조림에 가까운 음식은 관습적 음식명과 실제 조리기술을 함께 기록한다.</p>
              </div>
              <div className="bg-emerald-950/50 p-5 rounded-2xl border border-emerald-800/50">
                <h4 className="font-bold text-emerald-300 mb-2">6. 목적별 재분류 가능</h4>
                <p className="text-sm text-emerald-100/80">연구, 교육, 영양조사, 외식 메뉴, 문화유산 기록 등 목적에 따라 같은 데이터를 다른 축으로 집계할 수 있게 한다.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. 방법론 및 출처 */}
        <section className="border-t border-slate-200 pt-12 pb-8 text-center text-slate-500 text-sm max-w-2xl mx-auto space-y-4">
          <p>
            본 분류 체계는 학술적 연구를 바탕으로 제안된 <strong>제안 모형(Proposed Model)</strong>입니다. 
            향후 전문가 자문과 추가 연구를 통해 지속적으로 개정될 수 있습니다.
          </p>
          <p>
            ※ 참고문헌: 한식 반찬 체계적 분류체계 제안 (연구초안, 2026)
          </p>
        </section>
      </main>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getUkscDefinedTermSet(typedLocale))
          }}
        />

      <Footer />
    </div>
  );
}
