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
 * Creates or reuses a single Tesseract.js WebAssembly worker for iPhone RAM safety.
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
        progress: isRecognizing ? 30 + Math.round(pct * 0.55) : Math.round(pct * 0.3),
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

function cleanChineseSpacing(raw: string): string {
  return raw
    .replace(/\r?\n/g, ' ')
    .replace(/([\u3400-\u9FFF\uF900-\uFAFF])\s+(?=[\u3400-\u9FFF\uF900-\uFAFF])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cjkCharCount(text: string): number {
  return (text.match(/[\u3400-\u9FFF\uF900-\uFAFF]/g) || []).length;
}

function boxesOverlap(a: BoundingBox, b: BoundingBox): boolean {
  const xOverlap = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const yOverlap = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const inter = xOverlap * yOverlap;
  if (inter <= 0) return false;
  const minArea = Math.min(a.width * a.height, b.width * b.height);
  return inter / Math.max(1, minArea) > 0.35;
}

/**
 * Merges fragmented boxes lying on the same horizontal row.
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
    const sameRow = Math.abs(prevCenterY - currCenterY) < avgHeight * 0.5;
    const horizontalGap = current.bbox.x - (prev.bbox.x + prev.bbox.width);
    const closeEnough = horizontalGap >= -avgHeight * 0.5 && horizontalGap < avgHeight * 1.6;

    if (sameRow && closeEnough) {
      const minX = Math.min(prev.bbox.x, current.bbox.x);
      const minY = Math.min(prev.bbox.y, current.bbox.y);
      const maxX = Math.max(prev.bbox.x + prev.bbox.width, current.bbox.x + current.bbox.width);
      const maxY = Math.max(prev.bbox.y + prev.bbox.height, current.bbox.y + current.bbox.height);
      prev.text = cleanChineseSpacing(`${prev.text} ${current.text}`);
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
 * Extracts lines from a Tesseract recognize result and maps back to image coordinates.
 */
function extractRawLinesFromBlocks(
  blocks: Array<{
    paragraphs?: Array<{
      lines?: Array<{
        text?: string;
        confidence?: number;
        bbox: { x0: number; y0: number; x1: number; y1: number };
      }>;
    }>;
  }> | null,
  scaleFactor: number,
  imgWidth: number,
  imgHeight: number
): RawDetectedLine[] {
  const out: RawDetectedLine[] = [];
  for (const block of blocks ?? []) {
    for (const paragraph of block.paragraphs ?? []) {
      for (const line of paragraph.lines ?? []) {
        const cleanedText = cleanChineseSpacing(line.text ?? '');
        if (!cleanedText || !CJK_REGEX.test(cleanedText)) continue;
        const conf = Math.round(line.confidence ?? 0);
        if (conf < 34) continue;

        const x0 = Math.max(0, Math.floor(line.bbox.x0 / scaleFactor));
        const y0 = Math.max(0, Math.floor(line.bbox.y0 / scaleFactor));
        const x1 = Math.min(imgWidth, Math.ceil(line.bbox.x1 / scaleFactor));
        const y1 = Math.min(imgHeight, Math.ceil(line.bbox.y1 / scaleFactor));
        const width = x1 - x0;
        const height = y1 - y0;

        // Filter out tiny background noise / sky clouds / shirt wrinkles
        const minTitleHeight = Math.max(18, Math.round(imgHeight * 0.028));
        if (height < minTitleHeight || width < 22) continue;

        // Single stray CJK char with low confidence is almost always background texture noise
        if (cjkCharCount(cleanedText) === 1 && conf < 62 && height < imgHeight * 0.06) {
          continue;
        }

        out.push({
          text: cleanedText,
          confidence: conf,
          bbox: { x: x0, y: y0, width, height },
        });
      }
    }
  }
  return out;
}

/**
 * Builds a binary high-contrast canvas isolating classic bright white/gold outlined
 * Chinese drama poster titles as crisp black letters on pure white background.
 */
function buildBrightTitleMaskCanvas(
  sourceCanvas: HTMLCanvasElement
): HTMLCanvasElement {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const srcCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const dstCtx = maskCanvas.getContext('2d');
  if (!srcCtx || !dstCtx) return maskCanvas;

  const srcData = srcCtx.getImageData(0, 0, w, h).data;
  const lum = new Uint8Array(w * h);
  const brightText = new Uint8Array(w * h);

  for (let i = 0, p = 0; i < w * h; i++, p += 4) {
    const r = srcData[p];
    const g = srcData[p + 1];
    const b = srcData[p + 2];
    const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    lum[i] = l;

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const isBrightWhite = l >= 208 && maxC - minC <= 58;
    const isBrightGold = r >= 205 && g >= 165 && b <= 135;
    if (isBrightWhite || isBrightGold) {
      brightText[i] = 1;
    }
  }

  // Keep bright text pixels that sit within a title stroke distance of dark outlines/shadows
  const outImg = dstCtx.createImageData(w, h);
  const out = outImg.data;
  const radius = Math.max(4, Math.min(12, Math.round(Math.min(w, h) * 0.012)));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      let isStroke = false;

      if (brightText[idx] === 1) {
        // Check 8 directions at stroke radius for dark outline or shadow contrast
        const checks = [
          [x - radius, y],
          [x + radius, y],
          [x, y - radius],
          [x, y + radius],
          [x - radius, y - radius],
          [x + radius, y + radius],
          [x - radius, y + radius],
          [x + radius, y - radius],
        ];
        for (const [nx, ny] of checks) {
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            if (lum[ny * w + nx] < 115) {
              isStroke = true;
              break;
            }
          }
        }
      }

      const v = isStroke ? 0 : 255;
      const p = idx * 4;
      out[p] = v;
      out[p + 1] = v;
      out[p + 2] = v;
      out[p + 3] = 255;
    }
  }

  dstCtx.putImageData(outImg, 0, 0);
  return maskCanvas;
}

/**
 * Expands the detected title bounding box across the local title band so stylized
 * adjacent white/gold Chinese title glyphs (which Tesseract might partially miss)
 * are 100% covered and completely erased when inpainting!
 */
function expandTitleBoxToCoverAllChineseStrokes(
  sourceCanvas: HTMLCanvasElement,
  scaleFactor: number,
  seedBox: BoundingBox,
  imgWidth: number,
  imgHeight: number
): BoundingBox {
  const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return seedBox;

  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const data = ctx.getImageData(0, 0, w, h).data;

  const seedCenterY = seedBox.y + seedBox.height / 2;
  const isBottomTitle = seedCenterY > imgHeight * 0.55;
  const isTopTitle = seedCenterY < imgHeight * 0.42;

  // Constrain vertical search strictly inside the title zone so actors' faces are NEVER touched!
  const bandMinY = isBottomTitle
    ? Math.max(0, Math.floor(Math.min(seedBox.y - imgHeight * 0.14, imgHeight * 0.62) * scaleFactor))
    : isTopTitle
      ? Math.max(0, Math.floor((seedBox.y - imgHeight * 0.08) * scaleFactor))
      : Math.max(0, Math.floor((seedBox.y - seedBox.height * 0.6) * scaleFactor));

  const bandMaxY = isBottomTitle
    ? Math.min(h - 1, Math.ceil(Math.max(seedBox.y + seedBox.height + imgHeight * 0.06, imgHeight * 0.96) * scaleFactor))
    : isTopTitle
      ? Math.min(h - 1, Math.ceil(Math.min(seedBox.y + seedBox.height + imgHeight * 0.14, imgHeight * 0.42) * scaleFactor))
      : Math.min(h - 1, Math.ceil((seedBox.y + seedBox.height * 1.6) * scaleFactor));

  const bandMinX = Math.max(0, Math.floor(imgWidth * 0.04 * scaleFactor));
  const bandMaxX = Math.min(w - 1, Math.ceil(imgWidth * 0.96 * scaleFactor));

  // Count high-contrast outlined bright title pixels per column & row inside the band
  const colCounts = new Int32Array(w);
  const rowCounts = new Int32Array(h);
  const step = Math.max(1, Math.round(scaleFactor));
  const edgeOffset = Math.max(4, Math.round(7 * scaleFactor));

  for (let y = bandMinY; y <= bandMaxY; y += step) {
    for (let x = bandMinX; x <= bandMaxX; x += step) {
      const p = (y * w + x) * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const isBrightWhite = l >= 210 && maxC - minC <= 52;
      const isBrightGold = r >= 205 && g >= 165 && b <= 130;
      if (!isBrightWhite && !isBrightGold) continue;

      // Verify dark outline/shadow right beneath or beside (classic drama title stroke)
      const ny = Math.min(h - 1, y + edgeOffset);
      const nx = Math.min(w - 1, x + edgeOffset);
      const pDown = (ny * w + x) * 4;
      const pRight = (y * w + nx) * 4;
      const lDown = 0.299 * data[pDown] + 0.587 * data[pDown + 1] + 0.114 * data[pDown + 2];
      const lRight = 0.299 * data[pRight] + 0.587 * data[pRight + 1] + 0.114 * data[pRight + 2];
      if (lDown < 105 || lRight < 105) {
        colCounts[x]++;
        rowCounts[y]++;
      }
    }
  }

  let expMinX = Math.floor(seedBox.x * scaleFactor);
  let expMaxX = Math.ceil((seedBox.x + seedBox.width) * scaleFactor);
  let expMinY = Math.floor(seedBox.y * scaleFactor);
  let expMaxY = Math.ceil((seedBox.y + seedBox.height) * scaleFactor);

  // Grow left & right while bright outlined title columns exist within gap tolerance
  const maxHorizontalGap = Math.round(w * 0.09);
  const colThreshold = Math.max(2, Math.round((bandMaxY - bandMinY) * 0.015 / step));

  let gap = 0;
  for (let x = expMinX; x >= bandMinX; x -= step) {
    if (colCounts[x] >= colThreshold) {
      expMinX = x;
      gap = 0;
    } else {
      gap += step;
      if (gap > maxHorizontalGap) break;
    }
  }

  gap = 0;
  for (let x = expMaxX; x <= bandMaxX; x += step) {
    if (colCounts[x] >= colThreshold) {
      expMaxX = x;
      gap = 0;
    } else {
      gap += step;
      if (gap > maxHorizontalGap) break;
    }
  }

  // Grow up & down within the constrained title band
  const maxVerticalGap = Math.round(h * 0.045);
  const rowThreshold = Math.max(3, Math.round((expMaxX - expMinX) * 0.02 / step));

  gap = 0;
  for (let y = expMinY; y >= bandMinY; y -= step) {
    if (rowCounts[y] >= rowThreshold) {
      expMinY = y;
      gap = 0;
    } else {
      gap += step;
      if (gap > maxVerticalGap) break;
    }
  }

  gap = 0;
  for (let y = expMaxY; y <= bandMaxY; y += step) {
    if (rowCounts[y] >= rowThreshold) {
      expMaxY = y;
      gap = 0;
    } else {
      gap += step;
      if (gap > maxVerticalGap) break;
    }
  }

  // Add generous stroke margin so 3D drop shadows around Chinese title are fully covered
  const padX = Math.round(imgWidth * 0.02);
  const padY = Math.round(imgHeight * 0.015);
  const finalX = Math.max(0, Math.floor(expMinX / scaleFactor) - padX);
  const finalY = Math.max(0, Math.floor(expMinY / scaleFactor) - padY);
  const finalX2 = Math.min(imgWidth, Math.ceil(expMaxX / scaleFactor) + padX);
  const finalY2 = Math.min(imgHeight, Math.ceil(expMaxY / scaleFactor) + padY);

  return {
    x: finalX,
    y: finalY,
    width: Math.max(seedBox.width, finalX2 - finalX),
    height: Math.max(seedBox.height, finalY2 - finalY),
  };
}

/**
 * Selects ONLY the main poster title cluster (ignoring stray corner watermarks,
 * sky noise, and clothing fragments) and merges it into one clean unified title region.
 */
function selectMainTitleCluster(
  lines: RawDetectedLine[],
  imgWidth: number,
  imgHeight: number
): RawDetectedLine | null {
  if (lines.length === 0) return null;

  // Group lines into vertical clusters
  const sorted = [...lines].sort((a, b) => a.bbox.y - b.bbox.y);
  const clusters: RawDetectedLine[][] = [];

  for (const line of sorted) {
    let added = false;
    for (const cluster of clusters) {
      const last = cluster[cluster.length - 1];
      const maxH = Math.max(last.bbox.height, line.bbox.height, imgHeight * 0.045);
      const verticalGap = line.bbox.y - (last.bbox.y + last.bbox.height);
      if (verticalGap <= maxH * 2.2) {
        cluster.push(line);
        added = true;
        break;
      }
    }
    if (!added) {
      clusters.push([line]);
    }
  }

  // Score each cluster: prefer larger poster title area & classic bottom/top title placement
  let bestCluster: RawDetectedLine[] = clusters[0];
  let bestScore = -1;

  for (const cluster of clusters) {
    let totalArea = 0;
    let totalChars = 0;
    let minY = imgHeight;
    let maxY = 0;

    for (const item of cluster) {
      totalArea += item.bbox.width * item.bbox.height;
      totalChars += cjkCharCount(item.text);
      minY = Math.min(minY, item.bbox.y);
      maxY = Math.max(maxY, item.bbox.y + item.bbox.height);
    }

    const centerYRatio = ((minY + maxY) / 2) / imgHeight;
    // Drama poster titles almost always sit in the bottom 42% (highest weight) or top 32%
    const zoneBonus =
      centerYRatio >= 0.56 ? 2.2 : centerYRatio <= 0.34 ? 1.45 : 0.7;

    const normalizedArea = totalArea / (imgWidth * imgHeight);
    const score = normalizedArea * 100 * zoneBonus + totalChars * 0.35;

    if (score > bestScore) {
      bestScore = score;
      bestCluster = cluster;
    }
  }

  // Combine all lines in the winning main title cluster into 1 cohesive title region
  const ordered = [...bestCluster].sort((a, b) => a.bbox.y - b.bbox.y || a.bbox.x - b.bbox.x);
  const minX = Math.min(...ordered.map((l) => l.bbox.x));
  const minY = Math.min(...ordered.map((l) => l.bbox.y));
  const maxX = Math.max(...ordered.map((l) => l.bbox.x + l.bbox.width));
  const maxY = Math.max(...ordered.map((l) => l.bbox.y + l.bbox.height));

  const combinedText = cleanChineseSpacing(ordered.map((l) => l.text).join(' '));
  const avgConfidence = Math.round(
    ordered.reduce((s, l) => s + l.confidence, 0) / ordered.length
  );

  return {
    text: combinedText,
    confidence: avgConfidence,
    bbox: {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    },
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
 * Title-Only Chinese Poster OCR:
 * 1. Runs 2 complementary passes (clean RGB + bright outlined title stroke mask) so bold
 *    stylized white/gold Chinese drama titles are captured accurately.
 * 2. Filters out sky/shirt/watermark noise and selects ONLY the main poster title block.
 * 3. Expands the erasure bounding box across all connected bright Chinese title strokes
 *    so 100% of Chinese title lettering is erased cleanly before rendering Khmer text!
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
  let maskCanvas: HTMLCanvasElement | null = null;

  try {
    const worker = await getOcrWorker(ocrLang, onProgress);

    // Pass 1: Clean RGB image
    const pass1 = await worker.recognize(canvas, undefined, {
      blocks: true,
      text: true,
    });
    const linesPass1 = extractRawLinesFromBlocks(
      pass1.data.blocks,
      scaleFactor,
      imgWidth,
      imgHeight
    );

    // Pass 2: Bright outlined poster title mask (catches stylized white/gold titles!)
    onProgress?.({
      phase: 'recognizing',
      progress: 78,
      statusText: 'Scanning stylized poster title strokes...',
    });
    maskCanvas = buildBrightTitleMaskCanvas(canvas);
    const pass2 = await worker.recognize(maskCanvas, undefined, {
      blocks: true,
      text: true,
    });
    const linesPass2 = extractRawLinesFromBlocks(
      pass2.data.blocks,
      scaleFactor,
      imgWidth,
      imgHeight
    );

    // Combine Pass 1 & Pass 2, deduplicating overlapping boxes (keep higher char count / confidence)
    const combined: RawDetectedLine[] = [...linesPass1];
    for (const candidate of linesPass2) {
      const overlapIdx = combined.findIndex((existing) =>
        boxesOverlap(existing.bbox, candidate.bbox)
      );
      if (overlapIdx === -1) {
        combined.push(candidate);
      } else {
        const existing = combined[overlapIdx];
        if (
          cjkCharCount(candidate.text) > cjkCharCount(existing.text) ||
          (cjkCharCount(candidate.text) === cjkCharCount(existing.text) &&
            candidate.confidence > existing.confidence)
        ) {
          combined[overlapIdx] = candidate;
        }
      }
    }

    onProgress?.({
      phase: 'parsing',
      progress: 94,
      statusText: 'Isolating main poster title area...',
    });

    const mergedLines = mergeAdjacentLines(combined);
    const mainTitle = selectMainTitleCluster(mergedLines, imgWidth, imgHeight);

    if (!mainTitle) {
      return [];
    }

    // Expand erasure box to cover ALL adjacent bright stylized Chinese title strokes
    const fullTitleBox = expandTitleBoxToCoverAllChineseStrokes(
      canvas,
      scaleFactor,
      mainTitle.bbox,
      imgWidth,
      imgHeight
    );

    return [
      {
        id: `title_${Date.now()}`,
        chineseText: mainTitle.text,
        khmerText: '',
        confidence: mainTitle.confidence,
        originalBox: { ...fullTitleBox },
        box: { ...fullTitleBox },
        style: createDefaultKhmerStyle(fullTitleBox.height, defaultFont),
        enabled: true,
        removed: false,
      },
    ];
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    if (maskCanvas) {
      maskCanvas.width = 0;
      maskCanvas.height = 0;
    }
    activeProgressCallback = null;
  }
}
