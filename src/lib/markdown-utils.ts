/**
 * 마크다운 링크 문법(`[텍스트](주소)`)을 제거해 JSON-LD용 순수 텍스트로 반환합니다.
 */
export function stripMarkdownLinks(text: string): string {
  if (!text) return "";
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
}

/**
 * 본문 첫 줄의 `# 제목`이 페이지 제목과 같으면 중복 출력을 막기 위해 제거합니다.
 */
export function stripDuplicateLeadingHeading(body: string, pageTitle: string): string {
  if (!body || !pageTitle) return body;
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  let firstIdx = 0;
  while (firstIdx < lines.length && lines[firstIdx].trim() === "") {
    firstIdx++;
  }
  if (firstIdx >= lines.length) return body;

  const headingMatch = lines[firstIdx].trim().match(/^#\s+(.+)$/);
  if (!headingMatch) return body;

  const headingText = stripMarkdownLinks(headingMatch[1]).trim();
  const normalizedTitle = stripMarkdownLinks(pageTitle).trim();
  if (headingText !== normalizedTitle) return body;

  let nextIdx = firstIdx + 1;
  while (nextIdx < lines.length && lines[nextIdx].trim() === "") {
    nextIdx++;
  }
  return lines.slice(nextIdx).join("\n");
}
