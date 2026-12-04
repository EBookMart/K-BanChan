const SUPPORTED_LOCALES = ['ko', 'en', 'ja', 'zh', 'es', 'ar', 'ru', 'fr'] as const;

/**
 * next-intl의 Link(@/i18n/routing)에 전달할 때
 * 이미 붙어 있는 선행 /{locale} 접두어를 제거해 중복(/ko/ko/...)을 방지합니다.
 */
export function toInternalPath(url: string): string {
  if (!url) return '/';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('#')) {
    return url;
  }

  let normalized = url.startsWith('/') ? url : `/${url}`;
  const localePrefixRegex = new RegExp(`^/(?:${SUPPORTED_LOCALES.join('|')})(?=/|$)`);

  while (localePrefixRegex.test(normalized)) {
    normalized = normalized.replace(localePrefixRegex, '') || '/';
  }

  return normalized;
}

/**
 * 일반 <a> 태그나 JSON-LD 등 전체 로케일 경로가 필요한 곳에 사용합니다.
 * 이미 /{locale}이 포함되어 있어도 정확히 1번만 유지합니다.
 */
export function ensureLocalePath(url: string, locale: string): string {
  if (!url) return `/${locale}`;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('#')) {
    return url;
  }

  const internal = toInternalPath(url);
  return internal === '/' ? `/${locale}` : `/${locale}${internal}`;
}
