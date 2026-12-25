import { stripLeftoverChinese, translateWithOfflineGlossary } from './dramaGlossary';

export type TranslationSource = 'glossary' | 'mymemory-free' | 'offline-partial';

export interface TranslationResult {
  khmerText: string;
  source: TranslationSource;
  note?: string;
}

const translationCache = new Map<string, TranslationResult>();

/**
 * Queries MyMemory's free anonymous public translation endpoint (no API key required).
 */
async function fetchMyMemoryFree(chineseText: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      chineseText
    )}&langpair=zh-CN|km`;
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) return null;

    const json = (await response.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };

    if (json.responseStatus !== 200) return null;

    const translated = json.responseData?.translatedText?.trim();
    if (!translated) return null;

    if (
      translated.toUpperCase().includes('MYMEMORY WARNING') ||
      translated.toUpperCase().includes('QUERY LENGTH LIMIT')
    ) {
      return null;
    }

    return translated;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Secondary free open-source public translation fallback (Lingva public mirrors).
 */
async function fetchLingvaFree(chineseText: string): Promise<string | null> {
  const mirrors = ['https://lingva.ml', 'https://lingva.lunar.icu'];
  for (const base of mirrors) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const url = `${base}/api/v1/zh/km/${encodeURIComponent(chineseText)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) continue;
      const data = (await res.json()) as { translation?: string };
      const text = data.translation?.trim();
      if (text && /[\u1780-\u17FF]/.test(text)) {
        return text;
      }
    } catch {
      // Try next mirror silently
    } finally {
      window.clearTimeout(timer);
    }
  }
  return null;
}

/**
 * Translates Chinese poster title text into clean Khmer (ZERO leftover Chinese characters).
 * 1. Curated Offline Chinese Drama Glossary (instant, natural Cambodian phrasing)
 * 2. Free public MyMemory -> Lingva open-source fallback when mode === 'auto'
 * 3. Strips any untranslated stray Chinese glyphs so posters show ONLY Khmer text!
 */
export async function translateChineseToKhmer(
  chineseText: string,
  mode: 'auto' | 'offline-only'
): Promise<TranslationResult> {
  const cleaned = chineseText.trim();
  if (!cleaned) {
    return { khmerText: '', source: 'glossary' };
  }

  const cacheKey = `${mode}::${cleaned}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  // Step 1: Curated offline drama glossary
  const glossaryPass = translateWithOfflineGlossary(cleaned);
  if (glossaryPass.exactMatch) {
    const res: TranslationResult = {
      khmerText: stripLeftoverChinese(glossaryPass.khmer),
      source: 'glossary',
    };
    translationCache.set(cacheKey, res);
    return res;
  }

  // Step 2: Offline-only mode
  if (mode === 'offline-only') {
    const khmerOnly = stripLeftoverChinese(glossaryPass.khmer);
    const res: TranslationResult = {
      khmerText: khmerOnly,
      source: 'offline-partial',
    };
    translationCache.set(cacheKey, res);
    return res;
  }

  // Step 3: Free public online endpoints (MyMemory, then Lingva open-source mirror)
  const onlineResult =
    (await fetchMyMemoryFree(cleaned)) ?? (await fetchLingvaFree(cleaned));
  if (onlineResult) {
    const khmerOnly = stripLeftoverChinese(onlineResult);
    if (khmerOnly) {
      const res: TranslationResult = {
        khmerText: khmerOnly,
        source: 'mymemory-free',
      };
      translationCache.set(cacheKey, res);
      return res;
    }
  }

  // Step 4: Graceful fallback — strip stray Chinese so no raw Chinese leaks onto poster
  const fallbackKhmer = stripLeftoverChinese(glossaryPass.khmer);
  return {
    khmerText: fallbackKhmer,
    source: 'offline-partial',
  };
}
