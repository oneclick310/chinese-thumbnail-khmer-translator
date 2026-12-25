import { useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  Maximize2,
  RefreshCw,
  Share,
  Sparkles,
  X,
} from 'lucide-react';
import type { GeneratedPosterVariant, PosterPreset } from '../engines/typography/posterPresets';
import type { UILanguage } from '../types';
import type { UITranslations } from '../i18n/translations';
import { supportsNativeFileShare } from '../utils/exportUtils';

interface PosterGalleryProps {
  variants: GeneratedPosterVariant[];
  selectedPresetId: string | null;
  uiLanguage: UILanguage;
  isGenerating: boolean;
  isExporting: boolean;
  t: UITranslations;
  onSelectPreset: (preset: PosterPreset, previewDataUrl: string) => void;
  onRegeneratePosters: () => void;
  onSaveIphonePhotos: () => void;
  onDownloadPng: () => void;
  onDownloadJpg: () => void;
}

export function PosterGallery({
  variants,
  selectedPresetId,
  uiLanguage,
  isGenerating,
  isExporting,
  t,
  onSelectPreset,
  onRegeneratePosters,
  onSaveIphonePhotos,
  onDownloadPng,
  onDownloadJpg,
}: PosterGalleryProps) {
  const [zoomedVariant, setZoomedVariant] = useState<GeneratedPosterVariant | null>(null);

  if (!isGenerating && variants.length === 0) return null;

  const canShare = supportsNativeFileShare();

  return (
    <section className="poster-gallery-panel" aria-label={t.posterGalleryTitle}>
      <div className="panel-header">
        <div className="panel-title-group">
          <Sparkles size={18} />
          <h2>{t.posterGalleryTitle}</h2>
        </div>

        <button
          id="regenerate-posters-btn"
          type="button"
          className="icon-btn"
          disabled={isGenerating}
          onClick={onRegeneratePosters}
        >
          {isGenerating ? <Loader2 size={15} className="spin" /> : <RefreshCw size={15} />}
          <span>{t.refreshPostersBtn}</span>
        </button>
      </div>

      <p className="poster-gallery-subtitle">{t.posterGallerySubtitle}</p>

      {isGenerating && variants.length === 0 ? (
        <div className="poster-loading-box" role="status" aria-live="polite">
          <Loader2 size={22} className="spin" />
          <span>{t.generatingPostersNow}</span>
        </div>
      ) : (
        <div className="poster-grid">
          {variants.map((variant) => {
            const isSelected = variant.preset.id === selectedPresetId;
            const title =
              uiLanguage === 'km' ? variant.preset.nameKm : variant.preset.nameEn;
            const fontBadge =
              uiLanguage === 'km' ? variant.preset.badgeKm : variant.preset.badgeEn;

            return (
              <div
                key={variant.preset.id}
                id={`poster-card-${variant.preset.id}`}
                role="button"
                tabIndex={0}
                className={`poster-card ${isSelected ? 'poster-card--selected' : ''}`}
                onClick={() => onSelectPreset(variant.preset, variant.dataUrl)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPreset(variant.preset, variant.dataUrl);
                  }
                }}
                aria-pressed={isSelected}
              >
                <div className="poster-card-thumb-wrap">
                  <img
                    src={variant.dataUrl}
                    alt={title}
                    className="poster-card-thumb"
                    loading="lazy"
                  />

                  <button
                    type="button"
                    className="poster-zoom-btn"
                    title={uiLanguage === 'km' ? 'មើលធំពេញអេក្រង់' : 'Full preview'}
                    aria-label={uiLanguage === 'km' ? 'មើលធំពេញអេក្រង់' : 'Full preview'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPreset(variant.preset, variant.dataUrl);
                      setZoomedVariant(variant);
                    }}
                  >
                    <Maximize2 size={14} />
                  </button>

                  {isSelected && (
                    <span className="poster-selected-check" aria-label="Selected">
                      <Check size={15} />
                    </span>
                  )}
                </div>

                <div className="poster-card-meta">
                  <strong className="poster-card-title">{title}</strong>
                  <span
                    className="poster-card-font"
                    style={{ fontFamily: `'${variant.preset.fontFamily}', sans-serif` }}
                  >
                    {fontBadge}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {variants.length > 0 && (
        <div className="poster-export-bar">
          {canShare && (
            <button
              id="poster-save-iphone-btn"
              type="button"
              className="btn btn-primary"
              disabled={isExporting}
              onClick={onSaveIphonePhotos}
            >
              <Share size={17} />
              <span>{t.saveIphonePhotosBtn}</span>
            </button>
          )}
          <button
            id="poster-download-png-btn"
            type="button"
            className={canShare ? 'btn btn-secondary' : 'btn btn-primary'}
            disabled={isExporting}
            onClick={onDownloadPng}
          >
            <Download size={16} />
            <span>{t.downloadPngBtn}</span>
          </button>
          <button
            id="poster-download-jpg-btn"
            type="button"
            className="btn btn-secondary"
            disabled={isExporting}
            onClick={onDownloadJpg}
          >
            <Download size={16} />
            <span>{t.downloadJpgBtn}</span>
          </button>
        </div>
      )}

      {/* Full-Screen Poster Preview Lightbox */}
      {zoomedVariant && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={
            uiLanguage === 'km'
              ? zoomedVariant.preset.nameKm
              : zoomedVariant.preset.nameEn
          }
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomedVariant(null);
          }}
        >
          <div className="lightbox-card">
            <header className="modal-header">
              <h2>
                {uiLanguage === 'km'
                  ? zoomedVariant.preset.nameKm
                  : zoomedVariant.preset.nameEn}
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setZoomedVariant(null)}
                aria-label={t.close}
              >
                <X size={18} />
                <span>{t.close}</span>
              </button>
            </header>

            <div className="lightbox-stage">
              <img
                src={zoomedVariant.dataUrl}
                alt={
                  uiLanguage === 'km'
                    ? zoomedVariant.preset.nameKm
                    : zoomedVariant.preset.nameEn
                }
                className="lightbox-img"
              />
            </div>

            <div className="lightbox-footer">
              {canShare && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isExporting}
                  onClick={onSaveIphonePhotos}
                >
                  <Share size={16} />
                  <span>{t.saveIphonePhotosBtn}</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isExporting}
                onClick={onDownloadPng}
              >
                <Download size={16} />
                <span>{t.downloadPngBtn}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isExporting}
                onClick={onDownloadJpg}
              >
                <Download size={16} />
                <span>{t.downloadJpgBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
