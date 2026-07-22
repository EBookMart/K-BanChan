import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: [
          'GPTBot',
          'Google-Extended',
          'CCBot',
          'anthropic-ai',
          'ClaudeBot',
          'Applebot-Extended',
          'Bytespider',
          'Meta-ExternalAgent',
          'Amazonbot'
        ],
        disallow: '/',
      },
      {
        userAgent: [
          'OAI-SearchBot',
          'ChatGPT-User',
          'PerplexityBot',
          'Perplexity-User',
          'Claude-User',
          'Claude-SearchBot',
          'Googlebot',
          'Bingbot',
          'DuckDuckBot',
          'Yeti',
          'Daum',
          'YandexBot',
          'Baiduspider'
        ],
        allow: '/',
      }
    ],
    sitemap: 'https://k-banchan.net/sitemap.xml',
  };
}
