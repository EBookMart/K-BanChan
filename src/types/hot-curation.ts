export interface HotCuration {
  slug: string;
  title: {
    [locale: string]: string;
  };
  description: {
    [locale: string]: string;
  };
  colorHex: string;
  banchanSlugs: string[]; // 반찬 slug 목록을 매핑합니다.
}
