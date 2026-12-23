import { NextRequest, NextResponse } from 'next/server';
import { getLatestNews } from '@/app/lib/news';


type Category =
  | 'Technology'
  | 'Education'
  | 'Sports'
  | 'National'
  | 'International'
  | 'Business';

function detectCategory(
  title: string,
  snippet: string,
  fallback: 'National' | 'International'
): Category {
  const text = `${title} ${snippet}`.toLowerCase();

  // Sports (English + Nepali keywords)
  if (
    /cricket|football|soccer|golf|odi|t20|world cup|ipl|psl|fifa|tennis|match|tournament|olympic|खेल|क्रिकेट|फुटबल|गल्फ|प्रतियोगिता|विश्वकप|लिग/.test(
      text
    )
  ) {
    return 'Sports';
  }

  // Technology (English + Nepali keywords)
  if (
    /tech|ai |artificial intelligence|cyber|software|app |iphone|android|google|apple|microsoft|startup|internet|5g|robot|प्रविधि|साइबर|इन्टरनेट|मोबाइल|एआई|डिजिटल/.test(
      text
    )
  ) {
    return 'Technology';
  }

  // Education (English + Nepali keywords)
  if (
    /school|college|university|student|exam|scholarship|teacher|campus|loksewa|tu |see |शिक्षा|विद्यालय|कलेज|विश्वविद्यालय|विद्यार्थी|परीक्षा|क्याम्पस|लोकसेवा/.test(
      text
    )
  ) {
    return 'Education';
  }

  // Business (English + Nepali keywords)
  if (
    /business|economy|bank|nepse|share|stock|market|trade|tax|loan|insurance|billion|million|dollar|अर्थ|बैंक|नेप्से|सेयर|बजार|व्यवसाय|उद्योग|बीमा|ऋण|करोड|अर्ब/.test(
      text
    )
  ) {
    return 'Business';
  }

  return fallback;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get('category');

    const feedFilter =
      categoryParam === 'national' || categoryParam === 'international'
        ? categoryParam
        : undefined;

    const rawArticles = await getLatestNews(feedFilter);

    const articles = rawArticles.map((item, index) => {
      const baseCategory =
        item.category === 'national' ? 'National' : 'International';

      return {
        id: item.link || `news-${index}`,
        slug: item.slug,
        title: item.title,
        summary: item.snippet || '',
        snippet: item.snippet || '',
        content: item.content || item.snippet || '',
        link: item.link,
        source: item.source,
        pubDate: item.pubDate,
        date: new Date(item.pubDate).toLocaleDateString(),
        category: detectCategory(item.title, item.snippet || '', baseCategory),
        image: item.image,
        imageUrl: item.image,
      };return {
        id: item.link || `news-${index}`,
        slug: item.slug,
        title: item.title,
        summary: item.snippet || '',
        snippet: item.snippet || '',
        content: item.content || item.snippet || '',
        link: item.link,
        source: item.source,
        pubDate: item.pubDate,
        date: new Date(item.pubDate).toLocaleDateString(),
        category: detectCategory(item.title, item.snippet || '', baseCategory),
        image: item.image,
        imageUrl: item.image,
      };
      
    });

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