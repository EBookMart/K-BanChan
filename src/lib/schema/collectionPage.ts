import { CollectionPage, ItemList, ListItem } from "schema-dts";
import { SCHEMA_IDS } from "./ids";

interface CollectionPageProps {
  idUrl: string;
  name: string;
  description?: string;
  aboutId?: string;
  aboutUrl?: string;
  items: { url: string; name: string }[];
}

export function getCollectionPageSchema({
  idUrl,
  name,
  description,
  aboutId,
  aboutUrl,
  items
}: CollectionPageProps): CollectionPage {
  
  // 1. ItemList 구성
  const itemListElement: ListItem[] = items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    url: item.url,
    name: item.name
  }));

  const mainEntity: ItemList = {
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement
  };

  // 2. About 참조 구성
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let aboutRef: any = undefined;
  if (aboutId) {
    aboutRef = { "@id": aboutId };
    if (aboutUrl) {
      aboutRef.url = aboutUrl;
    }
  }

  // 3. CollectionPage 구성
  const schema: CollectionPage = {
    "@type": "CollectionPage",
    "@id": `${idUrl}#webpage`,
    name,
    publisher: { "@id": SCHEMA_IDS.ORGANIZATION },
    isPartOf: { "@id": SCHEMA_IDS.WEBSITE },
    mainEntity
  };

  if (description) {
    schema.description = description;
  }
  
  if (aboutRef) {
    schema.about = aboutRef;
  }

  return schema;
}
