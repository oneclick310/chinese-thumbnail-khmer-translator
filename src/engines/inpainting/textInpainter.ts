import type { BoundingBox, InpaintMethod, TextRegion } from '../../types';

export interface InpaintOptions {
  method: InpaintMethod;
  paddingPx: number;
}

interface ClampedRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function clampBox(box: BoundingBox, pad: number, width: number, height: number): ClampedRect {
  const x0 = Math.max(0, Math.floor(box.x - pad));
  const y0 = Math.max(0, Math.floor(box.y - pad));
  const x1 = Math.min(width, Math.ceil(box.x + box.width + pad));
  const y1 = Math.min(height, Math.ceil(box.y + box.height + pad));
  return { x0, y0, x1, y1 };
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Deterministic lightweight hash for film-grain matching so reconstructed areas
 * blend naturally into photographic drama posters instead of looking flat/plastic.
 */
function deterministicNoise(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return ((n & 0xffff) / 0xffff) * 2 - 1; // [-1, 1]
}

/**
 * Samples the clean outer border ring around a masked rectangle (excluding pixels
 * that fall inside any other text mask). Returns median RGB and estimated local noise std-dev.
 */
function sampleBorderStats(
  data: Uint8ClampedArray,
  mask: Uint8Array,
  width: number,
  height: number,
  rect: ClampedRect,
  ringThickness = 5
): { r: number; g: number; b: number; grainStd: number } {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];

  const sx0 = Math.max(0, rect.x0 - ringThickness);
  const sy0 = Math.max(0, rect.y0 - ringThickness);
  const sx1 = Math.min(width, rect.x1 + ringThickness);
  const sy1 = Math.min(height, rect.y1 + ringThickness);

  for (let y = sy0; y < sy1; y++) {
    for (let x = sx0; x < sx1; x++) {
      // Only sample exterior ring pixels
      if (x >= rect.x0 && x < rect.x1 && y >= rect.y0 && y < rect.y1) continue;
      const idx = y * width + x;
      if (mask[idx] === 1) continue;

      const p = idx * 4;
      rs.push(data[p]);
      gs.push(data[p + 1]);
      bs.push(data[p + 2]);
    }
  }

  if (rs.length === 0) {
    return { r: 24, g: 28, b: 36, grainStd: 0 };
  }

  const sortNum = (a: number, b: number) => a - b;
  const rsSorted = [...rs].sort(sortNum);
  const gsSorted = [...gs].sort(sortNum);
  const bsSorted = [...bs].sort(sortNum);
  const mid = Math.floor(rsSorted.length / 2);

  const medR = rsSorted[mid];
  const medG = gsSorted[mid];
  const medB = bsSorted[mid];

  // Estimate subtle background texture/grain amplitude (capped conservatively)
  let lumDiffSum = 0;
  const medLum = 0.299 * medR + 0.587 * medG + 0.114 * medB;
  for (let i = 0; i < rs.length; i++) {
    const lum = 0.299 * rs[i] + 0.587 * gs[i] + 0.114 * bs[i];
    lumDiffSum += Math.abs(lum - medLum);
  }
  const mad = lumDiffSum / rs.length;
  const grainStd = Math.min(5.5, mad * 0.35);

  return { r: medR, g: medG, b: medB, grainStd };
}

/**
 * Finds the nearest unmasked boundary pixel along a cardinal ray from (x, y).
 */
function findRayColor(
  orig: Uint8ClampedArray,
  mask: Uint8Array,
  width: number,
  height: number,
  startX: number,
  startY: number,
  dx: number,
  dy: number,
  maxSteps: number
): [number, number, number, number] | null {
  let x = startX + dx;
  let y = startY + dy;
  for (let step = 1; step <= maxSteps; step++) {
    if (x < 0 || x >= width || y < 0 || y >= height) return null;
    const idx = y * width + x;
    if (mask[idx] === 0) {
      // Average 2px deep outside boundary to avoid picking up text shadow edge
      const x2 = Math.min(width - 1, Math.max(0, x + dx * 2));
      const y2 = Math.min(height - 1, Math.max(0, y + dy * 2));
      const idx2 = y2 * width + x2;
      const p1 = idx * 4;
      const p2 = mask[idx2] === 0 ? idx2 * 4 : p1;
      return [
        (orig[p1] + orig[p2]) * 0.5,
        (orig[p1 + 1] + orig[p2 + 1]) * 0.5,
        (orig[p1 + 2] + orig[p2 + 2]) * 0.5,
        step,
      ];
    }
    x += dx;
    y += dy;
  }
  return null;
}

/**
 * Algorithm 1: Boundary-Guided Harmonic Diffusion Inpainting.
 * Reconstructs gradients and lighting smoothly from surrounding clean pixels,
 * runs Gauss-Seidel relaxation inside the mask, matches subtle photographic grain,
 * and feathers edges cleanly.
 */
function inpaintDiffusion(
  data: Uint8ClampedArray,
  orig: Uint8ClampedArray,
  mask: Uint8Array,
  width: number,
  height: number,
  rects: ClampedRect[]
): void {
  const bufR = new Float32Array(width * height);
  const bufG = new Float32Array(width * height);
  const bufB = new Float32Array(width * height);

  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    bufR[i] = orig[p];
    bufG[i] = orig[p + 1];
    bufB[i] = orig[p + 2];
  }

  for (const rect of rects) {
    const stats = sampleBorderStats(orig, mask, width, height, rect, 6);
    const rw = rect.x1 - rect.x0;
    const rh = rect.y1 - rect.y0;
    const maxRay = Math.max(rw, rh) + 12;

    // Pass 1: Inverse-distance weighted 4-way boundary initialization
    for (let y = rect.y0; y < rect.y1; y++) {
      for (let x = rect.x0; x < rect.x1; x++) {
        const idx = y * width + x;
        if (mask[idx] !== 1) continue;

        const top = findRayColor(orig, mask, width, height, x, y, 0, -1, maxRay);
        const bottom = findRayColor(orig, mask, width, height, x, y, 0, 1, maxRay);
        const left = findRayColor(orig, mask, width, height, x, y, -1, 0, maxRay);
        const right = findRayColor(orig, mask, width, height, x, y, 1, 0, maxRay);

        let sumW = 0;
        let r = 0;
        let g = 0;
        let b = 0;

        // Slightly favor vertical neighbors for wide horizontal subtitle bands,
        // and horizontal neighbors for tall vertical poster titles
        const vBias = rw >= rh ? 1.45 : 0.85;
        const hBias = rw >= rh ? 0.85 : 1.45;

        const samples: Array<[number, number, number, number, number]> = [];
        if (top) samples.push([top[0], top[1], top[2], top[3], vBias]);
        if (bottom) samples.push([bottom[0], bottom[1], bottom[2], bottom[3], vBias]);
        if (left) samples.push([left[0], left[1], left[2], left[3], hBias]);
        if (right) samples.push([right[0], right[1], right[2], right[3], hBias]);

        for (const [sr, sg, sb, dist, bias] of samples) {
          const w = bias / (dist * dist + 0.5);
          r += sr * w;
          g += sg * w;
          b += sb * w;
          sumW += w;
        }

        if (sumW > 0) {
          bufR[idx] = r / sumW;
          bufG[idx] = g / sumW;
          bufB[idx] = b / sumW;
        } else {
          bufR[idx] = stats.r;
          bufG[idx] = stats.g;
          bufB[idx] = stats.b;
        }
      }
    }

    // Pass 2: Fast Gauss-Seidel harmonic relaxation (smooths seams completely)
    const iterations = Math.min(48, Math.max(18, Math.round(Math.min(rw, rh) * 0.45)));
    for (let iter = 0; iter < iterations; iter++) {
      for (let y = rect.y0; y < rect.y1; y++) {
        const yUp = Math.max(0, y - 1) * width;
        const yMid = y * width;
        const yDn = Math.min(height - 1, y + 1) * width;

        for (let x = rect.x0; x < rect.x1; x++) {
          const idx = yMid + x;
          if (mask[idx] !== 1) continue;

          const xL = Math.max(0, x - 1);
          const xR = Math.min(width - 1, x + 1);

          const n1 = yUp + x;
          const n2 = yDn + x;
          const n3 = yMid + xL;
          const n4 = yMid + xR;

          bufR[idx] = (bufR[n1] + bufR[n2] + bufR[n3] + bufR[n4]) * 0.25;
          bufG[idx] = (bufG[n1] + bufG[n2] + bufG[n3] + bufG[n4]) * 0.25;
          bufB[idx] = (bufB[n1] + bufB[n2] + bufB[n3] + bufB[n4]) * 0.25;
        }
      }
    }

    // Pass 3: Write back with subtle natural grain and 2px boundary feathering
    for (let y = rect.y0; y < rect.y1; y++) {
      for (let x = rect.x0; x < rect.x1; x++) {
        const idx = y * width + x;
        if (mask[idx] !== 1) continue;

        const edgeDist = Math.min(
          x - rect.x0,
          rect.x1 - 1 - x,
          y - rect.y0,
          rect.y1 - 1 - y
        );
        const blend = edgeDist < 2 ? (edgeDist + 1) / 3 : 1;
        const grain = stats.grainStd > 0.4 ? deterministicNoise(x, y) * stats.grainStd : 0;

        const p = idx * 4;
        data[p] = clampByte(orig[p] * (1 - blend) + (bufR[idx] + grain) * blend);
        data[p + 1] = clampByte(orig[p + 1] * (1 - blend) + (bufG[idx] + grain) * blend);
        data[p + 2] = clampByte(orig[p + 2] * (1 - blend) + (bufB[idx] + grain) * blend);
      }
    }
  }
}

/**
 * Algorithm 2: Directional Patch Clone + Soft Blur.
 * Mirrors adjacent background strips inward and softens seams — effective on bokeh/blur backgrounds.
 */
function inpaintPatchBlur(
  data: Uint8ClampedArray,
  orig: Uint8ClampedArray,
  mask: Uint8Array,
  width: number,
  height: number,
  rects: ClampedRect[]
): void {
  const temp = new Float32Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    temp[i * 3] = orig[i * 4];
    temp[i * 3 + 1] = orig[i * 4 + 1];
    temp[i * 3 + 2] = orig[i * 4 + 2];
  }

  for (const rect of rects) {
    const rw = rect.x1 - rect.x0;
    const rh = rect.y1 - rect.y0;
    const horizontalBox = rw >= rh;
    const stats = sampleBorderStats(orig, mask, width, height, rect, 5);

    for (let y = rect.y0; y < rect.y1; y++) {
      for (let x = rect.x0; x < rect.x1; x++) {
        const idx = y * width + x;
        if (mask[idx] !== 1) continue;

        let srcX = x;
        let srcY = y;

        if (horizontalBox) {
          const distTop = y - rect.y0;
          const distBot = rect.y1 - 1 - y;
          if (distTop <= distBot) {
            srcY = Math.max(0, rect.y0 - 2 - (distTop % Math.max(4, Math.min(24, rect.y0 || 4))));
          } else {
            const availBot = Math.max(4, Math.min(24, height - 1 - rect.y1));
            srcY = Math.min(height - 1, rect.y1 + 1 + (distBot % availBot));
          }
        } else {
          const distLeft = x - rect.x0;
          const distRight = rect.x1 - 1 - x;
          if (distLeft <= distRight) {
            srcX = Math.max(0, rect.x0 - 2 - (distLeft % Math.max(4, Math.min(24, rect.x0 || 4))));
          } else {
            const availRight = Math.max(4, Math.min(24, width - 1 - rect.x1));
            srcX = Math.min(width - 1, rect.x1 + 1 + (distRight % availRight));
          }
        }

        const srcIdx = srcY * width + srcX;
        const tIdx = idx * 3;
        if (mask[srcIdx] === 0) {
          const sp = srcIdx * 4;
          temp[tIdx] = orig[sp];
          temp[tIdx + 1] = orig[sp + 1];
          temp[tIdx + 2] = orig[sp + 2];
        } else {
          temp[tIdx] = stats.r;
          temp[tIdx + 1] = stats.g;
          temp[tIdx + 2] = stats.b;
        }
      }
    }

    // Apply 3 passes of local 3x3 box blur inside the patched region for smooth bokeh transitions
    const radius = 3;
    for (let pass = 0; pass < 3; pass++) {
      for (let y = rect.y0; y < rect.y1; y++) {
        for (let x = rect.x0; x < rect.x1; x++) {
          const idx = y * width + x;
          if (mask[idx] !== 1) continue;

          let sr = 0;
          let sg = 0;
          let sb = 0;
          let count = 0;
          for (let ky = -radius; ky <= radius; ky++) {
            const ny = Math.min(height - 1, Math.max(0, y + ky));
            for (let kx = -radius; kx <= radius; kx++) {
              const nx = Math.min(width - 1, Math.max(0, x + kx));
              const nIdx = (ny * width + nx) * 3;
              sr += temp[nIdx];
              sg += temp[nIdx + 1];
              sb += temp[nIdx + 2];
              count++;
            }
          }
          const tIdx = idx * 3;
          temp[tIdx] = sr / count;
          temp[tIdx + 1] = sg / count;
          temp[tIdx + 2] = sb / count;
        }
      }
    }

    for (let y = rect.y0; y < rect.y1; y++) {
      for (let x = rect.x0; x < rect.x1; x++) {
        const idx = y * width + x;
        if (mask[idx] !== 1) continue;
        const edgeDist = Math.min(x - rect.x0, rect.x1 - 1 - x, y - rect.y0, rect.y1 - 1 - y);
        const blend = edgeDist < 3 ? (edgeDist + 1) / 4 : 1;
        const p = idx * 4;
        const tIdx = idx * 3;
        data[p] = clampByte(orig[p] * (1 - blend) + temp[tIdx] * blend);
        data[p + 1] = clampByte(orig[p + 1] * (1 - blend) + temp[tIdx + 1] * blend);
        data[p + 2] = clampByte(orig[p + 2] * (1 - blend) + temp[tIdx + 2] * blend);
      }
    }
  }
}

/**
 * Algorithm 3: Robust Median Border Color Sample with feathered border.
 * Best for solid title bars, episode badges, and clean subtitle banners.
 */
function inpaintSolidSample(
  data: Uint8ClampedArray,
  orig: Uint8ClampedArray,
  mask: Uint8Array,
  width: number,
  height: number,
  rects: ClampedRect[]
): void {
  for (const rect of rects) {
    const stats = sampleBorderStats(orig, mask, width, height, rect, 5);
    for (let y = rect.y0; y < rect.y1; y++) {
      for (let x = rect.x0; x < rect.x1; x++) {
        const idx = y * width + x;
        if (mask[idx] !== 1) continue;
        const edgeDist = Math.min(x - rect.x0, rect.x1 - 1 - x, y - rect.y0, rect.y1 - 1 - y);
        const blend = edgeDist < 2 ? (edgeDist + 1) / 3 : 1;
        const p = idx * 4;
        data[p] = clampByte(orig[p] * (1 - blend) + stats.r * blend);
        data[p + 1] = clampByte(orig[p + 1] * (1 - blend) + stats.g * blend);
        data[p + 2] = clampByte(orig[p + 2] * (1 - blend) + stats.b * blend);
      }
    }
  }
}

/**
 * Removes Chinese text only inside enabled regions' bounding boxes while keeping
 * faces, characters, clothing, and all unmarked areas 100% untouched.
 */
export async function removeChineseTextFromImage(
  originalDataUrl: string,
  mimeType: string,
  regions: TextRegion[],
  options: InpaintOptions
): Promise<string> {
  const enabledRegions = regions.filter((r) => r.enabled);
  if (enabledRegions.length === 0) {
    return originalDataUrl;
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('INPAINT_IMAGE_LOAD_FAILED'));
    el.src = originalDataUrl;
  });

  const width = img.naturalWidth;
  const height = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('INPAINT_CANVAS_UNAVAILABLE');
  }

  try {
    ctx.drawImage(img, 0, 0, width, height);
    const frame = ctx.getImageData(0, 0, width, height);
    const orig = new Uint8ClampedArray(frame.data);
    const mask = new Uint8Array(width * height);

    const rects: ClampedRect[] = enabledRegions.map((region) =>
      clampBox(region.originalBox, options.paddingPx, width, height)
    );

    for (const rect of rects) {
      for (let y = rect.y0; y < rect.y1; y++) {
        const rowOffset = y * width;
        for (let x = rect.x0; x < rect.x1; x++) {
          mask[rowOffset + x] = 1;
        }
      }
    }

    if (options.method === 'solid-sample') {
      inpaintSolidSample(frame.data, orig, mask, width, height, rects);
    } else if (options.method === 'patch-blur') {
      inpaintPatchBlur(frame.data, orig, mask, width, height, rects);
    } else {
      inpaintDiffusion(frame.data, orig, mask, width, height, rects);
    }

    ctx.putImageData(frame, 0, 0);

    return mimeType === 'image/png'
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.93);
  } finally {
    // Release backing buffer to keep iPhone Safari memory low
    canvas.width = 0;
    canvas.height = 0;
  }
}
