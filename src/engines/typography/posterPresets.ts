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
 * 6 Studio-Grade Cambodian Drama Poster Presets inspired by viral Khmer drama covers:
 * - Jagged painted brush-slash title banners (100% hides complex erased Chinese areas!)
 * - 3D extruded two-tone metallic Khmer gradients (Gold + Silver-White)
 * - Glowing golden light streaks & lens flares
 * - 6 distinct Khmer poster fonts
 */
export const POSTER_PRESETS: PosterPreset[] = [
  {
    id: 'moul-cinema-gold',
    nameKm: 'ម៉ូតទី ១ • ភាពយន្តភ្លើងមាស 3D',
    nameEn: 'Style 1 • Crimson 3D Gold',
    fontFamily: 'Moul',
    badgeKm: 'ពុម្ពអក្សរ មូល (Moul) • ដូចគំរូ',
    badgeEn: 'Font: Moul • Cinema Gold',
    style: {
      fontFamily: 'Moul',
      autoFit: true,
      fontWeight: 400,
      color: '#fde047',
      gradientTop: '#fff4a3',
      gradientBottom: '#eab308',
      line2GradientTop: '#ffffff',
      line2GradientBottom: '#cbd5e1',
      outlineColor: '#05070d',
      outlineWidth: 5,
      extrudeDepth: 7,
      tiltDeg: -3.2,
      bannerStyle: 'crimson-brush',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.9)',
      shadowBlur: 12,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      align: 'center',
      lineHeight: 1.32,
      backgroundPill: false,
      backgroundPillColor: 'rgba(9, 17, 31, 0.72)',
    },
  },
  {
    id: 'koulen-viral-red',
    nameKm: 'ម៉ូតទី ២ • ធំច្បាស់ល្បីផ្ទុះ 3D',
    nameEn: 'Style 2 • Viral Impact 3D',
    fontFamily: 'Koulen',
    badgeKm: 'ពុម្ពអក្សរ គូលែន (Koulen)',
    badgeEn: 'Font: Koulen • Bold 3D',
    style: {
      fontFamily: 'Koulen',
      autoFit: true,
      fontWeight: 400,
      color: '#fde047',
      gradientTop: '#fef08a',
      gradientBottom: '#f59e0b',
      line2GradientTop: '#ffffff',
      line2GradientBottom: '#e2e8f0',
      outlineColor: '#09090b',
      outlineWidth: 5,
      extrudeDepth: 8,
      tiltDeg: -2.8,
      bannerStyle: 'crimson-brush',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.92)',
      shadowBlur: 14,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      align: 'center',
      lineHeight: 1.22,
      backgroundPill: false,
      backgroundPillColor: 'rgba(127, 29, 29, 0.75)',
    },
  },
  {
    id: 'kantumruy-modern-ceo',
    nameKm: 'ម៉ូតទី ៣ • អគ្គនាយកទំនើប',
    nameEn: 'Style 3 • Sapphire CEO 3D',
    fontFamily: 'Kantumruy Pro',
    badgeKm: 'ពុម្ពអក្សរ កន្ទុម្រុយ ប្រូ',
    badgeEn: 'Font: Kantumruy Pro',
    style: {
      fontFamily: 'Kantumruy Pro',
      autoFit: true,
      fontWeight: 700,
      color: '#ffffff',
      gradientTop: '#ffffff',
      gradientBottom: '#bae6fd',
      line2GradientTop: '#fef08a',
      line2GradientBottom: '#f59e0b',
      outlineColor: '#040a18',
      outlineWidth: 5,
      extrudeDepth: 6,
      tiltDeg: -2,
      bannerStyle: 'sapphire-slash',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.85)',
      shadowBlur: 12,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      align: 'center',
      lineHeight: 1.24,
      backgroundPill: false,
      backgroundPillColor: 'rgba(9, 17, 31, 0.72)',
    },
  },
  {
    id: 'suwannaphum-royal-pill',
    nameKm: 'ម៉ូតទី ៤ • រាជវាំងមាសបុរាណ',
    nameEn: 'Style 4 • Royal Imperial Gold',
    fontFamily: 'Suwannaphum',
    badgeKm: 'ពុម្ពអក្សរ សុវណ្ណភូមិ',
    badgeEn: 'Font: Suwannaphum',
    style: {
      fontFamily: 'Suwannaphum',
      autoFit: true,
      fontWeight: 700,
      color: '#fef08a',
      gradientTop: '#fffbeb',
      gradientBottom: '#d97706',
      line2GradientTop: '#ffffff',
      line2GradientBottom: '#fde68a',
      outlineColor: '#1a0c04',
      outlineWidth: 5,
      extrudeDepth: 6,
      tiltDeg: 0,
      bannerStyle: 'royal-gold',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.88)',
      shadowBlur: 12,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      align: 'center',
      lineHeight: 1.28,
      backgroundPill: false,
      backgroundPillColor: 'rgba(15, 10, 28, 0.74)',
    },
  },
  {
    id: 'bayon-action-blue',
    nameKm: 'ម៉ូតទី ៥ • វាយប្រហារភ្លើងរន្ទះ',
    nameEn: 'Style 5 • Fiery Action 3D',
    fontFamily: 'Bayon',
    badgeKm: 'ពុម្ពអក្សរ បាយ័ន (Bayon)',
    badgeEn: 'Font: Bayon',
    style: {
      fontFamily: 'Bayon',
      autoFit: true,
      fontWeight: 400,
      color: '#fde047',
      gradientTop: '#fff7ae',
      gradientBottom: '#ea580c',
      line2GradientTop: '#ffffff',
      line2GradientBottom: '#cbd5e1',
      outlineColor: '#050507',
      outlineWidth: 5,
      extrudeDepth: 7,
      tiltDeg: -3.5,
      bannerStyle: 'fiery-brush',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.92)',
      shadowBlur: 14,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      align: 'center',
      lineHeight: 1.24,
      backgroundPill: false,
      backgroundPillColor: 'rgba(2, 6, 23, 0.76)',
    },
  },
  {
    id: 'dangrek-sweet-romance',
    nameKm: 'ម៉ូតទី ៦ • ស្នេហាផ្អែមល្ហែម',
    nameEn: 'Style 6 • Rose Romance 3D',
    fontFamily: 'Dangrek',
    badgeKm: 'ពុម្ពអក្សរ ដងរែក (Dangrek)',
    badgeEn: 'Font: Dangrek',
    style: {
      fontFamily: 'Dangrek',
      autoFit: true,
      fontWeight: 400,
      color: '#ffffff',
      gradientTop: '#ffffff',
      gradientBottom: '#fbcfe8',
      line2GradientTop: '#fef08a',
      line2GradientBottom: '#f59e0b',
      outlineColor: '#270517',
      outlineWidth: 5,
      extrudeDepth: 6,
      tiltDeg: -2,
      bannerStyle: 'rose-velvet',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.85)',
      shadowBlur: 12,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      align: 'center',
      lineHeight: 1.28,
      backgroundPill: false,
      backgroundPillColor: 'rgba(15, 23, 42, 0.65)',
    },
  },
];

export function applyPosterPresetToRegions(
  regions: TextRegion[],
  preset: PosterPreset
): TextRegion[] {
  if (regions.length === 0) return [];

  // Identify the largest enabled region as the Main Title (gets full 3D Brush-Slash Banner)
  let primaryIndex = 0;
  let maxArea = -1;
  regions.forEach((r, idx) => {
    const area = r.box.width * r.box.height;
    if (r.enabled && area > maxArea) {
      maxArea = area;
      primaryIndex = idx;
    }
  });

  return regions.map((region, idx) => {
    const isPrimary = idx === primaryIndex;
    if (isPrimary) {
      return {
        ...region,
        style: {
          ...region.style,
          ...preset.style,
          fontSize: region.style.fontSize,
        },
      };
    }

    // Secondary Chinese badges/subtitles get matching Khmer font & 3D metallic colors
    // with a clean proportional translucent pill instead of a huge brush banner!
    return {
      ...region,
      style: {
        ...region.style,
        ...preset.style,
        fontSize: region.style.fontSize,
        bannerStyle: 'none',
        tiltDeg: 0,
        lightFlare: false,
        extrudeDepth: 3,
        outlineWidth: 3,
        backgroundPill: true,
        backgroundPillColor: 'rgba(9, 17, 31, 0.78)',
      },
    };
  });
}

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
      quality: 0.9,
    });
    results.push({ preset, dataUrl });
  }

  return results;
}
