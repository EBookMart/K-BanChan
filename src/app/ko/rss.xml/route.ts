import { SITE_URL } from "@/lib/site";
import { getAllBanchan, getAllStaples } from "@/lib/banchan-v2";
import { getPublishedStories } from "@/lib/stories";
import { getAllCollections } from "@/lib/collections";

export const dynamic = "force-static";

interface RssEntry {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  sortTime: number;
}

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRssDate(dateStr?: string): { rfc822: string; ms: number } {
  const iso = dateStr && /^\d{4}-\d{2}-\d{2}/.test(dateStr) ? dateStr.slice(0, 10) : "2026-12-01";
  const d = new Date(`${iso}T09:00:00+09:00`);
  return { rfc822: d.toUTCString(), ms: d.getTime() };
}

export async function GET() {
  const entries: RssEntry[] = [];

  getAllBanchan("ko").forEach((item) => {
    const dt = toRssDate(item.published_date || item.modified_date);
    entries.push({
      title: `${item.name} 만드는 법과 유래`,
      link: `${SITE_URL}/ko/banchan/${item.slug}`,
      description: item.description || item.name,
      pubDate: dt.rfc822,
      sortTime: dt.ms,
    });
  });

  getAllStaples("ko").forEach((item) => {
    const dt = toRssDate(item.published_date || item.modified_date);
    entries.push({
      title: `${item.name} 만드는 법과 유래`,
      link: `${SITE_URL}/ko/staple/${item.slug}`,
      description: item.description || item.name,
      pubDate: dt.rfc822,
      sortTime: dt.ms,
    });
  });

  getPublishedStories("ko", true).forEach((story) => {
    const dt = toRssDate(story.published_date || story.modified_date);
    entries.push({
      title: story.title,
      link: `${SITE_URL}/ko/story/${story.slug}`,
      description: story.description || story.title,
      pubDate: dt.rfc822,
      sortTime: dt.ms,
    });
  });

  getAllCollections("ko", true).forEach((col) => {
    const dt = toRssDate(col.published_date || col.modified_date);
    entries.push({
      title: col.title,
      link: `${SITE_URL}/ko/hot/${col.slug}`,
      description: col.description || col.title,
      pubDate: dt.rfc822,
      sortTime: dt.ms,
    });
  });

  entries.sort((a, b) => b.sortTime - a.sortTime);
  const recent = entries.slice(0, 50);

  const itemsXml = recent
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
      <description>${escapeXml(item.description)}</description>
      <pubDate>${escapeXml(item.pubDate)}</pubDate>
    </item>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>K-BanChan - 한식과 반찬의 세계</title>
    <link>${SITE_URL}/ko</link>
    <atom:link href="${SITE_URL}/ko/rss.xml" rel="self" type="application/rss+xml"/>
    <description>한결미디어가 운영하는 글로벌 한식 반찬 분류 표준 플랫폼 K-BanChan의 최신 반찬·주식·스토리·큐레이션 소식</description>
    <language>ko</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
