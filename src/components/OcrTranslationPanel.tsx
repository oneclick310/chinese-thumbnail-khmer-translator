import {
  Check,
  Languages,
  Loader2,
  Plus,
  RefreshCw,
  ScanText,
  Trash2,
} from 'lucide-react';
import type { ProjectImage, TextRegion } from '../types';
import type { UITranslations } from '../i18n/translations';

interface OcrTranslationPanelProps {
  image: ProjectImage | null;
  selectedRegionId: string | null;
  isBusy: boolean;
  busyMessage: string;
  busyProgress: number;
  t: UITranslations;
  onRunOcrAndTranslate: () => void;
  onRetranslateAll: () => void;
  onRetranslateRegion: (regionId: string) => void;
  onAddManualRegion: () => void;
  onSelectRegion: (regionId: string) => void;
  onUpdateRegion: (regionId: string, patch: Partial<TextRegion>) => void;
  onDeleteRegion: (regionId: string) => void;
}

export function OcrTranslationPanel({
  image,
  selectedRegionId,
  isBusy,
  busyMessage,
  busyProgress,
  t,
  onRunOcrAndTranslate,
  onRetranslateAll,
  onRetranslateRegion,
  onAddManualRegion,
  onSelectRegion,
  onUpdateRegion,
  onDeleteRegion,
}: OcrTranslationPanelProps) {
  if (!image) return null;

  const sourceBadgeLabel = (source: TextRegion['translationSource']): string => {
    switch (source) {
      case 'glossary':
        return t.sourceGlossary;
      case 'mymemory-free':
        return t.sourceOnlineFree;
      case 'manual':
        return t.sourceManual;
      default:
        return t.sourceOfflineFallback;
    }
  };

  return (
    <section className="ocr-panel" aria-label={t.ocrPanelTitle}>
      <div className="panel-header">
        <div className="panel-title-group">
          <ScanText size={17} />
          <h2>{t.ocrPanelTitle}</h2>
        </div>
        <span className="count-pill">{t.detectedCount(image.regions.length)}</span>
      </div>

      <div className="ocr-action-bar">
        <button
          id="run-ocr-translate-btn"
          type="button"
          className="btn btn-primary"
          disabled={isBusy}
          onClick={onRunOcrAndTranslate}
        >
          {isBusy ? <Loader2 size={17} className="spin" /> : <ScanText size={17} />}
          <span>{isBusy ? t.scanningNow : t.detectAndTranslateBtn}</span>
        </button>

        {image.regions.length > 0 && (
          <button
            id="retranslate-all-btn"
            type="button"
            className="btn btn-secondary"
            disabled={isBusy}
            onClick={onRetranslateAll}
          >
            <Languages size={16} />
            <span>{t.retranslateAllBtn}</span>
          </button>
        )}

        <button
          id="add-manual-region-btn"
          type="button"
          className="btn btn-secondary"
          disabled={isBusy}
          onClick={onAddManualRegion}
        >
          <Plus size={16} />
          <span>{t.addManualBoxBtn}</span>
        </button>
      </div>

      {isBusy && (
        <div className="ocr-progress-box" role="status" aria-live="polite">
          <div className="ocr-progress-header">
            <span>{busyMessage}</span>
            <strong>{busyProgress}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${busyProgress}%` }} />
          </div>
        </div>
      )}

      {image.regions.length === 0 ? (
        <div className="ocr-empty-box">
          <p>{t.ocrEmptyHint}</p>
          <small>{t.ocrFirstTimeNotice}</small>
        </div>
      ) : (
        <div className="region-list">
          {image.regions.map((region, idx) => {
            const isSelected = region.id === selectedRegionId;
            return (
              <article
                key={region.id}
                className={`region-card ${isSelected ? 'region-card--selected' : ''} ${
                  !region.enabled ? 'region-card--disabled' : ''
                }`}
                onClick={() => onSelectRegion(region.id)}
              >
                <div className="region-card-top">
                  <label
                    className="region-toggle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={region.enabled}
                      onChange={(e) =>
                        onUpdateRegion(region.id, { enabled: e.target.checked })
                      }
                    />
                    <span className="region-index">#{idx + 1}</span>
                  </label>

                  <div className="region-badges">
                    {region.confidence > 0 && (
                      <span className="mini-badge">OCR {region.confidence}%</span>
                    )}
                    <span className="mini-badge mini-badge--brand">
                      {sourceBadgeLabel(region.translationSource)}
                    </span>
                  </div>

                  <div className="region-top-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="mini-icon-btn"
                      title={t.retranslateSingle}
                      disabled={isBusy}
                      onClick={() => onRetranslateRegion(region.id)}
                    >
                      <RefreshCw size={14} />
                    </button>
                    <button
                      type="button"
                      className="mini-icon-btn mini-icon-btn--danger"
                      title={t.deleteRegion}
                      disabled={isBusy}
                      onClick={() => onDeleteRegion(region.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="region-fields">
                  <div className="region-field">
                    <label htmlFor={`cn-${region.id}`}>{t.chineseOriginalLabel}</label>
                    <input
                      id={`cn-${region.id}`}
                      type="text"
                      value={region.chineseText}
                      placeholder={t.chinesePlaceholder}
                      onChange={(e) =>
                        onUpdateRegion(region.id, { chineseText: e.target.value })
                      }
                    />
                  </div>

                  <div className="region-field">
                    <label htmlFor={`kh-${region.id}`}>
                      <span>{t.khmerTranslationLabel}</span>
                      {region.translationSource === 'manual' && (
                        <span className="edited-indicator">
                          <Check size={12} /> {t.sourceManual}
                        </span>
                      )}
                    </label>
                    <textarea
                      id={`kh-${region.id}`}
                      rows={2}
                      value={region.khmerText}
                      placeholder={t.khmerPlaceholder}
                      onChange={(e) =>
                        onUpdateRegion(region.id, {
                          khmerText: e.target.value,
                          translationSource: 'manual',
                        })
                      }
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
