import type {
  AspectRatioPreset,
  KhmerTextStyle,
  PosterBannerStyle,
  ProjectImage,
  TextRegion,
} from '../../types';
import { stripLeftoverChinese } from '../translation/dramaGlossary';

export interface RenderDimensions {
  canvasWidth: number;
  canvasHeight: number;
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

export function computeRenderDimensions(
  srcWidth: number,
  srcHeight: number,
  aspectRatio: AspectRatioPreset,
  customWidth: number,
  customHeight: number
): RenderDimensions {
  if (aspectRatio === 'original') {
    return {
      canvasWidth: srcWidth,
      canvasHeight: srcHeight,
      drawX: 0,
      drawY: 0,
      drawWidth: srcWidth,
      drawHeight: srcHeight,
    };
  }

  let canvasWidth = srcWidth;
  let canvasHeight = srcHeight;

  if (aspectRatio === '9:16') {
    canvasWidth = 1080;
    canvasHeight = 1920;
  } else if (aspectRatio === '16:9') {
    canvasWidth = 1920;
    canvasHeight = 1080;
  } else if (aspectRatio === '1:1') {
    canvasWidth = 1080;
    canvasHeight = 1080;
  } else if (aspectRatio === 'custom') {
    canvasWidth = Math.max(200, Math.min(2400, Math.round(customWidth || srcWidth)));
    canvasHeight = Math.max(200, Math.min(2400, Math.round(customHeight || srcHeight)));
  }

  const scale = Math.min(canvasWidth / srcWidth, canvasHeight / srcHeight);
  const drawWidth = Math.round(srcWidth * scale);
  const drawHeight = Math.round(srcHeight * scale);
  const drawX = Math.round((canvasWidth - drawWidth) / 2);
  const drawY = Math.round((canvasHeight - drawHeight) / 2);

  return { canvasWidth, canvasHeight, drawX, drawY, drawWidth, drawHeight };
}

function segmentKhmerTokens(text: string): string[] {
  const IntlWithSegmenter = Intl as typeof Intl & {
    Segmenter?: new (
      locale?: string,
      options?: { granularity?: 'grapheme' | 'word' | 'sentence' }
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  };

  if (typeof IntlWithSegmenter.Segmenter === 'function') {
    const seg = new IntlWithSegmenter.Segmenter('km', { granularity: 'word' });
    return Array.from(seg.segment(text), (item) => item.segment);
  }
  return text.split(/(\s+)/).filter(Boolean);
}

function segmentKhmerGraphemes(text: string): string[] {
  const IntlWithSegmenter = Intl as typeof Intl & {
    Segmenter?: new (
      locale?: string,
      options?: { granularity?: 'grapheme' | 'word' | 'sentence' }
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  };

  if (typeof IntlWithSegmenter.Segmenter === 'function') {
    const seg = new IntlWithSegmenter.Segmenter('km', { granularity: 'grapheme' });
    return Array.from(seg.segment(text), (item) => item.segment);
  }
  return Array.from(text);
}

function wrapKhmerText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const safeWidth = Math.max(24, maxWidth);
  const paragraphs = text.replace(/\r/g, '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }

    const tokens = segmentKhmerTokens(para);
    let currentLine = '';

    for (const token of tokens) {
      const candidate = currentLine + token;
      if (ctx.measureText(candidate).width <= safeWidth || currentLine === '') {
        if (currentLine === '' && ctx.measureText(token).width > safeWidth) {
          const graphemes = segmentKhmerGraphemes(token);
          let chunk = '';
          for (const g of graphemes) {
            if (ctx.measureText(chunk + g).width > safeWidth && chunk) {
              lines.push(chunk.trimEnd());
              chunk = g;
            } else {
              chunk += g;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = candidate;
        }
      } else {
        lines.push(currentLine.trimEnd());
        currentLine = token.trimStart();
      }
    }

    if (currentLine) {
      lines.push(currentLine.trimEnd());
    }
  }

  return lines.length > 0 ? lines : [''];
}

/**
 * Splits a multi-word Khmer drama title into 2 visually balanced blockbuster poster lines
 * (e.g. Line 1 Gold + Line 2 Silver-White) whenever a 2-tone cinema poster style is active.
 */
function buildBalancedPosterLines(text: string, preferTwoLines: boolean): string[] {
  const cleaned = text.replace(/\r/g, '').trim();
  if (cleaned.includes('\n')) {
    return cleaned
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  }

  if (!preferTwoLines) return [cleaned];

  // If user or translation already has space/bullet phrase breaks, split cleanly at the midpoint
  const phraseParts = cleaned.split(/\s*[•|]\s*|\s{2,}/).filter(Boolean);
  if (phraseParts.length === 2) {
    return phraseParts;
  }

  const tokens = segmentKhmerTokens(cleaned);
  const nonEmptyCount = tokens.filter((t) => t.trim().length > 0).length;
  if (cleaned.length < 13 || nonEmptyCount < 2) {
    return [cleaned];
  }

  const target = cleaned.length / 2;
  let bestIdx = -1;
  let bestDist = Infinity;
  let acc = 0;

  for (let i = 0; i < tokens.length - 1; i++) {
    acc += tokens[i].length;
    const left = tokens.slice(0, i + 1).join('').trim();
    const right = tokens.slice(i + 1).join('').trim();
    if (left.length < 4 || right.length < 4) continue;
    const dist = Math.abs(acc - target);
    // Prefer splitting at an explicit space boundary if close to center
    const spaceBonus = tokens[i].trim() === '' || tokens[i + 1].trim() === '' ? -3 : 0;
    if (dist + spaceBonus < bestDist) {
      bestDist = dist + spaceBonus;
      bestIdx = i;
    }
  }

  if (bestIdx >= 0) {
    const line1 = tokens.slice(0, bestIdx + 1).join('').trim();
    const line2 = tokens.slice(bestIdx + 1).join('').trim();
    if (line1 && line2) return [line1, line2];
  }

  return [cleaned];
}

function computeAutoFitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: KhmerTextStyle,
  boxWidth: number,
  boxHeight: number
): { fontSize: number; lines: string[] } {
  const preferTwoLines = Boolean(style.line2GradientTop && style.bannerStyle && style.bannerStyle !== 'none');
  const usableWidth = Math.max(48, boxWidth * 0.94);
  const usableHeight = Math.max(36, boxHeight * 0.92);
  const maxFont = Math.min(148, Math.max(22, Math.round(usableHeight * 0.68)));
  const minFont = 14;

  // Try balanced 2-line poster layout first when 2-tone banner style is enabled
  const preSplit = buildBalancedPosterLines(text, preferTwoLines);

  let low = minFont;
  let high = maxFont;
  let bestSize = minFont;
  let bestLines = preSplit;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    ctx.font = `${style.fontWeight} ${mid}px '${style.fontFamily}', 'Kantumruy Pro', sans-serif`;

    let candidateLines: string[];
    if (preSplit.length === 2) {
      const fitsPreSplit = preSplit.every((l) => ctx.measureText(l).width <= usableWidth * 1.01);
      candidateLines = fitsPreSplit ? preSplit : wrapKhmerText(ctx, text, usableWidth);
    } else {
      candidateLines = wrapKhmerText(ctx, text, usableWidth);
    }

    const totalHeight = candidateLines.length * mid * style.lineHeight;
    const widestLine = candidateLines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);

    if (totalHeight <= usableHeight && widestLine <= usableWidth * 1.02) {
      bestSize = mid;
      bestLines = candidateLines;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return { fontSize: bestSize, lines: bestLines };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Deterministic pseudo-random helper so brush strokes look organic & consistent across renders.
 */
function seededVal(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Paints a jagged organic ink-brush polygon simulating a hand-painted movie poster title slash.
 */
function traceJaggedBrushPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  seedOffset: number,
  jaggedness = 1
): void {
  const topSteps = 18;
  const sideSteps = 7;
  ctx.beginPath();

  // Top ragged edge (left -> right)
  for (let i = 0; i <= topSteps; i++) {
    const t = i / topSteps;
    const x = cx - halfW + t * halfW * 2;
    const arch = Math.sin(t * Math.PI) * halfH * 0.1;
    const jitter = (seededVal(seedOffset + i * 3.1) - 0.5) * halfH * 0.24 * jaggedness;
    const y = cy - halfH - arch + jitter;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }

  // Right jagged brush bristles (top -> bottom)
  for (let i = 1; i <= sideSteps; i++) {
    const t = i / sideSteps;
    const bristle = (seededVal(seedOffset + 100 + i * 7.3) - 0.35) * halfW * 0.16 * jaggedness;
    const x = cx + halfW + bristle;
    const y = cy - halfH + t * halfH * 2;
    ctx.lineTo(x, y);
  }

  // Bottom ragged edge (right -> left)
  for (let i = topSteps; i >= 0; i--) {
    const t = i / topSteps;
    const x = cx - halfW + t * halfW * 2;
    const arch = Math.sin(t * Math.PI) * halfH * 0.08;
    const jitter = (seededVal(seedOffset + 200 + i * 4.7) - 0.5) * halfH * 0.24 * jaggedness;
    const y = cy + halfH + arch + jitter;
    ctx.lineTo(x, y);
  }

  // Left jagged brush bristles (bottom -> top)
  for (let i = sideSteps - 1; i >= 1; i--) {
    const t = i / sideSteps;
    const bristle = (seededVal(seedOffset + 300 + i * 5.9) - 0.35) * halfW * 0.16 * jaggedness;
    const x = cx - halfW - bristle;
    const y = cy - halfH + t * halfH * 2;
    ctx.lineTo(x, y);
  }

  ctx.closePath();
}

const BANNER_PALETTES: Record<
  Exclude<PosterBannerStyle, 'none'>,
  { outer1: string; outer2: string; core: string; flare: string; swoosh: string }
> = {
  'crimson-brush': {
    outer1: '#dc2626',
    outer2: '#7f1d1d',
    core: 'rgba(10, 8, 12, 0.9)',
    flare: '#fde047',
    swoosh: '#facc15',
  },
  'sapphire-slash': {
    outer1: '#2563eb',
    outer2: '#1e3a8a',
    core: 'rgba(7, 15, 34, 0.9)',
    flare: '#7dd3fc',
    swoosh: '#38bdf8',
  },
  'royal-gold': {
    outer1: '#b45309',
    outer2: '#451a03',
    core: 'rgba(18, 10, 6, 0.92)',
    flare: '#fef08a',
    swoosh: '#f59e0b',
  },
  'fiery-brush': {
    outer1: '#ea580c',
    outer2: '#7c2d12',
    core: 'rgba(12, 9, 8, 0.9)',
    flare: '#fde047',
    swoosh: '#fb923c',
  },
  'rose-velvet': {
    outer1: '#db2777',
    outer2: '#831843',
    core: 'rgba(19, 8, 20, 0.88)',
    flare: '#fbcfe8',
    swoosh: '#f472b6',
  },
  'dark-cinema': {
    outer1: '#334155',
    outer2: '#0f172a',
    core: 'rgba(6, 10, 20, 0.92)',
    flare: '#fde047',
    swoosh: '#e2e8f0',
  },
};

/**
 * Draws the dramatic Cambodian drama poster brush-slash backdrop + glowing golden light flares
 * (inspired by studio cinema posters — completely hides erased Chinese text over complex backgrounds!).
 */
function drawProPosterBanner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bannerW: number,
  bannerH: number,
  bannerStyle: Exclude<PosterBannerStyle, 'none'>,
  lightFlare: boolean
): void {
  const palette = BANNER_PALETTES[bannerStyle];
  const halfW = bannerW / 2;
  const halfH = bannerH / 2;

  ctx.save();

  // 1. Soft dark drop-shadow behind the entire brush banner
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowBlur = Math.max(16, bannerH * 0.18);
  ctx.shadowOffsetY = Math.max(4, bannerH * 0.04);

  // Outer vibrant painted brush slash (crimson / sapphire / royal / fiery / rose)
  const outerGrad = ctx.createLinearGradient(cx - halfW, cy - halfH, cx + halfW, cy + halfH);
  outerGrad.addColorStop(0, palette.outer1);
  outerGrad.addColorStop(0.5, palette.outer2);
  outerGrad.addColorStop(1, palette.outer1);
  ctx.fillStyle = outerGrad;
  traceJaggedBrushPath(ctx, cx, cy, halfW * 1.03, halfH * 1.08, 11, 1.15);
  ctx.fill();
  ctx.restore();

  // 2. Inner jet-black ink slash core for maximum Khmer title contrast
  ctx.fillStyle = palette.core;
  traceJaggedBrushPath(ctx, cx, cy, halfW * 0.95, halfH * 0.86, 47, 0.95);
  ctx.fill();

  // 3. Dynamic accent speed-swoosh curve at bottom edge
  ctx.save();
  const swooshGrad = ctx.createLinearGradient(cx - halfW, cy, cx + halfW, cy);
  swooshGrad.addColorStop(0, 'rgba(255,255,255,0)');
  swooshGrad.addColorStop(0.25, palette.swoosh);
  swooshGrad.addColorStop(0.8, palette.flare);
  swooshGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = swooshGrad;
  ctx.lineWidth = Math.max(3, bannerH * 0.036);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.85, cy + halfH * 0.92);
  ctx.quadraticCurveTo(cx + halfW * 0.05, cy + halfH * 0.72, cx + halfW * 0.88, cy + halfH * 0.86);
  ctx.stroke();
  ctx.restore();

  // 4. Glowing golden light streaks & lens flares along top & middle edges
  if (lightFlare) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const drawStreak = (fx: number, fy: number, len: number, thick: number) => {
      const grad = ctx.createRadialGradient(fx, fy, 1, fx, fy, len);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.22, palette.flare);
      grad.addColorStop(0.55, 'rgba(251, 191, 36, 0.28)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(1, thick / len);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, len, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Top-left & center-right cinema lens flares
    drawStreak(cx - halfW * 0.42, cy - halfH * 0.88, halfW * 0.52, Math.max(10, bannerH * 0.11));
    drawStreak(cx + halfW * 0.24, cy + halfH * 0.02, halfW * 0.45, Math.max(8, bannerH * 0.08));
    drawStreak(cx - halfW * 0.1, cy + halfH * 0.84, halfW * 0.36, Math.max(7, bannerH * 0.07));
    ctx.restore();
  }

  ctx.restore();
}

async function ensureKhmerFontsLoaded(regions: TextRegion[]): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const families = new Set(regions.map((r) => r.style.fontFamily));
  const loaders = Array.from(families).map((family) =>
    document.fonts.load(`700 40px '${family}'`).catch(() => [])
  );
  await Promise.all(loaders);
}

/**
 * Renders the final Khmer poster/thumbnail with optional vibrant photo polish,
 * studio brush-slash title banner, golden lens flares, and 3D extruded metallic Khmer typography.
 */
export async function renderKhmerThumbnail(
  image: ProjectImage,
  options?: { format?: 'png' | 'jpeg'; quality?: number }
): Promise<string> {
  const baseSource = image.cleanedDataUrl ?? image.originalDataUrl;
  const enabledRegions = image.regions.filter(
    (r) => r.enabled && stripLeftoverChinese(r.khmerText).length > 0
  );

  await ensureKhmerFontsLoaded(enabledRegions);

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('RENDER_IMAGE_LOAD_FAILED'));
    el.src = baseSource;
  });

  const dims = computeRenderDimensions(
    img.naturalWidth,
    img.naturalHeight,
    image.aspectRatio,
    image.customWidth,
    image.customHeight
  );

  const canvas = document.createElement('canvas');
  canvas.width = dims.canvasWidth;
  canvas.height = dims.canvasHeight;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    throw new Error('RENDER_CANVAS_UNAVAILABLE');
  }

  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 1. Blurred cinematic backdrop for non-original aspect ratios
    if (
      dims.drawX > 0 ||
      dims.drawY > 0 ||
      dims.drawWidth !== dims.canvasWidth ||
      dims.drawHeight !== dims.canvasHeight
    ) {
      ctx.save();
      ctx.fillStyle = '#09111f';
      ctx.fillRect(0, 0, dims.canvasWidth, dims.canvasHeight);

      const coverScale = Math.max(
        dims.canvasWidth / img.naturalWidth,
        dims.canvasHeight / img.naturalHeight
      );
      const bgW = img.naturalWidth * coverScale;
      const bgH = img.naturalHeight * coverScale;
      const bgX = (dims.canvasWidth - bgW) / 2;
      const bgY = (dims.canvasHeight - bgH) / 2;

      ctx.filter = 'blur(26px) brightness(0.45)';
      ctx.drawImage(img, bgX, bgY, bgW, bgH);
      ctx.restore();
    }

    // 2. Draw clean base image (with gentle vibrancy & contrast boost when photoEnhance is active)
    const shouldEnhancePhoto = enabledRegions.some((r) => r.style.photoEnhance);
    ctx.save();
    if (shouldEnhancePhoto) {
      ctx.filter = 'contrast(1.08) saturate(1.16) brightness(1.03)';
    }
    ctx.drawImage(img, dims.drawX, dims.drawY, dims.drawWidth, dims.drawHeight);
    ctx.restore();

    const scaleX = dims.drawWidth / image.workingWidth;
    const scaleY = dims.drawHeight / image.workingHeight;
    const avgScale = (scaleX + scaleY) / 2;

    // 3. Render each enabled Khmer text region (strictly Khmer only — zero Chinese characters)
    for (const region of enabledRegions) {
      const text = stripLeftoverChinese(region.khmerText);
      if (!text) continue;
      const style = region.style;

      const hasProBanner = Boolean(style.bannerStyle && style.bannerStyle !== 'none');

      // For pro poster banner mode, expand title display area smoothly to wide poster width
      // so the Khmer title sits grandly across the poster just like studio drama covers!
      let rx = dims.drawX + region.box.x * scaleX;
      let ry = dims.drawY + region.box.y * scaleY;
      let rw = Math.max(48, region.box.width * scaleX);
      let rh = Math.max(32, region.box.height * scaleY);

      if (hasProBanner) {
        const minPosterTitleW = dims.drawWidth * 0.88;
        if (rw < minPosterTitleW) {
          const centerX = rx + rw / 2;
          rw = minPosterTitleW;
          rx = Math.max(
            dims.drawX + dims.drawWidth * 0.04,
            Math.min(dims.drawX + dims.drawWidth - rw - dims.drawWidth * 0.04, centerX - rw / 2)
          );
        }
        const minPosterTitleH = dims.drawHeight * 0.2;
        if (rh < minPosterTitleH) {
          const centerY = ry + rh / 2;
          rh = minPosterTitleH;
          ry = Math.max(
            dims.drawY + dims.drawHeight * 0.04,
            Math.min(dims.drawY + dims.drawHeight - rh - dims.drawHeight * 0.03, centerY - rh / 2)
          );
        }
      }

      let fontSize: number;
      let lines: string[];

      if (style.autoFit) {
        const fitted = computeAutoFitFont(ctx, text, style, rw, rh);
        fontSize = fitted.fontSize;
        lines = fitted.lines;
      } else {
        fontSize = Math.max(12, Math.round(style.fontSize * avgScale));
        ctx.font = `${style.fontWeight} ${fontSize}px '${style.fontFamily}', 'Kantumruy Pro', sans-serif`;
        lines = wrapKhmerText(ctx, text, rw * 0.96);
      }

      const cx = rx + rw / 2;
      const cy = ry + rh / 2;
      const tiltRad = ((style.tiltDeg ?? 0) * Math.PI) / 180;

      ctx.save();
      if (tiltRad !== 0) {
        ctx.translate(cx, cy);
        ctx.rotate(tiltRad);
        ctx.translate(-cx, -cy);
      }

      ctx.font = `${style.fontWeight} ${fontSize}px '${style.fontFamily}', 'Kantumruy Pro', sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = style.align;
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;

      const lineStep = fontSize * style.lineHeight;
      const blockHeight = lines.length * lineStep;
      const maxLineW = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);

      // 3A. Draw Pro Brush-Slash Poster Banner OR simple Backdrop Pill
      if (hasProBanner && style.bannerStyle && style.bannerStyle !== 'none') {
        const bannerW = Math.min(dims.drawWidth * 0.97, Math.max(rw * 1.02, maxLineW + fontSize * 1.1));
        const bannerH = Math.max(rh * 1.06, blockHeight + fontSize * 0.85);
        drawProPosterBanner(
          ctx,
          cx,
          cy,
          bannerW,
          bannerH,
          style.bannerStyle,
          Boolean(style.lightFlare)
        );
      } else if (style.backgroundPill) {
        const padX = Math.max(12, fontSize * 0.38);
        const padY = Math.max(8, fontSize * 0.25);
        const pillW = Math.min(dims.canvasWidth - 16, Math.max(rw, maxLineW + padX * 2));
        const pillH = Math.max(rh, blockHeight + padY * 2);

        let pillX = rx;
        if (style.align === 'center') pillX = cx - pillW / 2;
        else if (style.align === 'right') pillX = rx + rw - pillW;
        const pillY = cy - pillH / 2;

        ctx.fillStyle = style.backgroundPillColor;
        drawRoundedRect(ctx, pillX, pillY, pillW, pillH, Math.max(10, fontSize * 0.26));
        ctx.fill();
      }

      const startY = cy - blockHeight / 2 + lineStep / 2;
      const anchorX =
        style.align === 'left'
          ? rx + 6
          : style.align === 'right'
            ? rx + rw - 6
            : cx;

      const scaledOutline = Math.max(0, style.outlineWidth * avgScale);
      const extrudeSteps = Math.max(0, Math.round((style.extrudeDepth ?? 0) * avgScale));

      // 3B. Draw 3D Extruded Multi-Stroke Metallic Gradient Khmer Text
      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        const y = startY + i * lineStep;

        // Pass 1: Solid 3D stepped extrusion shadow
        if (extrudeSteps > 0) {
          ctx.save();
          ctx.strokeStyle = '#05070d';
          ctx.fillStyle = '#05070d';
          ctx.lineWidth = Math.max(2, scaledOutline * 2.15);
          for (let step = extrudeSteps; step >= 1; step--) {
            const ox = step * 0.55;
            const oy = step * 1.05;
            if (step === extrudeSteps) {
              ctx.shadowColor = style.shadowColor;
              ctx.shadowBlur = style.shadowBlur * avgScale;
              ctx.shadowOffsetX = 0;
              ctx.shadowOffsetY = 4 * avgScale;
            } else {
              ctx.shadowColor = 'transparent';
              ctx.shadowBlur = 0;
            }
            ctx.strokeText(lineText, anchorX + ox, y + oy);
            ctx.fillText(lineText, anchorX + ox, y + oy);
          }
          ctx.restore();
        }

        // Pass 2: Outer crisp outline stroke
        if (scaledOutline > 0) {
          ctx.save();
          if (extrudeSteps === 0 && style.shadowBlur > 0) {
            ctx.shadowColor = style.shadowColor;
            ctx.shadowBlur = style.shadowBlur * avgScale;
            ctx.shadowOffsetX = style.shadowOffsetX * avgScale;
            ctx.shadowOffsetY = style.shadowOffsetY * avgScale;
          }
          ctx.strokeStyle = style.outlineColor;
          ctx.lineWidth = scaledOutline * 2.1;
          ctx.strokeText(lineText, anchorX, y);
          ctx.restore();
        }

        // Pass 3: Metallic vertical gradient fill (Line 1 Gold / Primary, Line 2 Silver-White / Secondary)
        const useLine2 = i > 0 && style.line2GradientTop && style.line2GradientBottom;
        const gradTop = useLine2 ? style.line2GradientTop : style.gradientTop;
        const gradBottom = useLine2 ? style.line2GradientBottom : style.gradientBottom;

        if (gradTop && gradBottom) {
          const textGrad = ctx.createLinearGradient(0, y - fontSize * 0.55, 0, y + fontSize * 0.55);
          textGrad.addColorStop(0, gradTop);
          textGrad.addColorStop(0.55, gradTop);
          textGrad.addColorStop(1, gradBottom);
          ctx.fillStyle = textGrad;
        } else {
          ctx.fillStyle = style.color;
        }
        ctx.fillText(lineText, anchorX, y);

        // Pass 4: Subtle glossy inner top-rim highlight for 3D cinema finish
        if (extrudeSteps > 0) {
          ctx.save();
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(lineText, anchorX, y - Math.max(1, avgScale * 1.1));
          ctx.restore();
        }
      }

      ctx.restore();
    }

    const fmt = options?.format ?? (image.mimeType === 'image/png' ? 'png' : 'jpeg');
    const quality = options?.quality ?? 0.93;
    return fmt === 'png'
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', quality);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
