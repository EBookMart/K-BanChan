import referencesData from "../../data/generated/references.json";
import { SITE_URL } from "@/lib/site";
import type { ReferenceEntry, WebReference } from "@/types/basic-cooking-v2";

const BASE_URL = SITE_URL;
const referencesMap = referencesData as Record<string, ReferenceEntry>;

export function getReferenceById(id: string): ReferenceEntry | undefined {
  return referencesMap[id];
}

/**
 * KBC 식별기호 목록을 받아 식별기호 오름차순으로 정렬된 서지 목록을 반환합니다.
 * (기본 조리법 섹션 전용 모듈 — 기존 반찬·식재료 참고문헌 표시는 변경하지 않습니다.)
 */
export function getReferencesByIds(ids: string[]): ReferenceEntry[] {
  const unique = Array.from(new Set(ids.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );
  const results: ReferenceEntry[] = [];
  for (const id of unique) {
    const entry = referencesMap[id];
    if (entry) results.push(entry);
  }
  return results;
}

export interface AuthorNode {
  "@type": "Person" | "Organization";
  name: string;
}

export interface BookCitationSchema {
  "@type": "Book";
  "@id": string;
  name: string;
  author?: AuthorNode | AuthorNode[];
  publisher?: { "@type": "Organization"; name: string };
  datePublished?: string;
  isbn?: string;
}

export interface ScholarlyArticleCitationSchema {
  "@type": "ScholarlyArticle";
  "@id": string;
  name: string;
  author?: AuthorNode | AuthorNode[];
  datePublished?: string;
  isPartOf?: {
    "@type": "Periodical";
    name?: string;
    issn?: string;
  };
}

export type CitationSchemaItem =
  | BookCitationSchema
  | ScholarlyArticleCitationSchema
  | string;

function inferAuthorType(author: string): "Person" | "Organization" {
  if (
    /(연구소|재단|박물관|편집부|연구회|연구원|위원회|진흥원|공사|청|부|팀|편집|Agency|Foundation|Institute|Factory|Securities)/i.test(
      author
    )
  ) {
    return "Organization";
  }
  return "Person";
}

/**
 * 스키마 전용 저자 파싱 규칙 (화면 출처표기 문자열에는 적용하지 않음):
 * - 기관명(Organization)은 괄호를 포함해 단일 Organization으로 유지
 * - '외'로 끝나는 저자는 '외'(및 'N명')를 제거하고 첫 저자 1명만 Person으로 출력
 * - '·'로 구분된 개인 저자는 각각 별도 Person으로 author 배열 출력
 * - 개인 저자의 괄호 속 별칭("유경아(다소마미)")은 제거
 */
function buildAuthorSchema(rawAuthor: string): AuthorNode | AuthorNode[] | undefined {
  const trimmed = rawAuthor.trim();
  if (!trimmed) return undefined;

  if (inferAuthorType(trimmed) === "Organization") {
    return { "@type": "Organization", name: trimmed };
  }

  const stripAlias = (name: string) =>
    name.replace(/\s*\([^)]*\)/g, "").trim();

  // '외' 또는 '외 N명'으로 끝나는 경우 첫 저자 1명만 Person으로 추출
  if (/\s*외(?:\s+\d+명)?\s*$/.test(trimmed)) {
    const withoutEtAl = trimmed.replace(/\s*외(?:\s+\d+명)?\s*$/, "").trim();
    const first = stripAlias(withoutEtAl.split("·")[0] || "");
    return first ? { "@type": "Person", name: first } : undefined;
  }

  const people = trimmed
    .split("·")
    .map((p) => stripAlias(p))
    .filter(Boolean)
    .map((name): AuthorNode => ({ "@type": "Person", name }));

  if (people.length === 0) return undefined;
  return people.length === 1 ? people[0] : people;
}

/**
 * 6-2항 및 보완 규칙에 따른 JSON-LD citation 배열 생성:
 * - 서지확인 === '확인'인 KBC 문헌만 포함
 * - 모든 Book·ScholarlyArticle에 고정 @id ("https://k-banchan.net/#ref-KBC-xxxx") 부여
 * - 단행본·사전 -> Book (비고 === 'SET'이면 isbn 제외)
 * - 논문 -> ScholarlyArticle (isPartOf: Periodical + issn)
 * - web_refs URL 문자열 포함
 */
export function buildCitationSchemas(
  ids: string[],
  webRefs?: WebReference[]
): CitationSchemaItem[] {
  const entries = getReferencesByIds(ids);
  const citations: CitationSchemaItem[] = [];

  for (const entry of entries) {
    if (entry.verified_status !== "확인") continue;

    const refId = `${BASE_URL}/#ref-${entry.id}`;
    const authorSchema = entry.author ? buildAuthorSchema(entry.author) : undefined;

    if (entry.type === "단행본" || entry.type === "사전") {
      const book: BookCitationSchema = {
        "@type": "Book",
        "@id": refId,
        name: entry.title,
      };
      if (authorSchema) {
        book.author = authorSchema;
      }
      if (entry.publisher) {
        book.publisher = { "@type": "Organization", name: entry.publisher };
      }
      if (entry.year) {
        book.datePublished = entry.year;
      }
      if (!entry.is_set && entry.isbn) {
        book.isbn = entry.isbn;
      }
      citations.push(book);
    } else if (entry.type === "논문") {
      const article: ScholarlyArticleCitationSchema = {
        "@type": "ScholarlyArticle",
        "@id": refId,
        name: entry.title,
      };
      if (authorSchema) {
        article.author = authorSchema;
      }
      if (entry.year) {
        article.datePublished = entry.year;
      }
      if (entry.publisher || entry.issn) {
        article.isPartOf = {
          "@type": "Periodical",
          ...(entry.publisher ? { name: entry.publisher } : {}),
          ...(entry.issn ? { issn: entry.issn } : {}),
        };
      }
      citations.push(article);
    }
  }

  if (webRefs && webRefs.length > 0) {
    for (const ref of webRefs) {
      if (ref.url) citations.push(ref.url);
    }
  }

  return citations;
}
