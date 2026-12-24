import { translateWithOfflineGlossary } from './dramaGlossary';

export type TranslationSource = 'glossary' | 'mymemory-free' | 'offline-partial';

export interface TranslationResult {
  khmerText: string;
  source: TranslationSource;
  note?: string;
}

const translationCache = new Map<string, TranslationResult>();

/**
 * Queries MyMemory's free anonymous public translation endpoint (no API key required).
 * Automatically aborts after 8 seconds so mobile UI stays responsive.
 */
async function fetchMyMemoryFree(chineseText: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);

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

    // Guard against MyMemory rate-limit warning text returned inside translatedText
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
 * Translates Chinese thumbnail text into natural Khmer using a 100% free 2-layer strategy:
 * 1. Curated Offline Chinese Drama Glossary (instant, natural Cambodian phrasing, works offline)
 * 2. Free public MyMemory endpoint (no API key, no credit card) when mode === 'auto',
 *    with automatic offline fallback if disconnected or rate-limited.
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

  // Step 1: Always check our curated offline drama glossary first
  const glossaryPass = translateWithOfflineGlossary(cleaned);
  if (glossaryPass.exactMatch) {
    const res: TranslationResult = {
      khmerText: glossaryPass.khmer,
      source: 'glossary',
    };
    translationCache.set(cacheKey, res);
    return res;
  }

  // Step 2: If offline-only mode, return best glossary translation right away
  if (mode === 'offline-only') {
    const res: TranslationResult = {
      khmerText: glossaryPass.khmer || cleaned,
      source: 'offline-partial',
    };
    translationCache.set(cacheKey, res);
    return res;
  }

  // Step 3: Free public online translation (no API key needed)
  const onlineResult = await fetchMyMemoryFree(cleaned);
  if (onlineResult) {
    const res: TranslationResult = {
      khmerText: onlineResult,
      source: 'mymemory-free',
    };
    translationCache.set(cacheKey, res);
    return res;
  }

  // Step 4: Graceful fallback to offline glossary when offline or daily free quota reached
  return {
    khmerText: glossaryPass.khmer || cleaned,
    source: 'offline-partial',
  };
}
