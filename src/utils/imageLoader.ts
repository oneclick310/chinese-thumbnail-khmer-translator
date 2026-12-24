import type { ProjectImage } from '../types';

export const ACCEPTED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

export function isSupportedImageFile(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.includes(file.type.toLowerCase() as (typeof ACCEPTED_MIME_TYPES)[number])) {
    return true;
  }
  const lowerName = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function getRecommendedMaxDimension(): number {
  return isIOSDevice() ? 1600 : 2048;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `img_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Loads an image file safely for iPhone Safari memory limits.
 * Preserves the exact original aspect ratio without cropping or distortion.
 * Downscales only if the longest side exceeds maxWorkingDimension.
 */
export async function loadImageSafely(
  file: File,
  maxWorkingDimension: number
): Promise<ProjectImage> {
  if (!isSupportedImageFile(file)) {
    throw new Error(`UNSUPPORTED_FORMAT:${file.name}`);
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`IMAGE_DECODE_FAILED:${file.name}`));
      el.src = objectUrl;
    });

    const originalWidth = img.naturalWidth;
    const originalHeight = img.naturalHeight;

    if (originalWidth === 0 || originalHeight === 0) {
      throw new Error(`IMAGE_EMPTY:${file.name}`);
    }

    const longestSide = Math.max(originalWidth, originalHeight);
    const scale = longestSide > maxWorkingDimension ? maxWorkingDimension / longestSide : 1;
    const workingWidth = Math.max(1, Math.round(originalWidth * scale));
    const workingHeight = Math.max(1, Math.round(originalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = workingWidth;
    canvas.height = workingHeight;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      throw new Error('CANVAS_CONTEXT_UNAVAILABLE');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, workingWidth, workingHeight);

    // Keep PNG for PNG inputs to preserve transparency, otherwise JPEG 0.92 for low iPhone RAM usage
    const outputMime =
      file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const originalDataUrl =
      outputMime === 'image/png'
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', 0.92);

    // Explicitly release iOS Safari canvas backing memory
    canvas.width = 0;
    canvas.height = 0;

    const now = Date.now();
    return {
      id: generateId(),
      fileName: file.name || `thumbnail_${now}.jpg`,
      mimeType: outputMime,
      originalWidth,
      originalHeight,
      workingWidth,
      workingHeight,
      originalDataUrl,
      cleanedDataUrl: null,
      finalDataUrl: null,
      regions: [],
      status: 'idle',
      progress: 0,
      aspectRatio: 'original',
      customWidth: workingWidth,
      customHeight: workingHeight,
      createdAt: now,
      updatedAt: now,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Estimates human-readable storage size from a Data URL string.
 */
export function estimateDataUrlBytes(dataUrl: string | null): number {
  if (!dataUrl) return 0;
  const commaIdx = dataUrl.indexOf(',');
  const base64Length = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.round((base64Length * 3) / 4);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
