import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import os from "os";

interface CommentItem {
  id: number;
  author: string;
  text: string;
  time: string;
}

interface NewsItem {
  id: number;
  title: string;
  category: "Technology" | "Education" | "Business" | "Politics" | "Sports";
  summary: string;
  imageUrl: string;
  author: string;
  isBreaking: boolean;
  time: string;
  likes: number;
  views: number;
  comments: CommentItem[];
}

const DB_FILE_PATH =
  process.env.NODE_ENV === "production"
    ? path.join(os.tmpdir(), "news-db.json")
    : path.join(process.cwd(), "news-db.json");

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries = 2
): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, options);

    // Return immediately if it succeeded, isn't a temporary error, or we ran out of retries
    if (
      res.ok ||
      (res.status !== 503 && res.status !== 429) ||
      attempt === retries
    ) {
      return res;
    }

    const delayMs = (attempt + 1) * 1500;
    console.warn(
      `Gemini API returned ${res.status}. Retrying in ${delayMs}ms (attempt ${attempt + 1}/${retries})...`
    );
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  throw new Error("Max retries reached");
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const topic = body.topic;
    const category = body.category || "Technology";

    if (!topic) {
      return NextResponse.json({ error: "Topic is required" }, { status: 400 });
    }

    const prompt = `Write an original, objective news report for a Nepali news portal called Hamro Khabar about: "${topic}" (Category: ${category}).
Return ONLY valid JSON with this exact shape:
{
  "title": "A clear, engaging news headline",
  "summary": "A well-written 2-3 paragraph original news article"
}`;

    const geminiRes = await fetchWithRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error("Gemini API Error:", errText);
      return NextResponse.json(
        { error: "Gemini API request failed" },
        { status: 502 }
      );
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(
        { error: "Empty response from Gemini" },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText);
    const generatedTitle = parsed.title || `News Report: ${topic}`;
    const generatedSummary = parsed.summary || rawText;

    const randomImages = [
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=85",
    ];
    const imageUrl =
      randomImages[Math.floor(Math.random() * randomImages.length)];

    const newArticle: NewsItem = {
      id: Date.now(),
      title: generatedTitle,
      category: category,
      summary: generatedSummary,
      imageUrl: imageUrl,
      author: "Hamro AI Reporter",
      isBreaking: true,
      time: "Just now",
      likes: 1,
      views: 5,
      comments: [
        {
          id: Date.now() + 1,
          author: "System Bot",
          text: `Automatically synthesized via Gemini AI on "${topic}".`,
          time: "Just now",
        },
      ],
    };

    let articles: NewsItem[] = [];
    try {
      const fileData = await fs.readFile(DB_FILE_PATH, "utf-8");
      articles = JSON.parse(fileData);
    } catch {
      articles = [];
    }

    const updatedArticles = [newArticle, ...articles];
    await fs.writeFile(DB_FILE_PATH, JSON.stringify(updatedArticles, null, 2));

    return NextResponse.json(newArticle, { status: 201 });
  } catch (err) {
    console.error("AI Generation Error:", err);
    return NextResponse.json(
      { error: "Failed to generate AI article" },
      { status: 500 }
    );
  }
}