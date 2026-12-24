import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  CopyCheck,
  Loader2,
  Move,
  RotateCcw,
  Type,
} from 'lucide-react';
import type {
  AspectRatioPreset,
  KhmerFontFamily,
  KhmerTextStyle,
  ProjectImage,
  TextAlignment,
  TextRegion,
} from '../types';
import { KHMER_FONTS, type UITranslations } from '../i18n/translations';

interface KhmerStylePanelProps {
  image: ProjectImage | null;
  selectedRegion: TextRegion | null;
  uiLanguage: 'km' | 'en';
  isRendering: boolean;
  t: UITranslations;
  onUpdateRegionStyle: (regionId: string, patch: Partial<KhmerTextStyle>) => void;
  onApplyStyleToAll: (style: KhmerTextStyle) => void;
  onResetRegionPosition: (regionId: string) => void;
  onUpdateAspectRatio: (
    preset: AspectRatioPreset,
    customWidth?: number,
    customHeight?: number
  ) => void;
  onApplyKhmerText: () => void;
}

const COLOR_SWATCHES = ['#ffffff', '#fde047', '#fbbf24', '#38bdf8', '#fb7185', '#111827'];
const ASPECT_PRESETS: AspectRatioPreset[] = ['original', '9:16', '16:9', '1:1', 'custom'];

export function KhmerStylePanel({
  image,
  selectedRegion,
  uiLanguage,
  isRendering,
  t,
  onUpdateRegionStyle,
  onApplyStyleToAll,
  onResetRegionPosition,
  onUpdateAspectRatio,
  onApplyKhmerText,
}: KhmerStylePanelProps) {
  if (!image || image.regions.length === 0) return null;

  const activeRegion = selectedRegion ?? image.regions[0];
  const style = activeRegion.style;

  const aspectLabel = (preset: AspectRatioPreset): string => {
    switch (preset) {
      case 'original':
        return t.aspectOriginal;
      case 'custom':
        return t.aspectCustom;
      default:
        return preset;
    }
  };

  return (
    <section className="typo-panel" aria-label={t.typoPanelTitle}>
      <div className="panel-header">
        <div className="panel-title-group">
          <Type size={17} />
          <h2>{t.typoPanelTitle}</h2>
        </div>
        <span className="count-pill">
          <Move size={12} /> {t.dragHintBadge}
        </span>
      </div>

      {/* Primary Apply Khmer Text CTA */}
      <div className="typo-primary-actions">
        <button
          id="apply-khmer-text-btn"
          type="button"
          className="btn btn-primary"
          disabled={isRendering}
          onClick={onApplyKhmerText}
        >
          {isRendering ? <Loader2 size={17} className="spin" /> : <Type size={17} />}
          <span>{isRendering ? t.renderingKhmerNow : t.applyKhmerTextBtn}</span>
        </button>

        {image.regions.length > 1 && (
          <button
            id="apply-style-all-btn"
            type="button"
            className="btn btn-secondary"
            disabled={isRendering}
            onClick={() => onApplyStyleToAll(style)}
          >
            <CopyCheck size={16} />
            <span>{t.applyStyleAllBtn}</span>
          </button>
        )}

        <button
          id="reset-region-pos-btn"
          type="button"
          className="btn btn-secondary"
          disabled={isRendering}
          onClick={() => onResetRegionPosition(activeRegion.id)}
        >
          <RotateCcw size={15} />
          <span>{t.resetPosBtn}</span>
        </button>
      </div>

      {/* Font, Auto-fit, Size & Alignment */}
      <div className="typo-grid">
        <div className="field-group">
          <label htmlFor="typo-font-select">{t.khmerFontLabel}</label>
          <select
            id="typo-font-select"
            value={style.fontFamily}
            onChange={(e) =>
              onUpdateRegionStyle(activeRegion.id, {
                fontFamily: e.target.value as KhmerFontFamily,
              })
            }
          >
            {KHMER_FONTS.map((f) => (
              <option key={f.family} value={f.family}>
                {uiLanguage === 'km' ? f.labelKm : f.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <div className="label-inline">
            <label htmlFor="typo-size-range">
              {t.fontSizeLabel}: {style.autoFit ? t.autoFitTag : `${style.fontSize}px`}
            </label>
            <label className="checkbox-inline">
              <input
                type="checkbox"
                checked={style.autoFit}
                onChange={(e) =>
                  onUpdateRegionStyle(activeRegion.id, { autoFit: e.target.checked })
                }
              />
              <span>{t.autoFitLabel}</span>
            </label>
          </div>
          <input
            id="typo-size-range"
            type="range"
            min={14}
            max={120}
            step={1}
            disabled={style.autoFit}
            value={style.fontSize}
            onChange={(e) =>
              onUpdateRegionStyle(activeRegion.id, {
                fontSize: Number(e.target.value),
                autoFit: false,
              })
            }
          />
        </div>

        {/* Text Fill Color */}
        <div className="field-group">
          <label htmlFor="typo-text-color">{t.textColorLabel}</label>
          <div className="color-control-row">
            <input
              id="typo-text-color"
              type="color"
              value={style.color}
              onChange={(e) =>
                onUpdateRegionStyle(activeRegion.id, { color: e.target.value })
              }
              className="color-input"
            />
            <div className="swatch-row">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`color-swatch ${
                    style.color.toLowerCase() === hex ? 'color-swatch--active' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Color ${hex}`}
                  onClick={() => onUpdateRegionStyle(activeRegion.id, { color: hex })}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Outline Color & Thickness */}
        <div className="field-group">
          <label htmlFor="typo-outline-width">
            {t.outlineLabel}: {style.outlineWidth}px
          </label>
          <div className="color-control-row">
            <input
              id="typo-outline-color"
              type="color"
              value={style.outlineColor}
              onChange={(e) =>
                onUpdateRegionStyle(activeRegion.id, { outlineColor: e.target.value })
              }
              className="color-input"
              aria-label={t.outlineLabel}
            />
            <input
              id="typo-outline-width"
              type="range"
              min={0}
              max={14}
              step={1}
              value={style.outlineWidth}
              onChange={(e) =>
                onUpdateRegionStyle(activeRegion.id, { outlineWidth: Number(e.target.value) })
              }
            />
          </div>
        </div>

        {/* Shadow Blur */}
        <div className="field-group">
          <label htmlFor="typo-shadow-blur">
            {t.shadowLabel}: {style.shadowBlur}px
          </label>
          <input
            id="typo-shadow-blur"
            type="range"
            min={0}
            max={24}
            step={1}
            value={style.shadowBlur}
            onChange={(e) =>
              onUpdateRegionStyle(activeRegion.id, { shadowBlur: Number(e.target.value) })
            }
          />
        </div>

        {/* Alignment & Background Pill */}
        <div className="field-group">
          <label>{t.alignAndBackdropLabel}</label>
          <div className="align-pill-row">
            <div className="segmented-control" role="group" aria-label={t.alignAndBackdropLabel}>
              {(['left', 'center', 'right'] as TextAlignment[]).map((align) => (
                <button
                  key={align}
                  type="button"
                  className={`segmented-btn ${
                    style.align === align ? 'segmented-btn--active' : ''
                  }`}
                  onClick={() => onUpdateRegionStyle(activeRegion.id, { align })}
                  aria-label={`Align ${align}`}
                >
                  {align === 'left' && <AlignLeft size={15} />}
                  {align === 'center' && <AlignCenter size={15} />}
                  {align === 'right' && <AlignRight size={15} />}
                </button>
              ))}
            </div>

            <label className="checkbox-inline pill-toggle">
              <input
                type="checkbox"
                checked={style.backgroundPill}
                onChange={(e) =>
                  onUpdateRegionStyle(activeRegion.id, { backgroundPill: e.target.checked })
                }
              />
              <span>{t.backdropPillLabel}</span>
            </label>
          </div>
        </div>
      </div>

      {/* Aspect Ratio / Output Dimensions */}
      <div className="aspect-section">
        <label className="aspect-title">{t.aspectRatioLabel}</label>
        <div className="aspect-chip-row">
          {ASPECT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`aspect-chip ${
                image.aspectRatio === preset ? 'aspect-chip--active' : ''
              }`}
              onClick={() => onUpdateAspectRatio(preset)}
            >
              {aspectLabel(preset)}
            </button>
          ))}
        </div>

        {image.aspectRatio === 'custom' && (
          <div className="custom-dim-row">
            <div className="field-group">
              <label htmlFor="custom-width-input">{t.customWidthLabel}</label>
              <input
                id="custom-width-input"
                type="number"
                min={200}
                max={2400}
                value={image.customWidth}
                onChange={(e) =>
                  onUpdateAspectRatio('custom', Number(e.target.value), image.customHeight)
                }
              />
            </div>
            <div className="field-group">
              <label htmlFor="custom-height-input">{t.customHeightLabel}</label>
              <input
                id="custom-height-input"
                type="number"
                min={200}
                max={2400}
                value={image.customHeight}
                onChange={(e) =>
                  onUpdateAspectRatio('custom', image.customWidth, Number(e.target.value))
                }
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
