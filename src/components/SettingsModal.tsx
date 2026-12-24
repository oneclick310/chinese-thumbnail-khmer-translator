import { HardDrive, Trash2, X } from 'lucide-react';
import type { AppSettings, InpaintMethod, KhmerFontFamily, ProjectImage } from '../types';
import { KHMER_FONTS, type UITranslations } from '../i18n/translations';
import { estimateDataUrlBytes, formatBytes } from '../utils/imageLoader';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  images: ProjectImage[];
  t: UITranslations;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClearStorage: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  settings,
  images,
  t,
  onUpdate,
  onClearStorage,
  onClose,
}: SettingsModalProps) {
  if (!open) return null;

  const totalBytes = images.reduce(
    (sum, img) =>
      sum +
      estimateDataUrlBytes(img.originalDataUrl) +
      estimateDataUrlBytes(img.cleanedDataUrl) +
      estimateDataUrlBytes(img.finalDataUrl),
    0
  );

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <header className="modal-header">
          <h2 id="settings-modal-title">{t.settingsTitle}</h2>
          <button
            id="close-settings-btn"
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t.close}
          >
            <X size={18} />
            <span>{t.close}</span>
          </button>
        </header>

        <div className="modal-body">
          <div className="field-group">
            <label htmlFor="setting-ocr-lang">{t.ocrLangLabel}</label>
            <select
              id="setting-ocr-lang"
              value={settings.ocrLanguage}
              onChange={(e) =>
                onUpdate({ ocrLanguage: e.target.value as AppSettings['ocrLanguage'] })
              }
            >
              <option value="chi_sim">{t.ocrLangSim}</option>
              <option value="chi_tra">{t.ocrLangTra}</option>
              <option value="chi_sim+chi_tra">{t.ocrLangBoth}</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="setting-translation-mode">{t.translationModeLabel}</label>
            <select
              id="setting-translation-mode"
              value={settings.translationMode}
              onChange={(e) =>
                onUpdate({ translationMode: e.target.value as AppSettings['translationMode'] })
              }
            >
              <option value="auto">{t.translationModeAuto}</option>
              <option value="offline-only">{t.translationModeOffline}</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="setting-inpaint-method">{t.inpaintMethodLabel}</label>
            <select
              id="setting-inpaint-method"
              value={settings.inpaintMethod}
              onChange={(e) =>
                onUpdate({ inpaintMethod: e.target.value as InpaintMethod })
              }
            >
              <option value="diffusion">{t.inpaintDiffusion}</option>
              <option value="patch-blur">{t.inpaintPatchBlur}</option>
              <option value="solid-sample">{t.inpaintSolidSample}</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="setting-max-res">{t.maxResLabel}</label>
            <select
              id="setting-max-res"
              value={settings.maxWorkingDimension}
              onChange={(e) =>
                onUpdate({ maxWorkingDimension: Number(e.target.value) })
              }
            >
              <option value={1280}>1280px (iPhone Ultra-Safe RAM)</option>
              <option value={1600}>1600px (iPhone Balanced — Recommended)</option>
              <option value={2048}>2048px (Full HD / Desktop)</option>
            </select>
            <small className="field-hint">{t.maxResHint}</small>
          </div>

          <div className="field-group">
            <label htmlFor="setting-default-font">{t.defaultFontLabel}</label>
            <select
              id="setting-default-font"
              value={settings.defaultFont}
              onChange={(e) =>
                onUpdate({ defaultFont: e.target.value as KhmerFontFamily })
              }
            >
              {KHMER_FONTS.map((f) => (
                <option key={f.family} value={f.family}>
                  {settings.uiLanguage === 'km' ? f.labelKm : f.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="setting-export-format">{t.exportFormatLabel}</label>
              <select
                id="setting-export-format"
                value={settings.exportFormat}
                onChange={(e) =>
                  onUpdate({ exportFormat: e.target.value as 'png' | 'jpeg' })
                }
              >
                <option value="png">PNG (Lossless)</option>
                <option value="jpeg">JPG (Smaller File)</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="setting-export-quality">
                {t.exportQualityLabel}: {Math.round(settings.exportQuality * 100)}%
              </label>
              <input
                id="setting-export-quality"
                type="range"
                min={0.6}
                max={1}
                step={0.02}
                value={settings.exportQuality}
                onChange={(e) => onUpdate({ exportQuality: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="storage-card">
            <div className="storage-card-info">
              <div className="storage-card-title">
                <HardDrive size={16} />
                <strong>{t.storageTitle}</strong>
              </div>
              <p>{t.storageUsed(images.length, formatBytes(totalBytes))}</p>
            </div>
            <button
              id="settings-clear-storage-btn"
              type="button"
              className="btn btn-danger-outline"
              disabled={images.length === 0}
              onClick={() => {
                if (window.confirm(t.confirmClearAll)) {
                  onClearStorage();
                }
              }}
            >
              <Trash2 size={15} />
              <span>{t.clearStorageBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
