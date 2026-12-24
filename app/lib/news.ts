import Parser from 'rss-parser';
import fs from 'fs';
import path from 'path';
import os from 'os';

export interface NewsItem {
  isOriginal?: boolean;
  slug: string;
  title: string;
  link: string;
  pubDate: string;
  source: string;
  category: 'national' | 'international';
  snippet?: string;
  content?: string;
  image: string;
}

type CustomItem = {
  'media:content'?: { $?: { url?: string } };
  'media:thumbnail'?: { $?: { url?: string } };
  'content:encoded'?: string;
};

const parser: Parser<Record<string, unknown>, CustomItem> = new Parser({
  timeout: 8000,
  customFields: {
    item: ['media:content', 'media:thumbnail', 'content:encoded'],
  },
});

const FEEDS = {
  national: [
    { name: 'Onlinekhabar', url: 'https://www.onlinekhabar.com/feed' },
    { name: 'Setopati', url: 'https://www.setopati.com/feed' },
    { name: 'The Himalayan Times', url: 'https://thehimalayantimes.com/feed/' },
  ],
  international: [
    { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  ],
};

const FALLBACK_IMAGE = '/logo.png';

function extractImage(item: Parser.Item & CustomItem): string {
  if (item.enclosure?.url) return item.enclosure.url;
  if (item['media:content']?.$?.url) return item['media:content'].$.url;
  if (item['media:thumbnail']?.$?.url) return item['media:thumbnail'].$.url;

  const html = item['content:encoded'] || item.content || '';
  const match = html.match(/<img[^>]+src="([^">]+)"/i);
  if (match?.[1]) return match[1];

  return FALLBACK_IMAGE;
}

function extractFullText(item: Parser.Item & CustomItem): string {
  const raw = item['content:encoded'] || item.content || item.contentSnippet || '';
  return raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function fetchFeedGroup(
  feeds: { name: string; url: string }[],
  category: 'national' | 'international'
): Promise<NewsItem[]> {
  const results = await Promise.allSettled(
    feeds.map(async (feed): Promise<NewsItem[]> => {
      const parsed = await parser.parseURL(feed.url);
      return (parsed.items || []).slice(0, 10).map((item) => ({
        slug: Buffer.from(item.link || item.title || 'news').toString('base64url').slice(0, 32),
        title: item.title || 'Untitled',
        link: (item.link || '#').trim(),
        pubDate: item.isoDate || item.pubDate || new Date().toISOString(),
        source: feed.name,
        category,
        snippet: item.contentSnippet?.slice(0, 160) || undefined,
        content: extractFullText(item),
        image: extractImage(item),
      }));
    })
  );

  return results
    .filter((res): res is PromiseFulfilledResult<NewsItem[]> => res.status === 'fulfilled')
    .flatMap((res) => res.value);
}

export async function getLatestNews(category?: 'national' | 'international') {
  const national =
    !category || category === 'national'
      ? await fetchFeedGroup(FEEDS.national, 'national')
      : [];

  const international =
    !category || category === 'international'
      ? await fetchFeedGroup(FEEDS.international, 'international')
      : [];

  return [...national, ...international].sort(
    (a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
  );
}

interface RawPublishedItem {
  id?: string | number;
  slug?: string;
  title?: string;
  summary?: string;
  content?: string;
  date?: string;
  pubDate?: string;
  time?: string;
  category?: string;
  imageUrl?: string;
  image?: string;
}

export function getPublishedArticles(): NewsItem[] {
  const pathsToCheck =
    process.env.NODE_ENV === 'production'
      ? [path.join(os.tmpdir(), 'news-db.json'), path.join(process.cwd(), 'news-db.json')]
      : [path.join(process.cwd(), 'news-db.json')];

  for (const filePath of pathsToCheck) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const list: RawPublishedItem[] = Array.isArray(raw) ? raw : raw.articles || [];

      return list.map((item, idx) => ({
        slug: item.slug || `pub-${item.id ?? idx}`,
        title: item.title || 'Untitled',
        snippet: item.summary || item.content?.slice(0, 180) || '',
        content: item.content || item.summary || '',
        link: '',
        source: 'Hamro Khabar',
        pubDate: item.pubDate || item.date || item.time || new Date().toISOString(),
        category: item.category === 'International' ? 'international' : 'national',
        image: item.imageUrl || item.image || '/logo.png',
        isOriginal: true,
      }));
    } catch {
      continue;
    }
  }
  return [];
}

export async function getArticleBySlug(slug: string): Promise<NewsItem | undefined> {
  const decoded = decodeURIComponent(slug);

  const published = getPublishedArticles();
  const localMatch = published.find((a) => a.slug === decoded || a.slug === slug);
  if (localMatch) return localMatch;

  const rssArticles = await getLatestNews();
  return rssArticles.find((a) => a.slug === decoded || a.slug === slug);
}