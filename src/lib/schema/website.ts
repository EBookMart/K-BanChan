import { WebSite } from "schema-dts";
import { SITE_URL } from "@/lib/site";
import { SCHEMA_IDS } from "./ids";

interface WebSiteProps {
  locale: string;
}

export function getWebSiteSchema({ locale }: WebSiteProps): WebSite {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const potentialAction: any = {
    "@type": "SearchAction",
    target: `${SITE_URL}/${locale}/banchan?q={search_term_string}`,
    "query-input": "required name=search_term_string"
  };

  return {
    "@type": "WebSite",
    "@id": SCHEMA_IDS.WEBSITE,
    name: "K-BanChan",
    url: SITE_URL,
    inLanguage: locale,
    publisher: {
      "@id": SCHEMA_IDS.ORGANIZATION
    },
    potentialAction
  };
}
