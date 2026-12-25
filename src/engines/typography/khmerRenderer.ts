import type { AspectRatioPreset, ProjectImage, TextRegion } from '../../types';
import { stripLeftoverChinese } from '../translation/dramaGlossary';

export interface RenderDimensions {
  canvasWidth: number;
  canvasHeight: number;
  /** Placement of the source image inside the output canvas */
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

/**
 * Computes final canvas dimensions for the requested aspect ratio without
 * stretching or distorting the original image.
 */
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

  // Fit source image cleanly inside target frame preserving exact aspect ratio
  const scale = Math.min(canvasWidth / srcWidth, canvasHeight / srcHeight);
  const drawWidth = Math.round(srcWidth * scale);
  const drawHeight = Math.round(srcHeight * scale);
  const drawX = Math.round((canvasWidth - drawWidth) / 2);
  const drawY = Math.round((canvasHeight - drawHeight) / 2);

  return { canvasWidth, canvasHeight, drawX, drawY, drawWidth, drawHeight };
}

/**
 * Splits Khmer text into safe word/grapheme tokens using Intl.Segmenter('km')
 * so Khmer subscript consonants (ជើងអក្សរ) and stacked vowels are NEVER torn apart.
 */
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

  // Fallback for very old engines: split on whitespace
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

/**
 * Wraps Khmer text into lines that fit within maxWidth while preserving
 * explicit user line breaks and Khmer cluster integrity.
 */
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
        // If a single long word still overflows, wrap by safe Khmer grapheme clusters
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
 * Automatically finds the largest Khmer font size that fits cleanly inside
 * the target bounding box (leaving vertical headroom for Khmer vowels/subscripts).
 */
function computeAutoFitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontFamily: string,
  fontWeight: number,
  boxWidth: number,
  boxHeight: number,
  lineHeight: number
): { fontSize: number; lines: string[] } {
  const usableWidth = Math.max(32, boxWidth * 0.96);
  const usableHeight = Math.max(24, boxHeight * 0.92);
  const maxFont = Math.min(130, Math.max(18, Math.round(usableHeight * 0.82)));
  const minFont = 13;

  let low = minFont;
  let high = maxFont;
  let bestSize = minFont;
  let bestLines = [text];

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    ctx.font = `${fontWeight} ${mid}px '${fontFamily}', 'Kantumruy Pro', sans-serif`;
    const lines = wrapKhmerText(ctx, text, usableWidth);
    const totalHeight = lines.length * mid * lineHeight;
    const widestLine = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);

    if (totalHeight <= usableHeight && widestLine <= usableWidth * 1.03) {
      bestSize = mid;
      bestLines = lines;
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
 * Ensures requested Khmer Google Fonts are loaded before Canvas rendering.
 */
async function ensureKhmerFontsLoaded(regions: TextRegion[]): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const families = new Set(regions.map((r) => r.style.fontFamily));
  const loaders = Array.from(families).map((family) =>
    document.fonts.load(`700 32px '${family}'`).catch(() => [])
  );
  await Promise.all(loaders);
}

/**
 * Renders the final thumbnail with optional aspect-ratio framing and styled Khmer typography.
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

    // 1. If a non-original aspect ratio was chosen, paint a subtle blurred cinematic backdrop
    //    so the original photo is never stretched or distorted.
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

    // 2. Draw the clean base image at exact preserved aspect ratio
    ctx.drawImage(img, dims.drawX, dims.drawY, dims.drawWidth, dims.drawHeight);

    const scaleX = dims.drawWidth / image.workingWidth;
    const scaleY = dims.drawHeight / image.workingHeight;
    const avgScale = (scaleX + scaleY) / 2;

    // 3. Render each enabled Khmer text region (strictly Khmer only — zero Chinese characters)
    for (const region of enabledRegions) {
      const text = stripLeftoverChinese(region.khmerText);
      if (!text) continue;
      const style = region.style;

      const rx = dims.drawX + region.box.x * scaleX;
      const ry = dims.drawY + region.box.y * scaleY;
      const rw = Math.max(24, region.box.width * scaleX);
      const rh = Math.max(20, region.box.height * scaleY);

      let fontSize: number;
      let lines: string[];

      if (style.autoFit) {
        const fitted = computeAutoFitFont(
          ctx,
          text,
          style.fontFamily,
          style.fontWeight,
          rw,
          rh,
          style.lineHeight
        );
        fontSize = fitted.fontSize;
        lines = fitted.lines;
      } else {
        fontSize = Math.max(12, Math.round(style.fontSize * avgScale));
        ctx.font = `${style.fontWeight} ${fontSize}px '${style.fontFamily}', 'Kantumruy Pro', sans-serif`;
        lines = wrapKhmerText(ctx, text, rw * 0.98);
      }

      ctx.save();
      ctx.font = `${style.fontWeight} ${fontSize}px '${style.fontFamily}', 'Kantumruy Pro', sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = style.align;
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;

      const lineStep = fontSize * style.lineHeight;
      const blockHeight = lines.length * lineStep;
      const startY = ry + (rh - blockHeight) / 2 + lineStep / 2;

      // Optional translucent backdrop pill behind Khmer text
      if (style.backgroundPill) {
        const padX = Math.max(10, fontSize * 0.35);
        const padY = Math.max(6, fontSize * 0.22);
        const maxLineW = lines.reduce((m, l) => Math.max(m, ctx.measureText(l).width), 0);
        const pillW = Math.min(dims.canvasWidth - 16, Math.max(rw, maxLineW + padX * 2));
        const pillH = Math.max(rh, blockHeight + padY * 2);

        let pillX = rx;
        if (style.align === 'center') {
          pillX = rx + rw / 2 - pillW / 2;
        } else if (style.align === 'right') {
          pillX = rx + rw - pillW;
        }
        const pillY = ry + (rh - pillH) / 2;

        ctx.fillStyle = style.backgroundPillColor;
        drawRoundedRect(ctx, pillX, pillY, pillW, pillH, Math.max(8, fontSize * 0.26));
        ctx.fill();
      }

      const anchorX =
        style.align === 'left'
          ? rx + 4
          : style.align === 'right'
            ? rx + rw - 4
            : rx + rw / 2;

      const scaledOutline = style.outlineWidth * avgScale;

      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        const y = startY + i * lineStep;

        // Draw shadow + outline first
        if (scaledOutline > 0) {
          ctx.save();
          ctx.shadowColor = style.shadowColor;
          ctx.shadowBlur = style.shadowBlur * avgScale;
          ctx.shadowOffsetX = style.shadowOffsetX * avgScale;
          ctx.shadowOffsetY = style.shadowOffsetY * avgScale;
          ctx.strokeStyle = style.outlineColor;
          ctx.lineWidth = scaledOutline * 2;
          ctx.strokeText(lineText, anchorX, y);
          ctx.restore();
        } else if (style.shadowBlur > 0) {
          ctx.shadowColor = style.shadowColor;
          ctx.shadowBlur = style.shadowBlur * avgScale;
          ctx.shadowOffsetX = style.shadowOffsetX * avgScale;
          ctx.shadowOffsetY = style.shadowOffsetY * avgScale;
        }

        // Draw crisp fill on top
        ctx.fillStyle = style.color;
        ctx.fillText(lineText, anchorX, y);

        // Reset shadow before next line
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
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
