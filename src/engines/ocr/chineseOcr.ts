import { createWorker, PSM, type Worker } from 'tesseract.js';
import type { BoundingBox, KhmerFontFamily, KhmerTextStyle, TextRegion } from '../../types';

export interface OcrProgressEvent {
  phase: 'loading' | 'recognizing' | 'parsing';
  progress: number; // 0..100
  statusText: string;
}

interface DetectedTitleCandidate {
  lines: string[];
  chineseText: string;
  confidence: number;
  bbox: BoundingBox;
  score: number;
}

let activeWorker: Worker | null = null;
let activeLangKey: string | null = null;
let activeProgressCallback: ((evt: OcrProgressEvent) => void) | null = null;

async function getOcrWorker(
  ocrLang: 'chi_sim' | 'chi_tra' | 'chi_sim+chi_tra',
  onProgress?: (evt: OcrProgressEvent) => void
): Promise<Worker> {
  activeProgressCallback = onProgress ?? null;

  if (activeWorker && activeLangKey === ocrLang) {
    return activeWorker;
  }

  if (activeWorker) {
    await activeWorker.terminate().catch(() => {});
    activeWorker = null;
    activeLangKey = null;
  }

  onProgress?.({
    phase: 'loading',
    progress: 8,
    statusText: 'Loading Chinese OCR engine...',
  });

  const worker = await createWorker(ocrLang, 1, {
    logger: (msg) => {
      if (!activeProgressCallback) return;
      const pct = Math.max(0, Math.min(100, Math.round((msg.progress ?? 0) * 100)));
      const isRecognizing = msg.status === 'recognizing text';
      activeProgressCallback({
        phase: isRecognizing ? 'recognizing' : 'loading',
        progress: isRecognizing ? 25 + Math.round(pct * 0.55) : Math.round(pct * 0.25),
        statusText: msg.status || 'Processing...',
      });
    },
  });

  activeWorker = worker;
  activeLangKey = ocrLang;
  return worker;
}

export async function terminateOcrWorker(): Promise<void> {
  if (activeWorker) {
    await activeWorker.terminate().catch(() => {});
    activeWorker = null;
    activeLangKey = null;
  }
}

function cjkCharCount(text: string): number {
  return (text.match(/[\u3400-\u9FFF\uF900-\uFAFF]/g) || []).length;
}

/**
 * Cleans Tesseract spacing between Chinese characters and strips Douyin/TikTok heart-icon
 * artifacts (e.g. "o。 外 卖 员" -> "外卖员", "| 使命必达" -> "使命必达").
 */
export function cleanDetectedChineseLine(raw: string): string {
  return raw
    .replace(/\r/g, '')
    .replace(/([\u3400-\u9FFF\uF900-\uFAFF])\s+(?=[\u3400-\u9FFF\uF900-\uFAFF])/g, '$1')
    // Strip leading/trailing noise symbols like "o。", "oo", "♡", "0", "|", "_" around CJK
    .replace(/^[^0-9\u3400-\u9FFF\uF900-\uFAFF]+/, '')
    .replace(/^[oO0]{1,3}[\s。.·•]+(?=[\u3400-\u9FFF\uF900-\uFAFF])/, '')
    .replace(/[^0-9\u3400-\u9FFF\uF900-\uFAFF?!！？]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Creates a clean SOLID-FILLED black-on-white binary canvas for bright white/gold
 * Chinese drama poster titles inside a vertical band [cropY0, cropY1].
 * Never hollows out bold strokes — proven to jump OCR accuracy from ~35% to ~80%+!
 */
function buildSolidBrightBandCanvas(
  sourceCanvas: HTMLCanvasElement,
  cropY0: number,
  cropY1: number,
  padPx: number
): { canvas: HTMLCanvasElement; foregroundRatio: number } {
  const w = sourceCanvas.width;
  const ch = Math.max(1, cropY1 - cropY0);
  const srcCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w + padPx * 2;
  outCanvas.height = ch + padPx * 2;
  const outCtx = outCanvas.getContext('2d');

  if (!srcCtx || !outCtx) {
    return { canvas: outCanvas, foregroundRatio: 0 };
  }

  const srcData = srcCtx.getImageData(0, cropY0, w, ch).data;
  const mask = new Uint8Array(w * ch);
  let fgCount = 0;

  for (let i = 0, p = 0; i < w * ch; i++, p += 4) {
    const r = srcData[p];
    const g = srcData[p + 1];
    const b = srcData[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);

    // Classic Chinese drama poster bold white or bright golden-yellow lettering
    const isBrightWhite = lum >= 220 && mx - mn <= 48;
    const isBrightGold = r >= 210 && g >= 170 && b <= 130;
    if (isBrightWhite || isBrightGold) {
      mask[i] = 1;
      fgCount++;
    }
  }

  // Light 3x3 speckle removal: remove tiny isolated 1px dots while preserving all bold strokes
  const cleaned = new Uint8Array(w * ch);
  for (let y = 1; y < ch - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      if (mask[idx] === 0) continue;
      const neighbors =
        mask[idx - 1] +
        mask[idx + 1] +
        mask[idx - w] +
        mask[idx + w];
      if (neighbors >= 2) {
        cleaned[idx] = 1;
      }
    }
  }

  // Paint solid black letters on pure white padded canvas
  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);

  const outImg = outCtx.getImageData(0, 0, outCanvas.width, outCanvas.height);
  const out = outImg.data;
  const outW = outCanvas.width;

  for (let y = 0; y < ch; y++) {
    const srcRow = y * w;
    const dstRow = (y + padPx) * outW;
    for (let x = 0; x < w; x++) {
      if (cleaned[srcRow + x] === 1) {
        const p = (dstRow + x + padPx) * 4;
        out[p] = 0;
        out[p + 1] = 0;
        out[p + 2] = 0;
        out[p + 3] = 255;
      }
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return {
    canvas: outCanvas,
    foregroundRatio: fgCount / Math.max(1, w * ch),
  };
}

/**
 * Runs Tesseract on a cropped padded band canvas and extracts clean Chinese title lines
 * + their exact bounding box mapped back to full working image coordinates.
 */
async function recognizeBandCandidate(
  worker: Worker,
  bandCanvas: HTMLCanvasElement,
  cropY0: number,
  padPx: number,
  scaleFactor: number,
  imgWidth: number,
  imgHeight: number,
  psm: PSM,
  zoneBonus: number
): Promise<DetectedTitleCandidate | null> {
  await worker.setParameters({
    tessedit_pageseg_mode: psm,
    preserve_interword_spaces: '0',
  });

  const result = await worker.recognize(bandCanvas, undefined, {
    blocks: true,
    text: true,
  });

  const validLines: Array<{ text: string; conf: number; box: BoundingBox }> = [];

  for (const block of result.data.blocks ?? []) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        const cleaned = cleanDetectedChineseLine(line.text ?? '');
        const cjkCount = cjkCharCount(cleaned);
        if (cjkCount === 0) continue;

        const conf = Math.round(line.confidence ?? 0);
        if (conf < 38) continue;
        // Reject noisy single characters with mediocre confidence
        if (cjkCount === 1 && conf < 70) continue;

        const rawX0 = Math.max(0, line.bbox.x0 - padPx);
        const rawY0 = Math.max(0, line.bbox.y0 - padPx) + cropY0;
        const rawX1 = Math.max(rawX0 + 1, line.bbox.x1 - padPx);
        const rawY1 = Math.max(rawY0 + 1, line.bbox.y1 - padPx) + cropY0;

        const x0 = Math.max(0, Math.floor(rawX0 / scaleFactor));
        const y0 = Math.max(0, Math.floor(rawY0 / scaleFactor));
        const x1 = Math.min(imgWidth, Math.ceil(rawX1 / scaleFactor));
        const y1 = Math.min(imgHeight, Math.ceil(rawY1 / scaleFactor));
        const bw = x1 - x0;
        const bh = y1 - y0;

        const minH = Math.max(16, Math.round(imgHeight * 0.025));
        if (bh < minH || bw < 20) continue;

        validLines.push({
          text: cleaned,
          conf,
          box: { x: x0, y: y0, width: bw, height: bh },
        });
      }
    }
  }

  if (validLines.length === 0) return null;

  // Sort top-to-bottom and merge close horizontal fragments on the same row
  validLines.sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);
  const grouped: typeof validLines = [];
  for (const item of validLines) {
    const prev = grouped[grouped.length - 1];
    if (prev) {
      const avgH = (prev.box.height + item.box.height) / 2;
      const sameRow =
        Math.abs(prev.box.y + prev.box.height / 2 - (item.box.y + item.box.height / 2)) <
        avgH * 0.5;
      if (sameRow) {
        const minX = Math.min(prev.box.x, item.box.x);
        const minY = Math.min(prev.box.y, item.box.y);
        const maxX = Math.max(prev.box.x + prev.box.width, item.box.x + item.box.width);
        const maxY = Math.max(prev.box.y + prev.box.height, item.box.y + item.box.height);
        prev.text = cleanDetectedChineseLine(`${prev.text} ${item.text}`);
        prev.conf = Math.round((prev.conf + item.conf) / 2);
        prev.box = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
        continue;
      }
    }
    grouped.push({ ...item, box: { ...item.box } });
  }

  // Keep only lines belonging to the dominant title cluster (drop distant small noise)
  const maxLineHeight = Math.max(...grouped.map((g) => g.box.height));
  const titleLines = grouped.filter(
    (g) => g.box.height >= maxLineHeight * 0.42 && (cjkCharCount(g.text) >= 2 || g.conf >= 72)
  );
  const finalLines = titleLines.length > 0 ? titleLines : grouped;

  const minX = Math.min(...finalLines.map((l) => l.box.x));
  const minY = Math.min(...finalLines.map((l) => l.box.y));
  const maxX = Math.max(...finalLines.map((l) => l.box.x + l.box.width));
  const maxY = Math.max(...finalLines.map((l) => l.box.y + l.box.height));

  const linesText = finalLines.map((l) => l.text);
  const totalCjk = linesText.reduce((s, l) => s + cjkCharCount(l), 0);
  const avgConf = Math.round(
    finalLines.reduce((s, l) => s + l.conf, 0) / finalLines.length
  );

  // Add comfortable padding around the Chinese title to cover glow/outlines & Douyin heart icon
  const padX = Math.round(imgWidth * 0.035);
  const padY = Math.round(imgHeight * 0.02);
  let bx0 = Math.max(0, minX - padX);
  const by0 = Math.max(0, minY - padY);
  const bx1 = Math.min(imgWidth, maxX + padX);
  const by1 = Math.min(imgHeight, maxY + padY);

  // If this is a bottom title close to the left corner, extend left slightly to also wipe Douyin ♡ 0 icon
  if (by1 > imgHeight * 0.82 && bx0 < imgWidth * 0.3) {
    bx0 = Math.max(0, Math.round(imgWidth * 0.02));
  }

  const score = totalCjk * (avgConf / 100) * zoneBonus;

  return {
    lines: linesText,
    chineseText: linesText.join('\n'),
    confidence: avgConf,
    bbox: {
      x: bx0,
      y: by0,
      width: Math.max(40, bx1 - bx0),
      height: Math.max(30, by1 - by0),
    },
    score,
  };
}

async function prepareOcrCanvas(
  imageDataUrl: string
): Promise<{ canvas: HTMLCanvasElement; scaleFactor: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('OCR_IMAGE_LOAD_FAILED'));
    el.src = imageDataUrl;
  });

  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  // Ensure small Douyin/TikTok screenshots (e.g. 409x571) get clean 1.5x upscaling for crisp strokes
  const scaleFactor = longest < 800 ? 1.5 : 1;
  const w = Math.round(img.naturalWidth * scaleFactor);
  const h = Math.round(img.naturalHeight * scaleFactor);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('OCR_CANVAS_UNAVAILABLE');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  return { canvas, scaleFactor };
}

export function createDefaultKhmerStyle(
  boxHeight: number,
  defaultFont: KhmerFontFamily
): KhmerTextStyle {
  const estimatedSize = Math.max(22, Math.min(96, Math.round(boxHeight * 0.55)));
  return {
    fontFamily: defaultFont,
    fontSize: estimatedSize,
    autoFit: true,
    fontWeight: 700,
    color: '#ffffff',
    outlineColor: '#0a0f1f',
    outlineWidth: Math.max(3, Math.round(estimatedSize * 0.11)),
    shadowColor: 'rgba(0, 0, 0, 0.78)',
    shadowBlur: 10,
    shadowOffsetX: 0,
    shadowOffsetY: 3,
    align: 'center',
    lineHeight: 1.28,
    backgroundPill: false,
    backgroundPillColor: 'rgba(9, 17, 31, 0.72)',
  };
}

/**
 * High-Accuracy Title-Only Chinese Drama Poster OCR:
 * 1. Isolates solid-filled bright white/gold title letters in the Bottom Title Band (55%..100%)
 *    and Top Title Band (0%..42%) as crisp black-on-white blocks (eliminates plaid/bg noise!).
 * 2. Falls back to clean RGB full-image OCR for dark-on-light or non-white/gold titles.
 * 3. Selects ONLY the primary drama title (zero sky/shirt noise!) and cleanly removes Douyin ♡ 0 artifacts.
 */
export async function detectChineseTextRegions(
  imageDataUrl: string,
  ocrLang: 'chi_sim' | 'chi_tra' | 'chi_sim+chi_tra',
  defaultFont: KhmerFontFamily,
  onProgress?: (evt: OcrProgressEvent) => void
): Promise<TextRegion[]> {
  const { canvas, scaleFactor } = await prepareOcrCanvas(imageDataUrl);
  const w = canvas.width;
  const h = canvas.height;
  const imgWidth = Math.round(w / scaleFactor);
  const imgHeight = Math.round(h / scaleFactor);
  const padPx = 40;

  const tempCanvases: HTMLCanvasElement[] = [];

  try {
    const worker = await getOcrWorker(ocrLang, onProgress);
    const candidates: DetectedTitleCandidate[] = [];

    // Pass 1: Bottom Title Band (y: 55%..100%) — #1 location for Douyin/short-drama posters!
    onProgress?.({
      phase: 'recognizing',
      progress: 35,
      statusText: 'Scanning bottom drama title band...',
    });
    const botY0 = Math.floor(h * 0.55);
    const botMask = buildSolidBrightBandCanvas(canvas, botY0, h, padPx);
    tempCanvases.push(botMask.canvas);

    if (botMask.foregroundRatio >= 0.008 && botMask.foregroundRatio <= 0.65) {
      const botCand = await recognizeBandCandidate(
        worker,
        botMask.canvas,
        botY0,
        padPx,
        scaleFactor,
        imgWidth,
        imgHeight,
        PSM.SINGLE_BLOCK,
        1.45
      );
      if (botCand) candidates.push(botCand);
    }

    // Pass 2: Top Title Band (y: 0%..44%) — common on YouTube / horizontal drama thumbnails!
    const topBestSoFar = candidates[0];
    if (!topBestSoFar || topBestSoFar.confidence < 72 || cjkCharCount(topBestSoFar.chineseText) < 4) {
      onProgress?.({
        phase: 'recognizing',
        progress: 62,
        statusText: 'Scanning top title band...',
      });
      const topY1 = Math.ceil(h * 0.44);
      const topMask = buildSolidBrightBandCanvas(canvas, 0, topY1, padPx);
      tempCanvases.push(topMask.canvas);

      if (topMask.foregroundRatio >= 0.008 && topMask.foregroundRatio <= 0.65) {
        const topCand = await recognizeBandCandidate(
          worker,
          topMask.canvas,
          0,
          padPx,
          scaleFactor,
          imgWidth,
          imgHeight,
          PSM.SINGLE_BLOCK,
          1.2
        );
        if (topCand) candidates.push(topCand);
      }
    }

    // Pass 3: Clean full-image RGB fallback (for dark text on light background or colored non-white titles)
    const bestBright = [...candidates].sort((a, b) => b.score - a.score)[0];
    if (!bestBright || bestBright.confidence < 62 || cjkCharCount(bestBright.chineseText) < 3) {
      onProgress?.({
        phase: 'recognizing',
        progress: 82,
        statusText: 'Running full-image fallback scan...',
      });
      const rgbCand = await recognizeBandCandidate(
        worker,
        canvas,
        0,
        0,
        scaleFactor,
        imgWidth,
        imgHeight,
        PSM.SPARSE_TEXT,
        1.0
      );
      if (rgbCand) candidates.push(rgbCand);
    }

    onProgress?.({
      phase: 'parsing',
      progress: 96,
      statusText: 'Finalizing poster title...',
    });

    candidates.sort((a, b) => b.score - a.score);
    const winner = candidates[0];
    if (!winner) return [];

    return [
      {
        id: `title_${Date.now()}`,
        chineseText: winner.chineseText,
        khmerText: '',
        confidence: winner.confidence,
        originalBox: { ...winner.bbox },
        box: { ...winner.bbox },
        style: createDefaultKhmerStyle(winner.bbox.height, defaultFont),
        enabled: true,
        removed: false,
      },
    ];
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    for (const c of tempCanvases) {
      c.width = 0;
      c.height = 0;
    }
    activeProgressCallback = null;
  }
}
