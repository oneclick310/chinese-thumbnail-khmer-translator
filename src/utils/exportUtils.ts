import JSZip from 'jszip';
import type { ProjectImage } from '../types';
import { renderKhmerThumbnail } from '../engines/typography/khmerRenderer';

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function buildOutputFileName(
  originalFileName: string,
  format: 'png' | 'jpeg',
  prefixIndex?: number
): string {
  const ext = format === 'png' ? 'png' : 'jpg';
  const base = originalFileName
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w\u1780-\u17FF\u4E00-\u9FFF-]+/g, '_')
    .slice(0, 48);
  const safeBase = base || 'thumbnail';
  const prefix =
    typeof prefixIndex === 'number'
      ? `${String(prefixIndex + 1).padStart(2, '0')}_`
      : '';
  return `${prefix}${safeBase}_khmer.${ext}`;
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revocation slightly for iPhone Safari download handoff
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Renders the latest state of an image in the exact requested format (PNG or JPG)
 * and downloads it directly to the device.
 */
export async function exportSingleImage(
  image: ProjectImage,
  format: 'png' | 'jpeg',
  quality: number
): Promise<void> {
  const dataUrl = await renderKhmerThumbnail(image, { format, quality });
  const blob = dataUrlToBlob(dataUrl);
  const fileName = buildOutputFileName(image.fileName, format);
  triggerBlobDownload(blob, fileName);
}

/**
 * Uses the native Web Share API on iPhone Safari so users can tap "Save Image"
 * directly into Apple Photos without digging through the Files app.
 * Falls back to a standard file download if Web Share with files is unavailable.
 */
export async function saveOrShareToIphonePhotos(
  image: ProjectImage,
  format: 'png' | 'jpeg',
  quality: number
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const dataUrl = await renderKhmerThumbnail(image, { format, quality });
  const blob = dataUrlToBlob(dataUrl);
  const fileName = buildOutputFileName(image.fileName, format);
  const file = new File([blob], fileName, { type: blob.type });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: fileName,
      });
      return 'shared';
    } catch (err) {
      // User dismissed the iOS share sheet — not an error
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  triggerBlobDownload(blob, fileName);
  return 'downloaded';
}

export function supportsNativeFileShare(): boolean {
  if (typeof navigator === 'undefined') return false;
  return typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
}

/**
 * Packages all completed images into a single ZIP archive using JSZip
 * and downloads it locally on-device.
 */
export async function exportBatchAsZip(
  images: ProjectImage[],
  format: 'png' | 'jpeg',
  quality: number,
  onProgress?: (current: number, total: number) => void
): Promise<number> {
  const readyImages = images.filter(
    (img) => img.finalDataUrl || img.cleanedDataUrl || img.regions.length > 0
  );
  if (readyImages.length === 0) return 0;

  const zip = new JSZip();
  const folder = zip.folder('khmer-thumbnails') ?? zip;

  for (let i = 0; i < readyImages.length; i++) {
    const img = readyImages[i];
    onProgress?.(i + 1, readyImages.length);

    const renderedUrl = await renderKhmerThumbnail(img, { format, quality });
    const blob = dataUrlToBlob(renderedUrl);
    const fileName = buildOutputFileName(img.fileName, format, i);
    folder.file(fileName, blob);

    // Yield briefly between renders to keep iPhone Safari responsive
    await new Promise((r) => window.setTimeout(r, 20));
  }

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 5 },
  });

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  triggerBlobDownload(zipBlob, `khmer-thumbnails-${stamp}.zip`);
  return readyImages.length;
}
