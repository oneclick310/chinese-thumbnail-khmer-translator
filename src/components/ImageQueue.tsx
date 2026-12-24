import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Loader2,
  Trash2,
} from 'lucide-react';
import type { ProjectImage } from '../types';
import type { UITranslations } from '../i18n/translations';

interface ImageQueueProps {
  images: ProjectImage[];
  selectedId: string | null;
  disabledActions?: boolean;
  t: UITranslations;
  onSelect: (id: string) => void;
  onDownloadItem: (image: ProjectImage) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function ImageQueue({
  images,
  selectedId,
  disabledActions = false,
  t,
  onSelect,
  onDownloadItem,
  onDelete,
  onClearAll,
}: ImageQueueProps) {
  if (images.length === 0) return null;

  return (
    <aside className="queue-panel" aria-label={t.queueTitle(images.length)}>
      <div className="panel-header">
        <div className="panel-title-group">
          <Layers size={16} />
          <h2>{t.queueTitle(images.length)}</h2>
        </div>
        <button
          id="clear-all-queue-btn"
          type="button"
          className="text-danger-btn"
          disabled={disabledActions}
          onClick={() => {
            if (window.confirm(t.confirmClearAll)) {
              onClearAll();
            }
          }}
        >
          <Trash2 size={14} />
          <span>{t.clearAll}</span>
        </button>
      </div>

      <ul className="queue-list">
        {images.map((img) => {
          const isSelected = img.id === selectedId;
          const isProcessing =
            img.status === 'ocr' ||
            img.status === 'translating' ||
            img.status === 'inpainting';
          const canQuickDownload = Boolean(img.finalDataUrl || img.cleanedDataUrl);

          return (
            <li
              key={img.id}
              className={`queue-item ${isSelected ? 'queue-item--active' : ''}`}
            >
              <button
                type="button"
                className="queue-item-select"
                onClick={() => onSelect(img.id)}
                aria-current={isSelected ? 'true' : undefined}
              >
                <img
                  src={img.finalDataUrl ?? img.cleanedDataUrl ?? img.originalDataUrl}
                  alt={img.fileName}
                  className="queue-thumb"
                  loading="lazy"
                />
                <div className="queue-item-info">
                  <span className="queue-filename" title={img.fileName}>
                    {img.fileName}
                  </span>
                  <span className="queue-dims">
                    {img.originalWidth} × {img.originalHeight}
                  </span>
                  <span className={`status-pill status-pill--${img.status}`}>
                    {img.status === 'rendered' && <CheckCircle2 size={12} />}
                    {img.status === 'idle' && <Clock size={12} />}
                    {img.status === 'error' && <AlertCircle size={12} />}
                    {isProcessing && <Loader2 size={12} className="spin" />}
                    <span>
                      {t.statusLabels[img.status]}
                      {isProcessing && img.progress > 0 ? ` ${img.progress}%` : ''}
                    </span>
                  </span>
                  {isProcessing && (
                    <div className="queue-mini-progress">
                      <div
                        className="queue-mini-progress-fill"
                        style={{ width: `${Math.max(8, img.progress)}%` }}
                      />
                    </div>
                  )}
                </div>
              </button>

              <div className="queue-item-actions">
                {canQuickDownload && (
                  <button
                    type="button"
                    className="queue-action-btn"
                    title={t.downloadSingleItem}
                    disabled={disabledActions}
                    onClick={() => onDownloadItem(img)}
                  >
                    <Download size={15} />
                  </button>
                )}
                <button
                  type="button"
                  className="queue-delete-btn"
                  title={t.deleteImage}
                  disabled={disabledActions}
                  aria-label={`${t.deleteImage}: ${img.fileName}`}
                  onClick={() => onDelete(img.id)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
