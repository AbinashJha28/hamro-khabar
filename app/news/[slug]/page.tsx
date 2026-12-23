import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getArticleBySlug } from '../../lib/news';

const SITE_URL = 'https://hamro-khabar.vercel.app';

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
      {article.snippet && (
        <p className="text-lg leading-relaxed text-gray-800 whitespace-pre-line">
  {article.content || article.snippet}
</p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={article.link}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Read full story on {article.source}
        </a>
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