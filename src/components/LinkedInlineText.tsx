import React from "react";
import { Link } from "@/i18n/routing";
import { toInternalPath } from "@/lib/locale-url";

interface LinkedInlineTextProps {
  text: string;
  linkClassName?: string;
}

/**
 * [표시텍스트](URL) 형식의 마크다운 인라인 링크를 안전하게 렌더링합니다.
 * next-intl의 Link를 사용하며 toInternalPath로 중복 locale(/ko/ko/...)을 방지합니다.
 */
export default function LinkedInlineText({
  text,
  linkClassName = "text-emerald-400 hover:underline font-semibold decoration-emerald-500/50 underline-offset-4",
}: LinkedInlineTextProps) {
  if (!text) return null;

  const parts: React.ReactNode[] = [];
  const regex = /\[(.*?)\]\((.*?)\)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(
        <React.Fragment key={`t-${lastIdx}`}>
          {text.substring(lastIdx, match.index)}
        </React.Fragment>
      );
    }
    const label = match[1];
    const rawHref = match[2];
    parts.push(
      <Link
        key={`l-${match.index}`}
        href={toInternalPath(rawHref)}
        className={linkClassName}
      >
        {label}
      </Link>
    );
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    parts.push(
      <React.Fragment key={`t-${lastIdx}`}>
        {text.substring(lastIdx)}
      </React.Fragment>
    );
  }

  return <>{parts}</>;
}
