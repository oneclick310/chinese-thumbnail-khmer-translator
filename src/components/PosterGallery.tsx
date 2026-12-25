import { Check, Download, Loader2, RefreshCw, Share, Sparkles } from 'lucide-react';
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
            return (
              <button
                key={variant.preset.id}
                id={`poster-card-${variant.preset.id}`}
                type="button"
                className={`poster-card ${isSelected ? 'poster-card--selected' : ''}`}
                onClick={() => onSelectPreset(variant.preset, variant.dataUrl)}
                aria-pressed={isSelected}
              >
                <div className="poster-card-thumb-wrap">
                  <img
                    src={variant.dataUrl}
                    alt={uiLanguage === 'km' ? variant.preset.nameKm : variant.preset.nameEn}
                    className="poster-card-thumb"
                    loading="lazy"
                  />
                  {isSelected && (
                    <span className="poster-selected-check" aria-label="Selected">
                      <Check size={15} />
                    </span>
                  )}
                </div>

                <div className="poster-card-meta">
                  <strong className="poster-card-title">
                    {uiLanguage === 'km' ? variant.preset.nameKm : variant.preset.nameEn}
                  </strong>
                  <span
                    className="poster-card-font"
                    style={{ fontFamily: `'${variant.preset.fontFamily}', sans-serif` }}
                  >
                    {uiLanguage === 'km' ? variant.preset.badgeKm : variant.preset.badgeEn}
                  </span>
                </div>
              </button>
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
    </section>
  );
}
