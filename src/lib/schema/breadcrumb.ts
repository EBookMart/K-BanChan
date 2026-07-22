import { BreadcrumbList } from "schema-dts";

export function getBreadcrumbSchema(): BreadcrumbList {
  return {
    "@type": "BreadcrumbList",
    itemListElement: []
  };
}
