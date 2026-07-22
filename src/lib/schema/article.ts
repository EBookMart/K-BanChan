import { Article } from "schema-dts";

export function getArticleSchema(): Article {
  return {
    "@type": "Article",
    headline: ""
  };
}
