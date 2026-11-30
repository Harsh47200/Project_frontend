import type { NextApiRequest, NextApiResponse } from "next";

const translationCache = new Map<string, string>();
const MAX_CHUNK_CHARS = 1800;
const MAX_CHUNK_ITEMS = 20;
const SEPARATOR = "\n@@MNT@@\n";

async function fetchGoogleTranslate(text: string, targetLang: string): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(text)}`;

  const response = await fetch(url, {
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`Translation upstream error: ${response.status}`);
  }

  const data = await response.json();
  return Array.isArray(data?.[0])
    ? data[0].map((segment: [string]) => segment?.[0] ?? "").join("")
    : text;
}

async function translateSingle(text: string, targetLang: string): Promise<string> {
  if (!text || !text.trim() || targetLang === "en") return text;

  const cacheKey = `${targetLang}::${text}`;
  const cached = translationCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const result = (await fetchGoogleTranslate(text, targetLang)) || text;
  translationCache.set(cacheKey, result);
  return result;
}

async function translateChunk(chunk: string[], targetLang: string): Promise<string[]> {
  if (chunk.length === 1) {
    return [await translateSingle(chunk[0], targetLang)];
  }

  // Try translating the whole chunk in a single upstream request
  try {
    const joined = chunk.join(SEPARATOR);
    const translatedJoined = await fetchGoogleTranslate(joined, targetLang);
    const parts = translatedJoined.split(/\s*@@MNT@@\s*/);

    if (parts.length === chunk.length) {
      return chunk.map((src, idx) => {
        const result = parts[idx]?.trim() ? parts[idx] : src;
        translationCache.set(`${targetLang}::${src}`, result);
        return result;
      });
    }
  } catch {
    // Fall back to per-item translation below
  }

  return Promise.all(chunk.map((item) => translateSingle(item, targetLang)));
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
    const results: string[] = new Array(texts.length);
    const uncachedMap = new Map<string, number[]>();

    texts.forEach((item, idx) => {
      const str = typeof item === "string" ? item : String(item);
      if (!str.trim()) {
        results[idx] = str;
        return;
      }
      const cached = translationCache.get(`${targetLang}::${str}`);
      if (cached !== undefined) {
        results[idx] = cached;
        return;
      }
      const indices = uncachedMap.get(str) ?? [];
      indices.push(idx);
      uncachedMap.set(str, indices);
    });

    const uniqueUncached = Array.from(uncachedMap.keys());
    if (uniqueUncached.length > 0) {
      // Group uncached strings into size-bounded chunks and translate chunks in parallel
      const chunks: string[][] = [];
      let currentChunk: string[] = [];
      let currentChars = 0;

      for (const text of uniqueUncached) {
        if (
          currentChunk.length > 0 &&
          (currentChunk.length >= MAX_CHUNK_ITEMS ||
            currentChars + text.length > MAX_CHUNK_CHARS)
        ) {
          chunks.push(currentChunk);
          currentChunk = [];
          currentChars = 0;
        }
        currentChunk.push(text);
        currentChars += text.length + SEPARATOR.length;
      }
      if (currentChunk.length > 0) {
        chunks.push(currentChunk);
      }

      const chunkResults = await Promise.all(
        chunks.map((chunk) => translateChunk(chunk, targetLang))
      );

      chunks.forEach((chunk, cIdx) => {
        chunk.forEach((src, iIdx) => {
          const translated = chunkResults[cIdx][iIdx] || src;
          const indices = uncachedMap.get(src) ?? [];
          for (const idx of indices) {
            results[idx] = translated;
          }
        });
      });
    }

    return res.status(200).json({ translations: results });
  } catch (error) {
    console.error("Dynamic translation error:", error);
    return res.status(502).json({ error: "Failed to translate content" });
  }
}
