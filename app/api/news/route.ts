import { NextRequest, NextResponse } from 'next/server';
import { getLatestNews } from '@/app/lib/news';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get('category');

    const category =
      categoryParam === 'national' || categoryParam === 'international'
        ? categoryParam
        : undefined;

    const rawArticles = await getLatestNews(category);

   const articles = rawArticles.map((item, index) => ({
      id: item.link || `news-${index}`,
      title: item.title,
      summary: item.snippet || '',
      snippet: item.snippet || '',
      link: item.link,
      source: item.source,
      pubDate: item.pubDate,
      date: new Date(item.pubDate).toLocaleDateString(),
      category: item.category === 'national' ? 'National' : 'International',
      image: item.image,
      imageUrl: item.image,
    }));
    return NextResponse.json(articles, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
      },
    });
  } catch (error) {
    console.error('Failed to fetch RSS feeds:', error);
    return NextResponse.json([], { status: 500 });
  }
}