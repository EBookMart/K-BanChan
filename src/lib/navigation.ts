import { getMenuVisibility } from "@/lib/menu-visibility";

export type NavItemId =
  | "articles"
  | "banchan_guide"
  | "ingredients"
  | "banchan"
  | "hot"
  | "experience"
  | "story";

export interface NavCategoryItem {
  id: NavItemId;
  href: string;
  navKey: NavItemId;
  accent: "emerald" | "amber" | "rose" | "indigo";
  prefix?: string;
}

/**
 * 상단 메뉴 · 홈 카테고리 · 푸터 공통 순서 (2026-12-07 확정)
 * 1. 한식의 철학 2. 반찬의 이해 3. 한식의 식재료와 기본 조리법 4. 반찬 아카이브
 * 5. 🔥에디터 큐레이션 6. 한식 체험 7. 스토리 한식
 */
export const NAV_CATEGORIES: NavCategoryItem[] = [
  { id: "articles", href: "/articles", navKey: "articles", accent: "emerald" },
  { id: "banchan_guide", href: "/banchan-guide", navKey: "banchan_guide", accent: "amber" },
  { id: "ingredients", href: "/ingredients", navKey: "ingredients", accent: "emerald" },
  { id: "banchan", href: "/banchan", navKey: "banchan", accent: "amber" },
  { id: "hot", href: "/hot", navKey: "hot", accent: "rose", prefix: "🔥" },
  { id: "experience", href: "/experience", navKey: "experience", accent: "emerald" },
  { id: "story", href: "/story", navKey: "story", accent: "indigo" },
];

export function isNavItemVisible(id: NavItemId, locale: string): boolean {
  const v = getMenuVisibility(locale);
  switch (id) {
    case "articles":
      return v.showArticles;
    case "banchan":
      return v.showBanchan;
    case "hot":
      return v.showHot;
    case "story":
      return v.showStory;
    case "banchan_guide":
    case "ingredients":
    case "experience":
      return true;
  }
}

export function getVisibleNavCategories(locale: string): NavCategoryItem[] {
  return NAV_CATEGORIES.filter((item) => isNavItemVisible(item.id, locale));
}

export function isNavItemActive(id: NavItemId, pathname: string): boolean {
  switch (id) {
    case "articles":
      return pathname.startsWith("/articles");
    case "banchan_guide":
      return pathname.startsWith("/banchan-guide");
    case "ingredients":
      return pathname.startsWith("/ingredients") || pathname.startsWith("/cooking-methods");
    case "banchan":
      return (
        (pathname.startsWith("/banchan") && !pathname.startsWith("/banchan-guide")) ||
        pathname.startsWith("/staple") ||
        pathname.startsWith("/dessert")
      );
    case "hot":
      return pathname.startsWith("/hot");
    case "experience":
      return pathname.startsWith("/experience");
    case "story":
      return pathname.startsWith("/story");
  }
}
