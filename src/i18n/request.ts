import {getRequestConfig} from 'next-intl/server';
import {routing} from './routing';

export default getRequestConfig(async ({requestLocale}) => {
  // URL의 [locale] 세그먼트 또는 setRequestLocale()로 설정된 로케일을 가져옵니다.
  let locale = await requestLocale;

  // 로케일이 없거나 지원 언어 목록에 없으면 기본 언어(ko)로 안전하게 폴백합니다.
  if (!locale || !(routing.locales as readonly string[]).includes(locale)) {
    locale = routing.defaultLocale;
  }

  return {
    locale,
    // 알맞은 번역 json 데이터를 import하여 제공합니다.
    messages: (await import(`../messages/${locale}.json`)).default
  };
});
