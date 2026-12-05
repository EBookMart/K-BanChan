const HOST = 'k-banchan.net';
const KEY = '8f4e2a9c1b7d406e9a3c5f8d2b1e7a04';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

function parseSitemapUrls(xml: string): Map<string, string> {
  const map = new Map<string, string>();
  const urlBlocks = xml.match(/<url>[\s\S]*?<\/url>/g) || [];
  for (const block of urlBlocks) {
    const locMatch = block.match(/<loc>(.*?)<\/loc>/);
    const modMatch = block.match(/<lastmod>(.*?)<\/lastmod>/);
    if (locMatch) {
      map.set(locMatch[1], modMatch ? modMatch[1].slice(0, 10) : '');
    }
  }
  return map;
}

async function getRecentlyChangedUrls(): Promise<string[]> {
  const args = process.argv.slice(2).filter((a) => a.startsWith('http'));
  if (args.length > 0) return args;

  const res = await fetch(`https://${HOST}/sitemap.xml?v=${Date.now()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch sitemap.xml: HTTP ${res.status}`);
  }
  const xml = await res.text();
  const urlMap = parseSitemapUrls(xml);

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  return [...urlMap.entries()]
    .filter(([, lastmod]) => lastmod === today)
    .map(([url]) => url);
}

async function submitIndexNow(urlList: string[]) {
  if (urlList.length === 0) {
    console.log('[IndexNow] 오늘 새로 공개되거나 수정된 URL이 없어 전송을 건너뜁니다.');
    return;
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  console.log(`[IndexNow] ${urlList.length}개 URL 전송 중...`);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  console.log(`[IndexNow] 응답 HTTP ${res.status}: ${text || 'OK'}`);
  if (!res.ok) {
    throw new Error(`IndexNow submission failed with status ${res.status}`);
  }
}

getRecentlyChangedUrls()
  .then((urls) => submitIndexNow(urls))
  .catch((err) => {
    console.error('[IndexNow 오류]', err);
    process.exit(1);
  });
