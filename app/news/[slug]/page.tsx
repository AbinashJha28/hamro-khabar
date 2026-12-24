import AiNewsBrief from '../../components/AiNewsBrief';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';

const SITE_URL = 'https://hamro-khabar.vercel.app';

interface Article {
  slug?: string;
  id?: string | number;
  title: string;
  snippet?: string;
  content?: string;
  source?: string;
  pubDate?: string;
  image?: string;
  link?: string;
  isOriginal?: boolean;
}

interface NewsModule {
  getArticleBySlug?: (slug: string) => Article | null | Promise<Article | null>;
  getNewsArticleBySlug?: (slug: string) => Article | null | Promise<Article | null>;
  getArticle?: (slug: string) => Article | null | Promise<Article | null>;
  getNewsBySlug?: (slug: string) => Article | null | Promise<Article | null>;
  getNewsArticles?: () => Article[] | Promise<Article[]>;
  getAllNews?: () => Article[] | Promise<Article[]>;
  getArticles?: () => Article[] | Promise<Article[]>;
  fetchNews?: () => Article[] | Promise<Article[]>;
}

async function getArticleBySlug(slug: string): Promise<Article | null> {
  const news = (await import('../../lib/news')) as unknown as NewsModule;

  const finderNames: Array<
    'getArticleBySlug' | 'getNewsArticleBySlug' | 'getArticle' | 'getNewsBySlug'
  > = [
    'getArticleBySlug',
    'getNewsArticleBySlug',
    'getArticle',
    'getNewsBySlug',
  ];

  for (const name of finderNames) {
    const finder = news[name];
    if (typeof finder === 'function') {
      const article = await finder(slug);
      if (article) return article;
    }
  }

  const listNames: Array<'getNewsArticles' | 'getAllNews' | 'getArticles' | 'fetchNews'> = [
    'getNewsArticles',
    'getAllNews',
    'getArticles',
    'fetchNews',
  ];
  for (const name of listNames) {
    const getList = news[name];
    if (typeof getList === 'function') {
      const articles = await getList();
      if (Array.isArray(articles)) {
        const article = articles.find((item: Article) =>
          item.slug === slug ||
          item.id?.toString() === slug
        );
        if (article) return article;
      }
    }
  }

  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: 'Hamro Khabar' };

  return {
    title: `${article.title} | Hamro Khabar`,
    description: article.snippet || article.title,
    openGraph: {
      title: article.title,
      description: article.snippet || article.title,
      url: `${SITE_URL}/news/${slug}`,
      siteName: 'Hamro Khabar',
      images: article.image ? [{ url: article.image }] : [],
      type: 'article',
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const shareUrl = `${SITE_URL}/news/${encodeURIComponent(slug)}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${article.title}\n\n${shareUrl}`)}`;
  const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        ← Back to Hamro Khabar
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{article.title}</h1>
      <p className="mt-2 text-sm text-gray-500">
        {article.source} • {article.pubDate}
      </p>
      {article.image && (
        <Image
          src={article.image}
          alt={article.title}
          width={1200}
          height={675}
          sizes="(max-width: 768px) 100vw, 768px"
          className="my-6 w-full rounded-lg object-cover"
        />
      )}

      {article.isOriginal ? (
        <article className="my-6 space-y-4 text-base md:text-lg leading-relaxed text-neutral-100 whitespace-pre-line">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-red-600/20 text-red-400">
            Hamro Khabar Original
          </span>
          <div>{article.content || article.snippet}</div>
        </article>
      ) : (
        <>
          {(article.content || article.snippet) && (
            <p className="my-5 text-base md:text-lg leading-relaxed text-neutral-200 whitespace-pre-line">
              {article.content || article.snippet}
            </p>
          )}
          <AiNewsBrief
            title={article.title}
            snippet={article.content || article.snippet}
            source={article.source || 'Hamro Khabar'}
          />
        </>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {!article.isOriginal && article.link && (
  <a
    href={article.link}
    target="_blank"
    rel="noopener noreferrer"
    className="px-4 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-sm transition"
  >
    Original Source: {article.source} ↗
  </a>
)}
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
        >
          Share on WhatsApp
        </a>
        <a
          href={fbUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded bg-blue-800 px-4 py-2 text-white hover:bg-blue-900"
        >
          Share on Facebook
        </a>
      </div>
    </main>
  );
}