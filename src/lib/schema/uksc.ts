import { DefinedTerm, DefinedTermSet } from "schema-dts";
import { getFoodGroupInfo, getFoodTypeInfo, getAllUkscFoodGroups, getAllUkscFoodTypes } from "../banchan-v2";
import { SITE_URL } from "@/lib/site";
import type { Locale } from "@/types/banchan-v2";

const UKSC_ID = `${SITE_URL}/#uksc`;

export function getUkscGroupTerm(groupCode: string, locale: Locale): DefinedTerm {
  const group = getFoodGroupInfo(groupCode, locale);
  const term: DefinedTerm = {
    "@type": "DefinedTerm",
    "@id": `${SITE_URL}/#uksc-${groupCode}`,
    "termCode": groupCode,
    "name": group.label,
    "inDefinedTermSet": { "@id": UKSC_ID }
  };
  
  if (group.description) {
    term.description = group.description;
  }

  return term;
}

export function getUkscTypeTerm(typeCode: string, locale: Locale): DefinedTerm {
  const typeInfo = getFoodTypeInfo(typeCode, locale);
  const term: DefinedTerm = {
    "@type": "DefinedTerm",
    "@id": `${SITE_URL}/#uksc-${typeCode}`,
    "termCode": typeCode,
    "name": typeInfo.label,
    "inDefinedTermSet": { "@id": UKSC_ID }
  };
  
  if (typeInfo.criteria) {
    term.description = typeInfo.criteria;
  }

  return term;
}

export function getUkscDefinedTermSet(locale: Locale): DefinedTermSet {
  const allGroups = getAllUkscFoodGroups();
  const allTypes = getAllUkscFoodTypes();

  return {
    "@type": "DefinedTermSet",
    "@id": UKSC_ID,
    "name": "Universal Korean Side-dish Classification",
    "alternateName": "U-KSC",
    "description": "완성 음식형을 주분류로 하고 조리법·재료를 속성으로 기록하는 한식(주식·반찬) 3계층 분류 체계",
    "inLanguage": locale,
    "url": `${SITE_URL}/${locale}/u-ksc`,
    "hasDefinedTerm": [
      ...allGroups.map(g => getUkscGroupTerm(g.id, locale)),
      ...allTypes.map(t => getUkscTypeTerm(t.id, locale))
    ]
  };
}
