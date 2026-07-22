import { WebSite, SearchAction } from "schema-dts";
import { SCHEMA_IDS } from "./ids";

interface WebSiteProps {
  locale: string;
}

export function getWebSiteSchema({ locale }: WebSiteProps): WebSite {
  const potentialAction: SearchAction = {
    "@type": "SearchAction",
    target: `https://k-banchan.net/${locale}/banchan?q={search_term_string}`,
    "query-input": "required name=search_term_string"
  };

  return {
    "@type": "WebSite",
    "@id": SCHEMA_IDS.WEBSITE,
    name: "K-BanChan",
    url: "https://k-banchan.net",
    inLanguage: locale,
    publisher: {
      "@id": SCHEMA_IDS.ORGANIZATION
    },
    potentialAction
  };
}
