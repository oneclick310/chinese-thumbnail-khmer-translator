import { stripLeftoverChinese, translateWithOfflineGlossary } from './dramaGlossary';

export type TranslationSource = 'glossary' | 'mymemory-free' | 'offline-partial';

export interface TranslationResult {
  khmerText: string;
  source: TranslationSource;
  note?: string;
}

const translationCache = new Map<string, TranslationResult>();

/**
 * Primary free CORS-enabled neural translator (no API key, no credit card).
 * Translates any full Chinese drama title cleanly into natural Khmer.
 */
async function fetchFreeGoogleTranslate(chineseText: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=km&dt=t&q=${encodeURIComponent(
      chineseText
    )}`;
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) return null;

    const json = (await response.json()) as unknown;
    if (!Array.isArray(json) || !Array.isArray(json[0])) return null;

    const translatedParts: string[] = [];
    for (const segment of json[0] as unknown[]) {
      if (Array.isArray(segment) && typeof segment[0] === 'string') {
        translatedParts.push(segment[0]);
      }
    }

    // Clean zero-width spaces (\u200B) that Google Translate sometimes inserts between Khmer words
    const joined = translatedParts
      .join('')
      .replace(/\u200B/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    return joined && /[\u1780-\u17FF]/.test(joined) ? joined : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Secondary free anonymous public translation fallback (MyMemory).
 */
async function fetchMyMemoryFree(chineseText: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);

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

    return translated.replace(/\u200B/g, '').trim();
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Translates a single Chinese line into accurate, natural Khmer.
 */
async function translateSingleLine(
  line: string,
  mode: 'auto' | 'offline-only'
): Promise<TranslationResult> {
  const cleaned = line.trim();
  if (!cleaned) return { khmerText: '', source: 'glossary' };

  // Layer 1: Curated offline Chinese drama glossary (exact natural Cambodian phrasing!)
  const glossaryPass = translateWithOfflineGlossary(cleaned);
  if (glossaryPass.exactMatch) {
    return {
      khmerText: stripLeftoverChinese(glossaryPass.khmer),
      source: 'glossary',
    };
  }

  if (mode === 'offline-only') {
    return {
      khmerText: stripLeftoverChinese(glossaryPass.khmer),
      source: 'offline-partial',
    };
  }

  // Layer 2: Free online neural translation (handles ANY Chinese title accurately!)
  const onlineResult =
    (await fetchFreeGoogleTranslate(cleaned)) ?? (await fetchMyMemoryFree(cleaned));

  if (onlineResult) {
    const khmerOnly = stripLeftoverChinese(onlineResult);
    if (khmerOnly) {
      return {
        khmerText: khmerOnly,
        source: 'mymemory-free',
      };
    }
  }

  // Layer 3: Offline partial fallback
  return {
    khmerText: stripLeftoverChinese(glossaryPass.khmer),
    source: 'offline-partial',
  };
}

/**
 * Translates multi-line Chinese drama poster titles line-by-line into clear, natural Khmer
 * (preserving 2-line poster structure and guaranteeing ZERO leftover Chinese characters!).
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

  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // If multi-line title (e.g. "使命必达\n外卖员"), translate each line cleanly so
  // Line 1 & Line 2 align cleanly as a 2-line blockbuster Khmer poster title!
  if (lines.length > 1) {
    const lineResults = await Promise.all(
      lines.map((l) => translateSingleLine(l, mode))
    );
    const translatedLines = lineResults
      .map((r) => r.khmerText.trim())
      .filter(Boolean);
    const usedOnline = lineResults.some((r) => r.source === 'mymemory-free');
    const allGlossary = lineResults.every((r) => r.source === 'glossary');
    const res: TranslationResult = {
      khmerText: translatedLines.join('\n'),
      source: allGlossary ? 'glossary' : usedOnline ? 'mymemory-free' : 'offline-partial',
    };
    translationCache.set(cacheKey, res);
    return res;
  }

  const single = await translateSingleLine(cleaned, mode);
  translationCache.set(cacheKey, single);
  return single;
}
