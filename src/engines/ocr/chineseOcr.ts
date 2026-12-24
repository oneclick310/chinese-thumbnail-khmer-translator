import { createWorker, PSM, type Worker } from 'tesseract.js';
import type { BoundingBox, KhmerFontFamily, KhmerTextStyle, TextRegion } from '../../types';

export interface OcrProgressEvent {
  phase: 'loading' | 'recognizing' | 'parsing';
  progress: number; // 0..100
  statusText: string;
}

interface RawDetectedLine {
  text: string;
  confidence: number;
  bbox: BoundingBox;
}

const CJK_REGEX = /[\u3400-\u9FFF\uF900-\uFAFF]/;

let activeWorker: Worker | null = null;
let activeLangKey: string | null = null;
let activeProgressCallback: ((evt: OcrProgressEvent) => void) | null = null;

/**
 * Creates or reuses a single Tesseract.js WebAssembly worker so iPhone Safari
 * does not spawn multiple heavy workers in RAM.
 */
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
        progress: isRecognizing ? 35 + Math.round(pct * 0.55) : Math.round(pct * 0.35),
        statusText: msg.status || 'Processing...',
      });
    },
  });

  await worker.setParameters({
    tessedit_pageseg_mode: PSM.SPARSE_TEXT,
    preserve_interword_spaces: '0',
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

/**
 * Cleans spaces that Tesseract commonly injects between adjacent Chinese characters
 * while keeping normal spaces around Latin/number tokens.
 */
function cleanChineseSpacing(raw: string): string {
  return raw
    .replace(/\r?\n/g, ' ')
    .replace(/([\u3400-\u9FFF\uF900-\uFAFF])\s+(?=[\u3400-\u9FFF\uF900-\uFAFF])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Merges fragmented boxes that lie on the same horizontal text line.
 */
function mergeAdjacentLines(lines: RawDetectedLine[]): RawDetectedLine[] {
  if (lines.length <= 1) return lines;

  const sorted = [...lines].sort((a, b) => {
    const dy = a.bbox.y - b.bbox.y;
    if (Math.abs(dy) > Math.min(a.bbox.height, b.bbox.height) * 0.55) {
      return dy;
    }
    return a.bbox.x - b.bbox.x;
  });

  const merged: RawDetectedLine[] = [];

  for (const current of sorted) {
    const prev = merged[merged.length - 1];
    if (!prev) {
      merged.push({ ...current, bbox: { ...current.bbox } });
      continue;
    }

    const prevCenterY = prev.bbox.y + prev.bbox.height / 2;
    const currCenterY = current.bbox.y + current.bbox.height / 2;
    const avgHeight = (prev.bbox.height + current.bbox.height) / 2;
    const sameRow = Math.abs(prevCenterY - currCenterY) < avgHeight * 0.45;
    const horizontalGap = current.bbox.x - (prev.bbox.x + prev.bbox.width);
    const closeEnough = horizontalGap >= -avgHeight * 0.4 && horizontalGap < avgHeight * 1.4;

    if (sameRow && closeEnough) {
      const minX = Math.min(prev.bbox.x, current.bbox.x);
      const minY = Math.min(prev.bbox.y, current.bbox.y);
      const maxX = Math.max(prev.bbox.x + prev.bbox.width, current.bbox.x + current.bbox.width);
      const maxY = Math.max(prev.bbox.y + prev.bbox.height, current.bbox.y + current.bbox.height);
      prev.text = cleanChineseSpacing(`${prev.text}${current.text}`);
      prev.confidence = Math.round((prev.confidence + current.confidence) / 2);
      prev.bbox = {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      };
    } else {
      merged.push({ ...current, bbox: { ...current.bbox } });
    }
  }

  return merged;
}

/**
 * Lightly enhances contrast and upscales very small thumbnails on a temporary canvas
 * to improve Tesseract Chinese character accuracy without altering the user's original image.
 */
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
  // Upscale small images so Chinese strokes have enough pixels for LSTM OCR, cap for iPhone RAM
  const scaleFactor = longest < 720 ? 1.5 : 1;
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
  const estimatedSize = Math.max(18, Math.min(96, Math.round(boxHeight * 0.72)));
  return {
    fontFamily: defaultFont,
    fontSize: estimatedSize,
    autoFit: true,
    fontWeight: 700,
    color: '#ffffff',
    outlineColor: '#0a0f1f',
    outlineWidth: Math.max(2, Math.round(estimatedSize * 0.11)),
    shadowColor: 'rgba(0, 0, 0, 0.72)',
    shadowBlur: 8,
    shadowOffsetX: 0,
    shadowOffsetY: 3,
    align: 'center',
    lineHeight: 1.25,
    backgroundPill: false,
    backgroundPillColor: 'rgba(9, 17, 31, 0.72)',
  };
}

/**
 * Runs real on-device Tesseract.js Chinese OCR on a thumbnail image and returns
 * structured TextRegion objects mapped accurately to image pixel coordinates.
 */
export async function detectChineseTextRegions(
  imageDataUrl: string,
  ocrLang: 'chi_sim' | 'chi_tra' | 'chi_sim+chi_tra',
  defaultFont: KhmerFontFamily,
  onProgress?: (evt: OcrProgressEvent) => void
): Promise<TextRegion[]> {
  const { canvas, scaleFactor } = await prepareOcrCanvas(imageDataUrl);
  const imgWidth = Math.round(canvas.width / scaleFactor);
  const imgHeight = Math.round(canvas.height / scaleFactor);

  try {
    const worker = await getOcrWorker(ocrLang, onProgress);

    // IMPORTANT: Tesseract.js v7 requires { blocks: true } to populate bounding boxes
    const result = await worker.recognize(canvas, undefined, {
      blocks: true,
      text: true,
    });

    onProgress?.({
      phase: 'parsing',
      progress: 94,
      statusText: 'Extracting Chinese bounding boxes...',
    });

    const rawLines: RawDetectedLine[] = [];
    const blocks = result.data.blocks ?? [];

    for (const block of blocks) {
      for (const paragraph of block.paragraphs ?? []) {
        for (const line of paragraph.lines ?? []) {
          const cleanedText = cleanChineseSpacing(line.text ?? '');
          if (!cleanedText || !CJK_REGEX.test(cleanedText)) continue;
          if ((line.confidence ?? 0) < 28) continue;

          const x0 = Math.max(0, Math.floor(line.bbox.x0 / scaleFactor));
          const y0 = Math.max(0, Math.floor(line.bbox.y0 / scaleFactor));
          const x1 = Math.min(imgWidth, Math.ceil(line.bbox.x1 / scaleFactor));
          const y1 = Math.min(imgHeight, Math.ceil(line.bbox.y1 / scaleFactor));
          const width = x1 - x0;
          const height = y1 - y0;

          if (width < 12 || height < 10) continue;

          rawLines.push({
            text: cleanedText,
            confidence: Math.round(line.confidence ?? 0),
            bbox: { x: x0, y: y0, width, height },
          });
        }
      }
    }

    const merged = mergeAdjacentLines(rawLines);

    return merged.map((line, index) => {
      const box: BoundingBox = { ...line.bbox };
      return {
        id: `region_${Date.now()}_${index}`,
        chineseText: line.text,
        khmerText: '',
        confidence: line.confidence,
        originalBox: { ...box },
        box,
        style: createDefaultKhmerStyle(box.height, defaultFont),
        enabled: true,
        removed: false,
      };
    });
  } finally {
    // Release temporary OCR preprocessing canvas memory for iPhone Safari
    canvas.width = 0;
    canvas.height = 0;
    activeProgressCallback = null;
  }
}
