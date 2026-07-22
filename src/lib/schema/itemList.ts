import { ItemList } from "schema-dts";

export function getItemListSchema(): ItemList {
  return {
    "@type": "ItemList",
    itemListElement: []
  };
}
