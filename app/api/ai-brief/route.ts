import { NextRequest, NextResponse } from 'next/server';

const memoryCache = new Map<string, { summary: string; highlights: string[]; context: string }>();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get('title') || '').trim();
  const snippet = (searchParams.get('snippet') || '').slice(0, 600).trim();
  const source = (searchParams.get('source') || 'News Wire').trim();

  if (!title) {
    return NextResponse.json({ error: 'Missing title' }, { status: 400 });
  }

  const cacheKey = `${source}:${title}`;
  if (memoryCache.has(cacheKey)) {
    return NextResponse.json(memoryCache.get(cacheKey), {
      headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600' },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        summary: snippet || title,
        highlights: [title],
        context: `Reported by ${source}. Full original coverage is linked below.`,
      },
      { status: 200 }
    );
  }

  const prompt = `You are an editor for Hamro Khabar, a Nepali and international news portal.
Write a completely original, copyright-safe news brief based ONLY on the headline and excerpt below.

Rules:
- Reply in the SAME language as the headline (Nepali if Nepali, English if English).
- Rewrite in fresh, neutral journalistic language. Do NOT copy sentences verbatim.
- Do NOT invent quotes, numbers, names, or unverified facts beyond what is provided.
- Return valid JSON ONLY with this exact shape:
{
  "summary": "2-3 concise sentences explaining the core news clearly",
  "highlights": ["Point 1", "Point 2", "Point 3"],
  "context": "1-2 sentences giving brief, general background on why this topic matters"
}

Headline: ${title}
Excerpt: ${snippet || 'No excerpt provided.'}
Source: ${source}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(text);

    const result = {
      summary: parsed.summary || snippet || title,
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      context: parsed.context || '',
    };

    memoryCache.set(cacheKey, result);

    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600' },
    });
  } catch (error) {
    console.error('AI brief generation failed:', error);
    return NextResponse.json(
      {
        summary: snippet || title,
        highlights: [],
        context: '',
      },
      { status: 200 }
    );
  }
}