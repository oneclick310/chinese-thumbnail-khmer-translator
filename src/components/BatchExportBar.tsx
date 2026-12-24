import {
  Archive,
  Download,
  Info,
  Layers,
  Loader2,
  Share,
  Square,
} from 'lucide-react';
import type { ProjectImage } from '../types';
import type { UITranslations } from '../i18n/translations';
import { supportsNativeFileShare } from '../utils/exportUtils';

interface BatchExportBarProps {
  images: ProjectImage[];
  selectedImage: ProjectImage | null;
  isBatchRunning: boolean;
  batchProgress: { current: number; total: number; fileName: string } | null;
  isExporting: boolean;
  zipProgress: { current: number; total: number } | null;
  anyBusy: boolean;
  t: UITranslations;
  onBatchTranslateAll: () => void;
  onCancelBatch: () => void;
  onDownloadPng: () => void;
  onDownloadJpg: () => void;
  onSaveIphonePhotos: () => void;
  onDownloadAllZip: () => void;
}

export function BatchExportBar({
  images,
  selectedImage,
  isBatchRunning,
  batchProgress,
  isExporting,
  zipProgress,
  anyBusy,
  t,
  onBatchTranslateAll,
  onCancelBatch,
  onDownloadPng,
  onDownloadJpg,
  onSaveIphonePhotos,
  onDownloadAllZip,
}: BatchExportBarProps) {
  if (images.length === 0) return null;

  const exportableCount = images.filter(
    (img) => img.finalDataUrl || img.cleanedDataUrl || img.regions.length > 0
  ).length;
  const canShare = supportsNativeFileShare();

  return (
    <section className="batch-export-panel" aria-label={t.batchExportTitle}>
      <div className="panel-header">
        <div className="panel-title-group">
          <Layers size={17} />
          <h2>{t.batchExportTitle}</h2>
        </div>
        <span className="count-pill">
          {t.readyToExportCount(exportableCount, images.length)}
        </span>
      </div>

      <div className="batch-export-actions">
        {/* Batch Translate All / Cancel */}
        {!isBatchRunning ? (
          <button
            id="batch-translate-all-btn"
            type="button"
            className="btn btn-primary"
            disabled={anyBusy || isExporting || images.length === 0}
            onClick={onBatchTranslateAll}
          >
            <Layers size={17} />
            <span>{t.batchTranslateBtn(images.length)}</span>
          </button>
        ) : (
          <button
            id="cancel-batch-btn"
            type="button"
            className="btn btn-danger-outline"
            onClick={onCancelBatch}
          >
            <Square size={15} />
            <span>{t.stopBatchBtn}</span>
          </button>
        )}

        {/* Single Image Export PNG & JPG */}
        {selectedImage && (
          <>
            <button
              id="download-png-btn"
              type="button"
              className="btn btn-secondary"
              disabled={anyBusy || isExporting}
              onClick={onDownloadPng}
            >
              {isExporting ? <Loader2 size={16} className="spin" /> : <Download size={16} />}
              <span>{t.downloadPngBtn}</span>
            </button>

            <button
              id="download-jpg-btn"
              type="button"
              className="btn btn-secondary"
              disabled={anyBusy || isExporting}
              onClick={onDownloadJpg}
            >
              {isExporting ? <Loader2 size={16} className="spin" /> : <Download size={16} />}
              <span>{t.downloadJpgBtn}</span>
            </button>

            {canShare && (
              <button
                id="save-iphone-photos-btn"
                type="button"
                className="btn btn-secondary"
                disabled={anyBusy || isExporting}
                onClick={onSaveIphonePhotos}
              >
                <Share size={16} />
                <span>{t.saveIphonePhotosBtn}</span>
              </button>
            )}
          </>
        )}

        {/* Batch ZIP Export */}
        <button
          id="download-all-zip-btn"
          type="button"
          className="btn btn-success"
          disabled={anyBusy || isExporting || exportableCount === 0}
          onClick={onDownloadAllZip}
        >
          {zipProgress ? <Loader2 size={16} className="spin" /> : <Archive size={16} />}
          <span>
            {zipProgress
              ? t.zippingProgress(zipProgress.current, zipProgress.total)
              : t.downloadAllZipBtn(exportableCount)}
          </span>
        </button>
      </div>

      {isBatchRunning && batchProgress && (
        <div className="ocr-progress-box" role="status" aria-live="polite">
          <div className="ocr-progress-header">
            <span>
              {t.batchProgressText(
                batchProgress.current,
                batchProgress.total,
                batchProgress.fileName
              )}
            </span>
            <strong>
              {Math.round((batchProgress.current / Math.max(1, batchProgress.total)) * 100)}%
            </strong>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.round(
                  (batchProgress.current / Math.max(1, batchProgress.total)) * 100
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      <div className="iphone-save-guide">
        <Info size={16} />
        <p>{t.iphoneExportInstructions}</p>
      </div>
    </section>
  );
}
