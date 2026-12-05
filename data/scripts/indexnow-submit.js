const { execSync } = require('child_process');

const HOST = 'k-banchan.net';
const KEY = '8f4e2a9c1b7d406e9a3c5f8d2b1e7a04';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

function readGitJson(ref, filePath) {
  try {
    const out = execSync(`git show ${ref}:${filePath}`, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    return JSON.parse(out);
  } catch {
    return null;
  }
}

function mapBySlug(arr) {
  const m = new Map();
  if (!Array.isArray(arr)) return m;
  for (const item of arr) {
    if (item && item.slug) m.set(item.slug, item);
  }
  return m;
}

function getDiffChangedUrls() {
  const args = process.argv.slice(2).filter((a) => a.startsWith('http'));
  if (args.length > 0) return args;

  const changed = new Set();

  // 1. Compare banchan.json (banchan + staple) between HEAD~1 and HEAD
  const oldBanchan = mapBySlug(readGitJson('HEAD~1', 'data/generated/banchan.json'));
  const newBanchan = mapBySlug(readGitJson('HEAD', 'data/generated/banchan.json'));
  for (const [slug, item] of newBanchan.entries()) {
    if (item.is_published !== true) continue;
    const prev = oldBanchan.get(slug);
    const prevHash = prev ? JSON.stringify(prev) : '';
    const currHash = JSON.stringify(item);
    if (!prev || prev.is_published !== true || prevHash !== currHash) {
      const section = item.course === 'staple' ? 'staple' : 'banchan';
      for (const loc of item.availableLocales || ['ko']) {
        changed.add(`https://${HOST}/${loc}/${section}/${slug}`);
      }
    }
  }

  // 2. Compare stories.json
  const oldStories = mapBySlug(readGitJson('HEAD~1', 'data/generated/stories.json'));
  const newStories = mapBySlug(readGitJson('HEAD', 'data/generated/stories.json'));
  for (const [slug, item] of newStories.entries()) {
    if (item.status !== 'published' || item.is_published !== true) continue;
    const prev = oldStories.get(slug);
    if (!prev || prev.is_published !== true || JSON.stringify(prev) !== JSON.stringify(item)) {
      for (const loc of Object.keys(item.translations || {})) {
        if (item.translations[loc]?.body) {
          changed.add(`https://${HOST}/${loc}/story/${slug}`);
        }
      }
    }
  }

  // 3. Compare collections.json
  const oldCols = mapBySlug(readGitJson('HEAD~1', 'data/generated/collections.json'));
  const newCols = mapBySlug(readGitJson('HEAD', 'data/generated/collections.json'));
  for (const [slug, item] of newCols.entries()) {
    if (item.status !== 'published' || item.is_published !== true) continue;
    const prev = oldCols.get(slug);
    if (!prev || prev.is_published !== true || JSON.stringify(prev) !== JSON.stringify(item)) {
      for (const loc of Object.keys(item.translations || {})) {
        if (item.translations[loc]?.body) {
          changed.add(`https://${HOST}/${loc}/hot/${slug}`);
        }
      }
    }
  }

  // 4. If sitemap.ts changed in HEAD, also include newly added sitemap URLs vs previous commit
  try {
    const diffFiles = execSync('git diff --name-only HEAD~1 HEAD', { encoding: 'utf8' });
    if (diffFiles.includes('src/app/sitemap.ts')) {
      changed.add(`https://${HOST}/ko/rss.xml`);
    }
  } catch {}

  return [...changed];
}

async function filterByLiveSitemap(candidates) {
  if (candidates.length === 0) return [];
  const res = await fetch(`https://${HOST}/sitemap.xml?v=${Date.now()}`);
  if (!res.ok) return candidates;
  const xml = await res.text();
  const liveSet = new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]));
  return candidates.filter((u) => liveSet.has(u) || u.endsWith('/rss.xml'));
}

async function submitIndexNow(urlList) {
  if (urlList.length === 0) {
    console.log('[IndexNow] 직전 커밋 대비 새로 공개되거나 수정된 URL이 없어 전송을 건너뜁니다.');
    return;
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  console.log(`[IndexNow] ${urlList.length}개 변경 URL 전송 중:`);
  for (const u of urlList) console.log(' -', u);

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

(async () => {
  const candidates = getDiffChangedUrls();
  const finalUrls = await filterByLiveSitemap(candidates);
  await submitIndexNow(finalUrls);
})().catch((err) => {
  console.error('[IndexNow 오류]', err);
  process.exit(1);
});
