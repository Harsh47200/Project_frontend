import type { NextApiRequest, NextApiResponse } from "next";

const translationCache = new Map<string, string>();

async function translateText(text: string, targetLang: string): Promise<string> {
  if (!text || !text.trim() || targetLang === "en") return text;

  const cacheKey = `${targetLang}::${text}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(text)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Translation upstream error: ${response.status}`);
  }

  const data = await response.json();
  const translated = Array.isArray(data?.[0])
    ? data[0].map((segment: [string]) => segment?.[0] ?? "").join("")
    : text;

  const result = translated || text;
  translationCache.set(cacheKey, result);
  return result;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { targetLang, texts } = req.body as {
    targetLang?: string;
    texts?: unknown;
  };

  if (!targetLang || typeof targetLang !== "string" || !Array.isArray(texts)) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  if (targetLang === "en") {
    return res.status(200).json({ translations: texts });
  }

  try {
    const concurrency = 12;
    const results: string[] = new Array(texts.length);

    for (let i = 0; i < texts.length; i += concurrency) {
      const batch = texts.slice(i, i + concurrency);
      const translatedBatch = await Promise.all(
        batch.map((item) =>
          typeof item === "string" ? translateText(item, targetLang) : String(item)
        )
      );
      for (let j = 0; j < translatedBatch.length; j++) {
        results[i + j] = translatedBatch[j];
      }
    }

    return res.status(200).json({ translations: results });
  } catch (error) {
    console.error("Dynamic translation error:", error);
    return res.status(502).json({ error: "Failed to translate content" });
  }
}

