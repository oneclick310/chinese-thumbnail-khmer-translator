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
 * 6 Studio Cambodian Drama Poster Presets:
 * Style 1 is the EXACT replica of the user's reference photo (bundled local KhmerPosterMoul.ttf,
 * condensed tall 0.78x, forward-oblique 10°, 3D Bronze-Gold Line 1 + 3D Silver-White Line 2,
 * thick black contour shell, crimson-black jagged brush banner, curved yellow swoosh & golden flares!).
 */
export const POSTER_PRESETS: PosterPreset[] = [
  {
    id: 'moul-cinema-gold',
    nameKm: 'ម៉ូតទី ១ • ពុម្ពគំរូ 3D មាស-ស',
    nameEn: 'Style 1 • Reference 3D Gold',
    fontFamily: 'KhmerPosterMoul',
    badgeKm: 'KhmerPosterMoul • ដូចរូបគំរូ',
    badgeEn: 'KhmerPosterMoul • Exact Match',
    style: {
      fontFamily: 'KhmerPosterMoul',
      autoFit: true,
      fontWeight: 400,
      color: '#ffdf00',
      gradientTop: '#fff96b',
      gradientMid: '#ffdc00',
      gradientBottom: '#ea8c00',
      line2GradientTop: '#ffffff',
      line2GradientBottom: '#cbd5e1',
      outlineColor: '#040406',
      outlineWidth: 5.5,
      extrudeDepth: 9,
      extrudeColor: '#854d0e',
      line2ExtrudeColor: '#475569',
      scaleX: 0.78,
      obliqueDeg: 10,
      tiltDeg: -3.8,
      bannerStyle: 'crimson-brush',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.92)',
      shadowBlur: 14,
      shadowOffsetX: 0,
      shadowOffsetY: 6,
      align: 'center',
      lineHeight: 1.32,
      backgroundPill: false,
      backgroundPillColor: 'rgba(9, 17, 31, 0.72)',
    },
  },
  {
    id: 'koulen-viral-red',
    nameKm: 'ម៉ូតទី ២ • គូលែន 3D ល្បីផ្ទុះ',
    nameEn: 'Style 2 • Koulen 3D Viral',
    fontFamily: 'Koulen',
    badgeKm: 'Koulen • Local Font 3D',
    badgeEn: 'Font: Koulen • Bold 3D',
    style: {
      fontFamily: 'Koulen',
      autoFit: true,
      fontWeight: 400,
      color: '#ffdf00',
      gradientTop: '#fff96b',
      gradientMid: '#facc15',
      gradientBottom: '#d97706',
      line2GradientTop: '#ffffff',
      line2GradientBottom: '#cbd5e1',
      outlineColor: '#040406',
      outlineWidth: 5.5,
      extrudeDepth: 9,
      extrudeColor: '#7c2d12',
      line2ExtrudeColor: '#475569',
      scaleX: 0.86,
      obliqueDeg: 9,
      tiltDeg: -3.2,
      bannerStyle: 'crimson-brush',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.92)',
      shadowBlur: 14,
      shadowOffsetX: 0,
      shadowOffsetY: 5,
      align: 'center',
      lineHeight: 1.24,
      backgroundPill: false,
      backgroundPillColor: 'rgba(127, 29, 29, 0.75)',
    },
  },
  {
    id: 'kantumruy-modern-ceo',
    nameKm: 'ម៉ូតទី ៣ • អគ្គនាយកទំនើប 3D',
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
      extrudeDepth: 7,
      extrudeColor: '#1e3a8a',
      line2ExtrudeColor: '#78350f',
      scaleX: 0.88,
      obliqueDeg: 7,
      tiltDeg: -2.2,
      bannerStyle: 'sapphire-slash',
      lightFlare: true,
      photoEnhance: true,
      shadowColor: 'rgba(0, 0, 0, 0.88)',
      shadowBlur: 12,
      shadowOffsetX: 0,
      shadowOffsetY: 4,
      align: 'center',
      lineHeight: 1.25,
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
      gradientMid: '#fde047',
      gradientBottom: '#d97706',
      line2GradientTop: '#ffffff',
      line2GradientBottom: '#fde68a',
      outlineColor: '#1a0c04',
      outlineWidth: 5,
      extrudeDepth: 7,
      extrudeColor: '#713f12',
      line2ExtrudeColor: '#57534e',
      scaleX: 0.85,
      obliqueDeg: 6,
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
      gradientMid: '#facc15',
      gradientBottom: '#ea580c',
      line2GradientTop: '#ffffff',
      line2GradientBottom: '#cbd5e1',
      outlineColor: '#050507',
      outlineWidth: 5,
      extrudeDepth: 8,
      extrudeColor: '#9a3412',
      line2ExtrudeColor: '#475569',
      scaleX: 0.86,
      obliqueDeg: 10,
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
      extrudeDepth: 7,
      extrudeColor: '#831843',
      line2ExtrudeColor: '#78350f',
      scaleX: 0.85,
      obliqueDeg: 7,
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

    return {
      ...region,
      style: {
        ...region.style,
        ...preset.style,
        fontSize: region.style.fontSize,
        bannerStyle: 'none',
        tiltDeg: 0,
        obliqueDeg: 0,
        scaleX: 0.92,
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
