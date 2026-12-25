import { createWorker, PSM, type Worker } from 'tesseract.js';
import type { BoundingBox, KhmerFontFamily, KhmerTextStyle, TextRegion } from '../../types';

export interface OcrProgressEvent {
  phase: 'loading' | 'recognizing' | 'parsing';
  progress: number; // 0..100
  statusText: string;
}

interface RawBoxLine {
  text: string;
  conf: number;
  box: BoundingBox;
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
        progress: isRecognizing ? 20 + Math.round(pct * 0.65) : Math.round(pct * 0.2),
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
    .replace(/^[^0-9\u3400-\u9FFF\uF900-\uFAFF]+/, '')
    .replace(/^[oO0]{1,3}[\s。.·•]+(?=[\u3400-\u9FFF\uF900-\uFAFF])/, '')
    .replace(/[^0-9\u3400-\u9FFF\uF900-\uFAFF?!！？]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function overlapRatio(a: BoundingBox, b: BoundingBox): number {
  const xO = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const yO = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const inter = xO * yO;
  if (inter <= 0) return 0;
  const minArea = Math.min(a.width * a.height, b.width * b.height);
  return inter / Math.max(1, minArea);
}

/**
 * Creates a clean SOLID-FILLED black-on-white binary canvas for bright white/gold/yellow
 * Chinese text inside vertical band [cropY0, cropY1].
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

    const isBrightWhite = lum >= 218 && mx - mn <= 50;
    const isBrightGold = r >= 205 && g >= 165 && b <= 135;
    if (isBrightWhite || isBrightGold) {
      mask[i] = 1;
      fgCount++;
    }
  }

  // Light 3x3 speckle removal to drop isolated bokeh dots while preserving bold strokes
  const cleaned = new Uint8Array(w * ch);
  for (let y = 1; y < ch - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      if (mask[idx] === 0) continue;
      const neighbors = mask[idx - 1] + mask[idx + 1] + mask[idx - w] + mask[idx + w];
      if (neighbors >= 2) {
        cleaned[idx] = 1;
      }
    }
  }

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
 * Extracts all valid Chinese text lines from a Tesseract recognition pass.
 */
async function scanCanvasLines(
  worker: Worker,
  targetCanvas: HTMLCanvasElement,
  cropY0: number,
  padPx: number,
  scaleFactor: number,
  imgWidth: number,
  imgHeight: number,
  psm: PSM,
  minConf: number
): Promise<RawBoxLine[]> {
  await worker.setParameters({
    tessedit_pageseg_mode: psm,
    preserve_interword_spaces: '0',
  });

  const result = await worker.recognize(targetCanvas, undefined, {
    blocks: true,
    text: true,
  });

  const lines: RawBoxLine[] = [];

  for (const block of result.data.blocks ?? []) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        const cleaned = cleanDetectedChineseLine(line.text ?? '');
        const cjkCount = cjkCharCount(cleaned);
        if (cjkCount === 0) continue;

        const conf = Math.round(line.confidence ?? 0);
        if (conf < minConf) continue;

        // Require high confidence for isolated 1-char detections to prevent sky/clothing noise
        if (cjkCount === 1 && conf < 74) continue;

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

        const minH = Math.max(15, Math.round(imgHeight * 0.02));
        if (bh < minH || bw < 18) continue;

        lines.push({
          text: cleaned,
          conf,
          box: { x: x0, y: y0, width: bw, height: bh },
        });
      }
    }
  }

  return lines;
}

/**
 * Deduplicates overlapping detections across passes, preferring the detection with
 * more Chinese characters and higher confidence.
 */
function deduplicateLines(allLines: RawBoxLine[]): RawBoxLine[] {
  const result: RawBoxLine[] = [];

  for (const cand of allLines) {
    const idx = result.findIndex((existing) => overlapRatio(existing.box, cand.box) > 0.35);
    if (idx === -1) {
      result.push({ ...cand, box: { ...cand.box } });
    } else {
      const existing = result[idx];
      const candScore = cjkCharCount(cand.text) * (cand.conf / 100);
      const existScore = cjkCharCount(existing.text) * (existing.conf / 100);
      if (candScore > existScore) {
        result[idx] = { ...cand, box: { ...cand.box } };
      }
    }
  }

  return result;
}

/**
 * First merges fragments on the same horizontal row, then groups vertically adjacent
 * lines belonging to the same text block (e.g. a 2-line poster title), while keeping
 * separate Chinese text blocks in different parts of the image as distinct regions!
 */
function clusterIntoChineseBlocks(
  lines: RawBoxLine[],
  imgWidth: number,
  imgHeight: number
): Array<{ text: string; conf: number; box: BoundingBox }> {
  if (lines.length === 0) return [];

  // Step 1: Merge same-row horizontal fragments
  const sorted = [...lines].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);
  const rows: RawBoxLine[] = [];

  for (const item of sorted) {
    const prev = rows[rows.length - 1];
    if (prev) {
      const avgH = (prev.box.height + item.box.height) / 2;
      const sameRow =
        Math.abs(prev.box.y + prev.box.height / 2 - (item.box.y + item.box.height / 2)) <
        avgH * 0.48;
      const horizGap = item.box.x - (prev.box.x + prev.box.width);
      const nearHoriz = horizGap >= -avgH * 0.6 && horizGap < avgH * 2.0;

      if (sameRow && nearHoriz) {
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
    rows.push({ ...item, box: { ...item.box } });
  }

  // Step 2: Group vertically stacked lines that belong to the same Chinese text block
  const blocks: RawBoxLine[][] = [];
  for (const row of rows) {
    let placed = false;
    for (const block of blocks) {
      const last = block[block.length - 1];
      const maxH = Math.max(last.box.height, row.box.height);
      const vGap = row.box.y - (last.box.y + last.box.height);

      // Horizontal overlap / alignment check so left-corner and right-corner tags stay separate
      const overlapX =
        Math.min(last.box.x + last.box.width, row.box.x + row.box.width) -
        Math.max(last.box.x, row.box.x);
      const similarCenter =
        Math.abs(
          last.box.x + last.box.width / 2 - (row.box.x + row.box.width / 2)
        ) < imgWidth * 0.25;

      if (vGap <= maxH * 0.95 && (overlapX > 0 || similarCenter)) {
        block.push(row);
        placed = true;
        break;
      }
    }
    if (!placed) {
      blocks.push([row]);
    }
  }

  // Build final padded block boxes
  return blocks.map((block) => {
    const minX = Math.min(...block.map((l) => l.box.x));
    const minY = Math.min(...block.map((l) => l.box.y));
    const maxX = Math.max(...block.map((l) => l.box.x + l.box.width));
    const maxY = Math.max(...block.map((l) => l.box.y + l.box.height));

    const padX = Math.round(imgWidth * 0.028);
    const padY = Math.round(imgHeight * 0.016);
    let bx0 = Math.max(0, minX - padX);
    const by0 = Math.max(0, minY - padY);
    const bx1 = Math.min(imgWidth, maxX + padX);
    const by1 = Math.min(imgHeight, maxY + padY);

    // Wipe adjacent Douyin ♡ 0 icon at bottom-left if bottom title sits right next to it
    if (by1 > imgHeight * 0.82 && bx0 < imgWidth * 0.3 && maxX - minX > imgWidth * 0.35) {
      bx0 = Math.max(0, Math.round(imgWidth * 0.02));
    }

    const avgConf = Math.round(block.reduce((s, l) => s + l.conf, 0) / block.length);
    return {
      text: block.map((l) => l.text).join('\n'),
      conf: avgConf,
      box: {
        x: bx0,
        y: by0,
        width: Math.max(36, bx1 - bx0),
        height: Math.max(24, by1 - by0),
      },
    };
  });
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
  const estimatedSize = Math.max(20, Math.min(96, Math.round(boxHeight * 0.55)));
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
 * Full-Image Multi-Zone Chinese Text Detector:
 * Scans Bottom band, Top band, Middle band (solid bright white/gold text masks) PLUS
 * full-image clean RGB (for dark/colored Chinese text on banners/badges) so EVERY
 * genuine Chinese text region anywhere on the poster is detected and translated to Khmer!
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
    const collectedLines: RawBoxLine[] = [];

    // Pass 1: Bottom Bright Band (y: 55%..100%)
    onProgress?.({
      phase: 'recognizing',
      progress: 24,
      statusText: 'Scanning bottom Chinese text...',
    });
    const botY0 = Math.floor(h * 0.55);
    const botMask = buildSolidBrightBandCanvas(canvas, botY0, h, padPx);
    tempCanvases.push(botMask.canvas);
    if (botMask.foregroundRatio >= 0.006 && botMask.foregroundRatio <= 0.65) {
      const botLines = await scanCanvasLines(
        worker,
        botMask.canvas,
        botY0,
        padPx,
        scaleFactor,
        imgWidth,
        imgHeight,
        PSM.SINGLE_BLOCK,
        42
      );
      collectedLines.push(...botLines);
    }

    // Pass 2: Top Bright Band (y: 0%..45%)
    onProgress?.({
      phase: 'recognizing',
      progress: 50,
      statusText: 'Scanning top Chinese text...',
    });
    const topY1 = Math.ceil(h * 0.45);
    const topMask = buildSolidBrightBandCanvas(canvas, 0, topY1, padPx);
    tempCanvases.push(topMask.canvas);
    if (topMask.foregroundRatio >= 0.006 && topMask.foregroundRatio <= 0.65) {
      const topLines = await scanCanvasLines(
        worker,
        topMask.canvas,
        0,
        padPx,
        scaleFactor,
        imgWidth,
        imgHeight,
        PSM.SPARSE_TEXT,
        46
      );
      collectedLines.push(...topLines);
    }

    // Pass 3: Full-Image Clean RGB (catches dark text on bright ribbons, colored Chinese badges, middle text!)
    onProgress?.({
      phase: 'recognizing',
      progress: 76,
      statusText: 'Scanning all remaining Chinese text on image...',
    });
    const rgbLines = await scanCanvasLines(
      worker,
      canvas,
      0,
      0,
      scaleFactor,
      imgWidth,
      imgHeight,
      PSM.SPARSE_TEXT,
      54
    );
    collectedLines.push(...rgbLines);

    onProgress?.({
      phase: 'parsing',
      progress: 95,
      statusText: 'Grouping all Chinese text regions...',
    });

    const uniqueLines = deduplicateLines(collectedLines);
    const blocks = clusterIntoChineseBlocks(uniqueLines, imgWidth, imgHeight);

    // Order with largest primary title block first, then remaining Chinese regions top-to-bottom
    const sortedBlocks = [...blocks].sort((a, b) => {
      const areaA = a.box.width * a.box.height;
      const areaB = b.box.width * b.box.height;
      return areaB - areaA;
    });

    return sortedBlocks.map((block, index) => ({
      id: `region_${Date.now()}_${index}`,
      chineseText: block.text,
      khmerText: '',
      confidence: block.conf,
      originalBox: { ...block.box },
      box: { ...block.box },
      style: createDefaultKhmerStyle(block.box.height, defaultFont),
      enabled: true,
      removed: false,
    }));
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
