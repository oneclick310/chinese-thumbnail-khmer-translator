import type { KhmerFontFamily, KhmerTextStyle, ProjectImage, TextRegion } from '../../types';
import { renderKhmerThumbnail } from './khmerRenderer';

export interface PosterPreset {
  id: string;
  nameKm: string;
  nameEn: string;
  fontFamily: KhmerFontFamily;
  badgeKm: string;
  badgeEn: string;
  style: Omit<KhmerTextStyle, 'fontSize'>;
}

export interface GeneratedPosterVariant {
  preset: PosterPreset;
  dataUrl: string;
}

/**
 * 6 curated Khmer drama & movie poster styles using 6 distinct Khmer Google Fonts.
 * Every style is tuned for high readability and authentic Cambodian drama thumbnail appeal.
 */
export const POSTER_PRESETS: PosterPreset[] = [
  {
    id: 'moul-cinema-gold',
    nameKm: 'ម៉ូតទី ១ • ភាពយន្តមាស',
    nameEn: 'Style 1 • Cinema Gold',
    fontFamily: 'Moul',
    badgeKm: 'ពុម្ពអក្សរ មូល (Moul)',
    badgeEn: 'Font: Moul',
    style: {
      fontFamily: 'Moul',
      autoFit: true,
      fontWeight: 400,
      color: '#fde047',
      outlineColor: '#1a0a00',
      outlineWidth: 6,
      shadowColor: 'rgba(0, 0, 0, 0.85)',
      shadowBlur: 12,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      align: 'center',
      lineHeight: 1.32,
      backgroundPill: false,
      backgroundPillColor: 'rgba(9, 17, 31, 0.72)',
    },
  },
  {
    id: 'kantumruy-modern-ceo',
    nameKm: 'ម៉ូតទី ២ • ទំនើបសស្អាត',
    nameEn: 'Style 2 • Modern Clean',
    fontFamily: 'Kantumruy Pro',
    badgeKm: 'ពុម្ពអក្សរ កន្ទុម្រុយ ប្រូ',
    badgeEn: 'Font: Kantumruy Pro',
    style: {
      fontFamily: 'Kantumruy Pro',
      autoFit: true,
      fontWeight: 700,
      color: '#ffffff',
      outlineColor: '#0b1630',
      outlineWidth: 5,
      shadowColor: 'rgba(0, 0, 0, 0.78)',
      shadowBlur: 10,
      shadowOffsetX: 0,
      shadowOffsetY: 3,
      align: 'center',
      lineHeight: 1.24,
      backgroundPill: false,
      backgroundPillColor: 'rgba(9, 17, 31, 0.72)',
    },
  },
  {
    id: 'koulen-viral-red',
    nameKm: 'ម៉ូតទី ៣ • ធំច្បាស់ល្បីផ្ទុះ',
    nameEn: 'Style 3 • Bold Viral',
    fontFamily: 'Koulen',
    badgeKm: 'ពុម្ពអក្សរ គូលែន (Koulen)',
    badgeEn: 'Font: Koulen',
    style: {
      fontFamily: 'Koulen',
      autoFit: true,
      fontWeight: 400,
      color: '#ffffff',
      outlineColor: '#b91c1c',
      outlineWidth: 6,
      shadowColor: 'rgba(0, 0, 0, 0.9)',
      shadowBlur: 12,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      align: 'center',
      lineHeight: 1.25,
      backgroundPill: false,
      backgroundPillColor: 'rgba(127, 29, 29, 0.75)',
    },
  },
  {
    id: 'suwannaphum-royal-pill',
    nameKm: 'ម៉ូតទី ៤ • បុរាណរាជវាំង',
    nameEn: 'Style 4 • Royal Classic',
    fontFamily: 'Suwannaphum',
    badgeKm: 'ពុម្ពអក្សរ សុវណ្ណភូមិ',
    badgeEn: 'Font: Suwannaphum',
    style: {
      fontFamily: 'Suwannaphum',
      autoFit: true,
      fontWeight: 700,
      color: '#fef08a',
      outlineColor: '#1f1024',
      outlineWidth: 4,
      shadowColor: 'rgba(0, 0, 0, 0.8)',
      shadowBlur: 8,
      shadowOffsetX: 0,
      shadowOffsetY: 3,
      align: 'center',
      lineHeight: 1.28,
      backgroundPill: true,
      backgroundPillColor: 'rgba(15, 10, 28, 0.74)',
    },
  },
  {
    id: 'bayon-action-blue',
    nameKm: 'ម៉ូតទី ៥ • វាយប្រហារខៀវភ្លឺ',
    nameEn: 'Style 5 • Action Cyan',
    fontFamily: 'Bayon',
    badgeKm: 'ពុម្ពអក្សរ បាយ័ន (Bayon)',
    badgeEn: 'Font: Bayon',
    style: {
      fontFamily: 'Bayon',
      autoFit: true,
      fontWeight: 400,
      color: '#38bdf8',
      outlineColor: '#020617',
      outlineWidth: 6,
      shadowColor: 'rgba(2, 6, 23, 0.92)',
      shadowBlur: 14,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      align: 'center',
      lineHeight: 1.26,
      backgroundPill: false,
      backgroundPillColor: 'rgba(2, 6, 23, 0.76)',
    },
  },
  {
    id: 'dangrek-sweet-romance',
    nameKm: 'ម៉ូតទី ៦ • ស្នេហាផ្អែមល្ហែម',
    nameEn: 'Style 6 • Sweet Romance',
    fontFamily: 'Dangrek',
    badgeKm: 'ពុម្ពអក្សរ ដងរែក (Dangrek)',
    badgeEn: 'Font: Dangrek',
    style: {
      fontFamily: 'Dangrek',
      autoFit: true,
      fontWeight: 400,
      color: '#ffffff',
      outlineColor: '#be185d',
      outlineWidth: 5,
      shadowColor: 'rgba(0, 0, 0, 0.82)',
      shadowBlur: 10,
      shadowOffsetX: 0,
      shadowOffsetY: 3,
      align: 'center',
      lineHeight: 1.28,
      backgroundPill: true,
      backgroundPillColor: 'rgba(15, 23, 42, 0.65)',
    },
  },
];

export function applyPosterPresetToRegions(
  regions: TextRegion[],
  preset: PosterPreset
): TextRegion[] {
  return regions.map((region) => ({
    ...region,
    style: {
      ...region.style,
      ...preset.style,
      fontSize: region.style.fontSize,
    },
  }));
}

/**
 * Generates all 6 Khmer poster preview variants sequentially for iPhone RAM safety.
 */
export async function generateAllPosterVariants(
  image: ProjectImage
): Promise<GeneratedPosterVariant[]> {
  const results: GeneratedPosterVariant[] = [];

  for (const preset of POSTER_PRESETS) {
    const styledImage: ProjectImage = {
      ...image,
      regions: applyPosterPresetToRegions(image.regions, preset),
    };
    const dataUrl = await renderKhmerThumbnail(styledImage, {
      format: 'jpeg',
      quality: 0.88,
    });
    results.push({ preset, dataUrl });
  }

  return results;
}
