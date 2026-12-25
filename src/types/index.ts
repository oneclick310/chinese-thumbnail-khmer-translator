export type UILanguage = 'km' | 'en';
export type ThemeMode = 'dark' | 'light';

export type AspectRatioPreset = 'original' | '9:16' | '16:9' | '1:1' | 'custom';

export type KhmerFontFamily =
  | 'KhmerPosterMoul'
  | 'Kantumruy Pro'
  | 'Noto Sans Khmer'
  | 'Battambang'
  | 'Moul'
  | 'Koulen'
  | 'Bayon'
  | 'Dangrek'
  | 'Suwannaphum';

export type TextAlignment = 'left' | 'center' | 'right';

export type InpaintMethod = 'diffusion' | 'patch-blur' | 'solid-sample';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PosterBannerStyle =
  | 'none'
  | 'crimson-brush'
  | 'sapphire-slash'
  | 'royal-gold'
  | 'fiery-brush'
  | 'rose-velvet'
  | 'dark-cinema';

export interface KhmerTextStyle {
  fontFamily: KhmerFontFamily;
  fontSize: number;
  autoFit: boolean;
  fontWeight: number;
  color: string;
  outlineColor: string;
  outlineWidth: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  align: TextAlignment;
  lineHeight: number;
  backgroundPill: boolean;
  backgroundPillColor: string;
  /** Optional pro Cambodian drama poster effects */
  gradientTop?: string;
  gradientMid?: string;
  gradientBottom?: string;
  line2GradientTop?: string;
  line2GradientBottom?: string;
  extrudeDepth?: number;
  extrudeColor?: string;
  line2ExtrudeColor?: string;
  scaleX?: number;
  obliqueDeg?: number;
  tiltDeg?: number;
  bannerStyle?: PosterBannerStyle;
  lightFlare?: boolean;
  photoEnhance?: boolean;
}

export interface TextRegion {
  id: string;
  chineseText: string;
  khmerText: string;
  confidence: number;
  translationSource?: 'glossary' | 'mymemory-free' | 'offline-partial' | 'manual';
  /** Original detected bounding box in image pixel coordinates */
  originalBox: BoundingBox;
  /** Current position & dimensions for rendered Khmer text (supports drag/resize) */
  box: BoundingBox;
  style: KhmerTextStyle;
  enabled: boolean;
  removed: boolean;
}

export type ImageProcessingStatus =
  | 'idle'
  | 'ocr'
  | 'translating'
  | 'inpainting'
  | 'rendered'
  | 'error';

export interface ProjectImage {
  id: string;
  fileName: string;
  mimeType: string;
  originalWidth: number;
  originalHeight: number;
  /** Working dimensions (safely capped on iPhone Safari to prevent OOM crashes) */
  workingWidth: number;
  workingHeight: number;
  originalDataUrl: string;
  cleanedDataUrl: string | null;
  finalDataUrl: string | null;
  regions: TextRegion[];
  status: ImageProcessingStatus;
  progress: number;
  errorMessage?: string;
  aspectRatio: AspectRatioPreset;
  customWidth: number;
  customHeight: number;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  uiLanguage: UILanguage;
  theme: ThemeMode;
  ocrLanguage: 'chi_sim' | 'chi_tra' | 'chi_sim+chi_tra';
  translationMode: 'auto' | 'offline-only';
  inpaintMethod: InpaintMethod;
  maxWorkingDimension: number;
  defaultFont: KhmerFontFamily;
  exportFormat: 'png' | 'jpeg';
  exportQuality: number;
}
