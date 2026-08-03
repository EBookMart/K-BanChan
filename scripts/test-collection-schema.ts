import { getCollectionPageSchema } from "../src/lib/schema/collectionPage";
import { getBanchanByFoodType, getBanchanByFoodGroup, getFoodTypeInfo, getFoodGroupInfo } from "../src/lib/banchan-v2";
import { getCurationBySlug, getBanchansForCuration } from "../src/data/hot-curations";

const locale = "ko";

// 1. type/C4
const typeCode = "C4";
const typeInfo = getFoodTypeInfo(typeCode, locale as any);
const typeBanchans = getBanchanByFoodType(typeCode, locale as any);

const typeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": `https://k-banchan.net/${locale}` },
        { "@type": "ListItem", "position": 2, "name": "Banchan", "item": `https://k-banchan.net/${locale}/banchan` },
        { "@type": "ListItem", "position": 3, "name": getFoodGroupInfo("C", locale as any).label, "item": `https://k-banchan.net/${locale}/banchan/group/C` },
        { "@type": "ListItem", "position": 4, "name": typeInfo.label, "item": `https://k-banchan.net/${locale}/banchan/type/${typeCode}` }
      ]
    },
    getCollectionPageSchema({
      idUrl: `https://k-banchan.net/${locale}/banchan/type/${typeCode}`,
      name: typeInfo.label,
      description: typeInfo.criteria || `${typeInfo.label} 종류의 한식 반찬들입니다. 대표적으로 ${typeInfo.examples} 등이 있습니다.`,
      aboutId: `https://k-banchan.net/#uksc-${typeCode}`,
      aboutUrl: `https://k-banchan.net/${locale}/banchan/type/${typeCode}`,
      items: typeBanchans.map(b => ({
        url: `https://k-banchan.net/${locale}/banchan/${b.slug}`,
        name: b.name
      }))
    })
  ]
};

console.log("=== type/C4 ===");
console.log(JSON.stringify(typeSchema, null, 2));

// 2. group/C
const groupCode = "C";
const groupInfo = getFoodGroupInfo(groupCode, locale as any);
const groupBanchans = getBanchanByFoodGroup(groupCode, locale as any);

const groupSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": `https://k-banchan.net/${locale}` },
        { "@type": "ListItem", "position": 2, "name": "Banchan", "item": `https://k-banchan.net/${locale}/banchan` },
        { "@type": "ListItem", "position": 3, "name": groupInfo.label, "item": `https://k-banchan.net/${locale}/banchan/group/${groupCode}` }
      ]
    },
    getCollectionPageSchema({
      idUrl: `https://k-banchan.net/${locale}/banchan/group/${groupCode}`,
      name: groupInfo.label,
      description: groupInfo.description || `${groupInfo.label} 종류의 한식 반찬들입니다.`,
      aboutId: `https://k-banchan.net/#uksc-${groupCode}`,
      aboutUrl: `https://k-banchan.net/${locale}/banchan/group/${groupCode}`,
      items: groupBanchans.map(b => ({
        url: `https://k-banchan.net/${locale}/banchan/${b.slug}`,
        name: b.name
      }))
    })
  ]
};

console.log("\n=== group/C ===");
console.log(JSON.stringify(groupSchema, null, 2));

// 3. hot/vegan-wellness
const slug = "vegan-wellness";
const curation = getCurationBySlug(slug);
const hotBanchans = getBanchansForCuration(curation as any, locale as any);
const titleText = curation?.title[locale] || "";
const descText = curation?.description[locale] || "";

const hotSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": `https://k-banchan.net/${locale}` },
        { "@type": "ListItem", "position": 2, "name": "Hot", "item": `https://k-banchan.net/${locale}/hot` },
        { "@type": "ListItem", "position": 3, "name": titleText, "item": `https://k-banchan.net/${locale}/hot/${slug}` }
      ]
    },
    getCollectionPageSchema({
      idUrl: `https://k-banchan.net/${locale}/hot/${slug}`,
      name: titleText,
      description: descText,
      items: hotBanchans.map(b => ({
        url: `https://k-banchan.net/${locale}/banchan/${b.slug}`,
        name: b.name
      }))
    })
  ]
};

console.log("\n=== hot/vegan-wellness ===");
console.log(JSON.stringify(hotSchema, null, 2));
