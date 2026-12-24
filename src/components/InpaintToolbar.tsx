import { Eraser, Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import type { InpaintMethod, ProjectImage } from '../types';
import type { UITranslations } from '../i18n/translations';

interface InpaintToolbarProps {
  image: ProjectImage | null;
  inpaintMethod: InpaintMethod;
  paddingPx: number;
  isRemoving: boolean;
  t: UITranslations;
  onChangeMethod: (method: InpaintMethod) => void;
  onChangePadding: (px: number) => void;
  onRemoveText: () => void;
  onResetCleaned: () => void;
}

export function InpaintToolbar({
  image,
  inpaintMethod,
  paddingPx,
  isRemoving,
  t,
  onChangeMethod,
  onChangePadding,
  onRemoveText,
  onResetCleaned,
}: InpaintToolbarProps) {
  if (!image || image.regions.length === 0) return null;

  const enabledCount = image.regions.filter((r) => r.enabled).length;

  return (
    <section className="inpaint-panel" aria-label={t.inpaintPanelTitle}>
      <div className="panel-header">
        <div className="panel-title-group">
          <Eraser size={17} />
          <h2>{t.inpaintPanelTitle}</h2>
        </div>
        <span className="count-pill">{t.enabledRegionsCount(enabledCount)}</span>
      </div>

      <div className="inpaint-controls-grid">
        <div className="field-group">
          <label htmlFor="inpaint-method-select">{t.inpaintMethodLabel}</label>
          <select
            id="inpaint-method-select"
            value={inpaintMethod}
            onChange={(e) => onChangeMethod(e.target.value as InpaintMethod)}
            disabled={isRemoving}
          >
            <option value="diffusion">{t.inpaintDiffusion}</option>
            <option value="patch-blur">{t.inpaintPatchBlur}</option>
            <option value="solid-sample">{t.inpaintSolidSample}</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="inpaint-padding-range">
            {t.inpaintPaddingLabel}: {paddingPx}px
          </label>
          <input
            id="inpaint-padding-range"
            type="range"
            min={0}
            max={12}
            step={1}
            value={paddingPx}
            disabled={isRemoving}
            onChange={(e) => onChangePadding(Number(e.target.value))}
          />
          <small className="field-hint">{t.inpaintPaddingHint}</small>
        </div>
      </div>

      <div className="inpaint-actions">
        <button
          id="remove-chinese-text-btn"
          type="button"
          className="btn btn-primary"
          disabled={isRemoving || enabledCount === 0}
          onClick={onRemoveText}
        >
          {isRemoving ? <Loader2 size={17} className="spin" /> : <Eraser size={17} />}
          <span>{isRemoving ? t.removingTextNow : t.removeChineseTextBtn}</span>
        </button>

        {image.cleanedDataUrl && (
          <button
            id="reset-cleaned-image-btn"
            type="button"
            className="btn btn-secondary"
            disabled={isRemoving}
            onClick={onResetCleaned}
          >
            <RotateCcw size={16} />
            <span>{t.resetCleanedBtn}</span>
          </button>
        )}
      </div>

      <p className="inpaint-safety-note">
        <ShieldCheck size={15} />
        <span>{t.inpaintSafetyNote}</span>
      </p>
    </section>
  );
}
