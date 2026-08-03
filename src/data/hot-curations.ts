import hotCurationData from "../../public/data/hot-curations.json";
import { getAllBanchan } from "@/lib/banchan-v2";
import type { HotCuration } from "@/types/hot-curation";
import type { LocalizedBanchan } from "@/lib/banchan-v2";
import type { Locale } from "@/types/banchan-v2";

const curations = hotCurationData as HotCuration[];

// 1. 모든 큐레이션 채널을 가져옵니다.
export function getAllCurations(): HotCuration[] {
  return curations;
}

// 2. 특정 슬러그에 해당하는 큐레이션 채널을 조회합니다.
export function getCurationBySlug(slug: string): HotCuration | undefined {
  return curations.find((c) => c.slug === slug);
}

// 3. 특정 큐레이션에 소속된 반찬 데이터를 순서(banchanSlugs) 그대로 매핑하여 가져옵니다.
// 단, 현재 locale에 번역된 항목만 반환합니다.
export function getBanchansForCuration(curation: HotCuration, locale: Locale): LocalizedBanchan[] {
  const allBanchans = getAllBanchan(locale);
  
  // curation.banchanSlugs 배열 순서에 맞추어 반찬 데이터를 매핑합니다.
  return curation.banchanSlugs
    .map((slug) => allBanchans.find((b) => b.slug === slug))
    .filter((b): b is LocalizedBanchan => b !== undefined);
}

// 4. 슬러그를 이용해 해당 큐레이션의 반찬 데이터를 가져옵니다.
export function getBanchansForCurationSlug(slug: string, locale: Locale): LocalizedBanchan[] {
  const curation = getCurationBySlug(slug);
  if (!curation) return [];
  return getBanchansForCuration(curation, locale);
}
