import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Globe, Moon, Settings as SettingsIcon, Sun, X } from 'lucide-react';
import { UI_TEXT } from './i18n/translations';
import {
  clearAllImagesFromDb,
  DEFAULT_SETTINGS,
  deleteImageFromDb,
  loadAllImages,
  loadSettingsFromDb,
  saveImageToDb,
  saveSettingsToDb,
} from './storage/projectDb';
import type {
  AppSettings,
  AspectRatioPreset,
  BoundingBox,
  KhmerTextStyle,
  ProjectImage,
  TextRegion,
} from './types';
import { loadImageSafely } from './utils/imageLoader';
import {
  exportBatchAsZip,
  exportSingleImage,
  saveOrShareToIphonePhotos,
} from './utils/exportUtils';
import {
  createDefaultKhmerStyle,
  detectChineseTextRegions,
} from './engines/ocr/chineseOcr';
import { translateChineseToKhmer } from './engines/translation/chineseToKhmer';
import { removeChineseTextFromImage } from './engines/inpainting/textInpainter';
import { renderKhmerThumbnail } from './engines/typography/khmerRenderer';
import { UploadZone } from './components/UploadZone';
import { ImageQueue } from './components/ImageQueue';
import { ImagePreview, type PreviewLayer } from './components/ImagePreview';
import { OcrTranslationPanel } from './components/OcrTranslationPanel';
import { InpaintToolbar } from './components/InpaintToolbar';
import { KhmerStylePanel } from './components/KhmerStylePanel';
import { BatchExportBar } from './components/BatchExportBar';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [images, setImages] = useState<ProjectImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [previewLayer, setPreviewLayer] = useState<PreviewLayer>('original');
  const [inpaintPaddingPx, setInpaintPaddingPx] = useState<number>(4);

  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [loadProgress, setLoadProgress] = useState<{ current: number; total: number } | null>(null);
  const [isBusyOcr, setIsBusyOcr] = useState(false);
  const [isRemovingText, setIsRemovingText] = useState(false);
  const [isRenderingKhmer, setIsRenderingKhmer] = useState(false);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
    fileName: string;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [zipProgress, setZipProgress] = useState<{ current: number; total: number } | null>(null);

  const [busyMessage, setBusyMessage] = useState('');
  const [busyProgress, setBusyProgress] = useState(0);
  const [bannerMessage, setBannerMessage] = useState<{
    tone: 'error' | 'info';
    text: string;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dbReady, setDbReady] = useState(false);

  const batchCancelRef = useRef(false);
  const t = UI_TEXT[settings.uiLanguage];

  // Hydrate persisted settings and saved images from IndexedDB on startup
  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const [savedSettings, savedImages] = await Promise.all([
          loadSettingsFromDb(),
          loadAllImages(),
        ]);
        if (cancelled) return;
        setSettings(savedSettings);
        setImages(savedImages);
        if (savedImages.length > 0) {
          const first = savedImages[0];
          setSelectedId(first.id);
          setPreviewLayer(
            first.finalDataUrl ? 'final' : first.cleanedDataUrl ? 'cleaned' : 'original'
          );
        }
      } catch {
        // Fallback silently to in-memory state if IndexedDB is restricted
      } finally {
        if (!cancelled) setDbReady(true);
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.lang = settings.uiLanguage;
  }, [settings.theme, settings.uiLanguage]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettingsToDb(next).catch(() => {});
      return next;
    });
  }, []);

  const persistImageUpdate = useCallback(
    (imageId: string, updater: (img: ProjectImage) => ProjectImage) => {
      setImages((prev) =>
        prev.map((img) => {
          if (img.id !== imageId) return img;
          const updated = { ...updater(img), updatedAt: Date.now() };
          saveImageToDb(updated).catch(() => {});
          return updated;
        })
      );
    },
    []
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setBannerMessage(null);
      setIsLoadingFiles(true);
      setLoadProgress({ current: 0, total: files.length });

      const errors: string[] = [];
      let firstAddedId: string | null = null;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setLoadProgress({ current: i + 1, total: files.length });
        try {
          const loaded = await loadImageSafely(file, settings.maxWorkingDimension);
          await saveImageToDb(loaded).catch(() => {});
          if (!firstAddedId) firstAddedId = loaded.id;
          setImages((prev) => [loaded, ...prev]);
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.startsWith('UNSUPPORTED_FORMAT:')) {
            errors.push(t.errorUnsupported(file.name));
          } else {
            errors.push(t.errorDecode(file.name));
          }
        }
      }

      if (firstAddedId) {
        setSelectedId(firstAddedId);
        setSelectedRegionId(null);
        setPreviewLayer('original');
      }
      if (errors.length > 0) {
        setBannerMessage({ tone: 'error', text: errors.slice(0, 3).join(' ') });
      }

      setIsLoadingFiles(false);
      setLoadProgress(null);
    },
    [settings.maxWorkingDimension, t]
  );

  const handleLoadSample = useCallback(async () => {
    try {
      const response = await fetch('./sample-drama-thumb.jpg');
      if (!response.ok) throw new Error('SAMPLE_LOAD_FAILED');
      const blob = await response.blob();
      const sampleFile = new File([blob], 'chinese_drama_ep12.jpg', {
        type: 'image/jpeg',
      });
      await handleFilesSelected([sampleFile]);
    } catch {
      setBannerMessage({ tone: 'error', text: t.errorDecode('chinese_drama_ep12.jpg') });
    }
  }, [handleFilesSelected, t]);

  const handleDeleteImage = useCallback(
    (id: string) => {
      deleteImageFromDb(id).catch(() => {});
      setImages((prev) => {
        const next = prev.filter((item) => item.id !== id);
        if (selectedId === id) {
          const nextSelected = next.length > 0 ? next[0] : null;
          setSelectedId(nextSelected?.id ?? null);
          setSelectedRegionId(null);
          setPreviewLayer(
            nextSelected?.finalDataUrl
              ? 'final'
              : nextSelected?.cleanedDataUrl
                ? 'cleaned'
                : 'original'
          );
        }
        return next;
      });
    },
    [selectedId]
  );

  const handleClearAll = useCallback(() => {
    clearAllImagesFromDb().catch(() => {});
    setImages([]);
    setSelectedId(null);
    setSelectedRegionId(null);
    setPreviewLayer('original');
  }, []);

  const selectedImage = images.find((img) => img.id === selectedId) ?? null;
  const selectedRegion =
    selectedImage?.regions.find((r) => r.id === selectedRegionId) ??
    selectedImage?.regions[0] ??
    null;

  const handleSelectImage = useCallback(
    (id: string) => {
      setSelectedId(id);
      setSelectedRegionId(null);
      const found = images.find((img) => img.id === id);
      setPreviewLayer(
        found?.finalDataUrl ? 'final' : found?.cleanedDataUrl ? 'cleaned' : 'original'
      );
    },
    [images]
  );

  const anyBusy = isBusyOcr || isRemovingText || isRenderingKhmer || isBatchRunning;

  const handleRunOcrAndTranslate = useCallback(async () => {
    if (!selectedImage || anyBusy) return;

    const targetId = selectedImage.id;
    setBannerMessage(null);
    setIsBusyOcr(true);
    setBusyProgress(5);
    setBusyMessage(t.ocrProgressLoading);

    persistImageUpdate(targetId, (img) => ({
      ...img,
      status: 'ocr',
      progress: 5,
      errorMessage: undefined,
    }));

    try {
      const detectedRegions = await detectChineseTextRegions(
        selectedImage.originalDataUrl,
        settings.ocrLanguage,
        settings.defaultFont,
        (evt) => {
          const pct = Math.min(72, Math.round(evt.progress * 0.72));
          setBusyProgress(pct);
          setBusyMessage(
            evt.phase === 'recognizing'
              ? t.ocrProgressRecognizing
              : t.ocrProgressLoading
          );
        }
      );

      if (detectedRegions.length === 0) {
        persistImageUpdate(targetId, (img) => ({
          ...img,
          regions: [],
          status: 'idle',
          progress: 100,
        }));
        setBannerMessage({ tone: 'info', text: t.noChineseFoundNotice });
        return;
      }

      persistImageUpdate(targetId, (img) => ({
        ...img,
        status: 'translating',
        progress: 75,
      }));

      const translatedRegions: TextRegion[] = [];
      for (let i = 0; i < detectedRegions.length; i++) {
        const region = detectedRegions[i];
        setBusyMessage(t.ocrProgressTranslating(i + 1, detectedRegions.length));
        setBusyProgress(75 + Math.round(((i + 1) / detectedRegions.length) * 25));

        const translation = await translateChineseToKhmer(
          region.chineseText,
          settings.translationMode
        );
        translatedRegions.push({
          ...region,
          khmerText: translation.khmerText,
          translationSource: translation.source,
        });
      }

      persistImageUpdate(targetId, (img) => ({
        ...img,
        regions: translatedRegions,
        cleanedDataUrl: null,
        finalDataUrl: null,
        status: 'idle',
        progress: 100,
      }));
      setPreviewLayer('original');
      setSelectedRegionId(translatedRegions[0]?.id ?? null);
    } catch {
      persistImageUpdate(targetId, (img) => ({
        ...img,
        status: 'error',
        progress: 0,
        errorMessage: t.errorOcrFailed,
      }));
      setBannerMessage({ tone: 'error', text: t.errorOcrFailed });
    } finally {
      setIsBusyOcr(false);
      setBusyMessage('');
      setBusyProgress(0);
    }
  }, [
    anyBusy,
    persistImageUpdate,
    selectedImage,
    settings.defaultFont,
    settings.ocrLanguage,
    settings.translationMode,
    t,
  ]);

  const handleRetranslateAll = useCallback(async () => {
    if (!selectedImage || selectedImage.regions.length === 0 || anyBusy) return;
    const targetId = selectedImage.id;
    const regionsSnapshot = selectedImage.regions;

    setIsBusyOcr(true);
    setBusyProgress(10);

    try {
      const updatedRegions: TextRegion[] = [];
      for (let i = 0; i < regionsSnapshot.length; i++) {
        const region = regionsSnapshot[i];
        setBusyMessage(t.ocrProgressTranslating(i + 1, regionsSnapshot.length));
        setBusyProgress(Math.round(((i + 1) / regionsSnapshot.length) * 100));

        if (!region.chineseText.trim()) {
          updatedRegions.push(region);
          continue;
        }
        const translation = await translateChineseToKhmer(
          region.chineseText,
          settings.translationMode
        );
        updatedRegions.push({
          ...region,
          khmerText: translation.khmerText,
          translationSource: translation.source,
        });
      }

      persistImageUpdate(targetId, (img) => ({
        ...img,
        regions: updatedRegions,
      }));
    } finally {
      setIsBusyOcr(false);
      setBusyMessage('');
      setBusyProgress(0);
    }
  }, [anyBusy, persistImageUpdate, selectedImage, settings.translationMode, t]);

  const handleRetranslateRegion = useCallback(
    async (regionId: string) => {
      if (!selectedImage || anyBusy) return;
      const targetRegion = selectedImage.regions.find((r) => r.id === regionId);
      if (!targetRegion || !targetRegion.chineseText.trim()) return;

      setIsBusyOcr(true);
      setBusyMessage(t.ocrProgressTranslating(1, 1));
      setBusyProgress(60);

      try {
        const translation = await translateChineseToKhmer(
          targetRegion.chineseText,
          settings.translationMode
        );
        persistImageUpdate(selectedImage.id, (img) => ({
          ...img,
          regions: img.regions.map((r) =>
            r.id === regionId
              ? {
                  ...r,
                  khmerText: translation.khmerText,
                  translationSource: translation.source,
                }
              : r
          ),
        }));
      } finally {
        setIsBusyOcr(false);
        setBusyMessage('');
        setBusyProgress(0);
      }
    },
    [anyBusy, persistImageUpdate, selectedImage, settings.translationMode, t]
  );

  const handleAddManualRegion = useCallback(() => {
    if (!selectedImage) return;
    const boxWidth = Math.round(selectedImage.workingWidth * 0.6);
    const boxHeight = Math.max(44, Math.round(selectedImage.workingHeight * 0.1));
    const x = Math.round((selectedImage.workingWidth - boxWidth) / 2);
    const y = Math.round(selectedImage.workingHeight * 0.72);
    const box = { x, y, width: boxWidth, height: boxHeight };

    const newRegion: TextRegion = {
      id: `manual_${Date.now()}`,
      chineseText: '',
      khmerText: '',
      confidence: 0,
      translationSource: 'manual',
      originalBox: { ...box },
      box,
      style: createDefaultKhmerStyle(boxHeight, settings.defaultFont),
      enabled: true,
      removed: false,
    };

    persistImageUpdate(selectedImage.id, (img) => ({
      ...img,
      regions: [...img.regions, newRegion],
    }));
    setSelectedRegionId(newRegion.id);
  }, [persistImageUpdate, selectedImage, settings.defaultFont]);

  const handleUpdateRegion = useCallback(
    (regionId: string, patch: Partial<TextRegion>) => {
      if (!selectedImage) return;
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        regions: img.regions.map((r) => (r.id === regionId ? { ...r, ...patch } : r)),
      }));
    },
    [persistImageUpdate, selectedImage]
  );

  const handleUpdateRegionBox = useCallback(
    (regionId: string, box: BoundingBox) => {
      if (!selectedImage) return;
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        regions: img.regions.map((r) => (r.id === regionId ? { ...r, box } : r)),
      }));
    },
    [persistImageUpdate, selectedImage]
  );

  const handleUpdateRegionStyle = useCallback(
    (regionId: string, stylePatch: Partial<KhmerTextStyle>) => {
      if (!selectedImage) return;
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        regions: img.regions.map((r) =>
          r.id === regionId ? { ...r, style: { ...r.style, ...stylePatch } } : r
        ),
      }));
    },
    [persistImageUpdate, selectedImage]
  );

  const handleApplyStyleToAll = useCallback(
    (templateStyle: KhmerTextStyle) => {
      if (!selectedImage) return;
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        regions: img.regions.map((r) => ({
          ...r,
          style: { ...templateStyle },
        })),
      }));
    },
    [persistImageUpdate, selectedImage]
  );

  const handleResetRegionPosition = useCallback(
    (regionId: string) => {
      if (!selectedImage) return;
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        regions: img.regions.map((r) =>
          r.id === regionId ? { ...r, box: { ...r.originalBox } } : r
        ),
      }));
    },
    [persistImageUpdate, selectedImage]
  );

  const handleUpdateAspectRatio = useCallback(
    (preset: AspectRatioPreset, customWidth?: number, customHeight?: number) => {
      if (!selectedImage) return;
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        aspectRatio: preset,
        customWidth: customWidth ?? img.customWidth,
        customHeight: customHeight ?? img.customHeight,
      }));
    },
    [persistImageUpdate, selectedImage]
  );

  const handleDeleteRegion = useCallback(
    (regionId: string) => {
      if (!selectedImage) return;
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        regions: img.regions.filter((r) => r.id !== regionId),
      }));
      if (selectedRegionId === regionId) {
        setSelectedRegionId(null);
      }
    },
    [persistImageUpdate, selectedImage, selectedRegionId]
  );

  const handleRemoveChineseText = useCallback(async () => {
    if (!selectedImage || anyBusy) return;
    const targetId = selectedImage.id;
    setBannerMessage(null);
    setIsRemovingText(true);

    persistImageUpdate(targetId, (img) => ({
      ...img,
      status: 'inpainting',
      progress: 50,
    }));

    await new Promise((r) => window.setTimeout(r, 30));

    try {
      const cleanedUrl = await removeChineseTextFromImage(
        selectedImage.originalDataUrl,
        selectedImage.mimeType,
        selectedImage.regions,
        {
          method: settings.inpaintMethod,
          paddingPx: inpaintPaddingPx,
        }
      );

      persistImageUpdate(targetId, (img) => ({
        ...img,
        cleanedDataUrl: cleanedUrl,
        regions: img.regions.map((r) => ({ ...r, removed: r.enabled })),
        status: 'idle',
        progress: 100,
      }));
      setPreviewLayer('cleaned');
    } catch {
      persistImageUpdate(targetId, (img) => ({
        ...img,
        status: 'error',
        errorMessage: t.errorInpaintFailed,
      }));
      setBannerMessage({ tone: 'error', text: t.errorInpaintFailed });
    } finally {
      setIsRemovingText(false);
    }
  }, [
    anyBusy,
    inpaintPaddingPx,
    persistImageUpdate,
    selectedImage,
    settings.inpaintMethod,
    t.errorInpaintFailed,
  ]);

  const handleResetCleaned = useCallback(() => {
    if (!selectedImage) return;
    persistImageUpdate(selectedImage.id, (img) => ({
      ...img,
      cleanedDataUrl: null,
      finalDataUrl: null,
      regions: img.regions.map((r) => ({ ...r, removed: false })),
      status: 'idle',
      progress: 0,
    }));
    setPreviewLayer('original');
  }, [persistImageUpdate, selectedImage]);

  const handleApplyKhmerText = useCallback(async () => {
    if (!selectedImage || anyBusy) return;
    const targetId = selectedImage.id;
    setBannerMessage(null);
    setIsRenderingKhmer(true);

    try {
      const finalUrl = await renderKhmerThumbnail(selectedImage, {
        format: settings.exportFormat,
        quality: settings.exportQuality,
      });

      persistImageUpdate(targetId, (img) => ({
        ...img,
        finalDataUrl: finalUrl,
        status: 'rendered',
        progress: 100,
      }));
      setPreviewLayer('final');
    } catch {
      setBannerMessage({ tone: 'error', text: t.errorRenderFailed });
    } finally {
      setIsRenderingKhmer(false);
    }
  }, [
    anyBusy,
    persistImageUpdate,
    selectedImage,
    settings.exportFormat,
    settings.exportQuality,
    t.errorRenderFailed,
  ]);

  /**
   * STEP 6 Batch Pipeline: Sequentially executes OCR → CN-to-KH Translation →
   * Inpainting → Khmer Typography Rendering across 10+ images while respecting
   * iPhone Safari RAM limits and supporting live cancellation.
   */
  const handleBatchTranslateAll = useCallback(async () => {
    if (images.length === 0 || anyBusy) return;
    const snapshot = [...images];
    batchCancelRef.current = false;
    setBannerMessage(null);
    setIsBatchRunning(true);

    let completedCount = 0;

    try {
      for (let idx = 0; idx < snapshot.length; idx++) {
        if (batchCancelRef.current) break;

        const item = snapshot[idx];
        setSelectedId(item.id);
        setSelectedRegionId(null);
        setBatchProgress({
          current: idx + 1,
          total: snapshot.length,
          fileName: item.fileName,
        });

        try {
          // 1. OCR
          persistImageUpdate(item.id, (img) => ({
            ...img,
            status: 'ocr',
            progress: 10,
            errorMessage: undefined,
          }));

          const detected = await detectChineseTextRegions(
            item.originalDataUrl,
            settings.ocrLanguage,
            settings.defaultFont,
            (evt) => {
              const p = Math.max(10, Math.min(55, Math.round(evt.progress * 0.55)));
              persistImageUpdate(item.id, (img) => ({ ...img, progress: p }));
            }
          );

          if (batchCancelRef.current) {
            persistImageUpdate(item.id, (img) => ({ ...img, status: 'idle', progress: 0 }));
            break;
          }

          // 2. Translate CN -> KH
          persistImageUpdate(item.id, (img) => ({
            ...img,
            status: 'translating',
            progress: 60,
          }));

          const translatedRegions: TextRegion[] = [];
          for (let rIdx = 0; rIdx < detected.length; rIdx++) {
            const region = detected[rIdx];
            const res = await translateChineseToKhmer(
              region.chineseText,
              settings.translationMode
            );
            translatedRegions.push({
              ...region,
              khmerText: res.khmerText,
              translationSource: res.source,
            });
          }

          // 3. Remove Chinese Text (Inpainting)
          persistImageUpdate(item.id, (img) => ({
            ...img,
            regions: translatedRegions,
            status: 'inpainting',
            progress: 80,
          }));

          const cleanedUrl =
            translatedRegions.length > 0
              ? await removeChineseTextFromImage(
                  item.originalDataUrl,
                  item.mimeType,
                  translatedRegions,
                  {
                    method: settings.inpaintMethod,
                    paddingPx: inpaintPaddingPx,
                  }
                )
              : item.originalDataUrl;

          const updatedForRender: ProjectImage = {
            ...item,
            regions: translatedRegions.map((r) => ({ ...r, removed: r.enabled })),
            cleanedDataUrl: cleanedUrl,
          };

          // 4. Render Khmer Text
          const finalUrl = await renderKhmerThumbnail(updatedForRender, {
            format: settings.exportFormat,
            quality: settings.exportQuality,
          });

          persistImageUpdate(item.id, (img) => ({
            ...img,
            regions: updatedForRender.regions,
            cleanedDataUrl: cleanedUrl,
            finalDataUrl: finalUrl,
            status: 'rendered',
            progress: 100,
          }));
          setPreviewLayer('final');
          completedCount++;
        } catch {
          persistImageUpdate(item.id, (img) => ({
            ...img,
            status: 'error',
            progress: 0,
            errorMessage: t.errorOcrFailed,
          }));
        }

        // Brief yield between images so iPhone Safari can release temporary buffers
        await new Promise((r) => window.setTimeout(r, 60));
      }

      setBannerMessage({
        tone: 'info',
        text: t.batchCompletedNotice(completedCount, snapshot.length),
      });
    } finally {
      setIsBatchRunning(false);
      setBatchProgress(null);
    }
  }, [
    anyBusy,
    images,
    inpaintPaddingPx,
    persistImageUpdate,
    settings.defaultFont,
    settings.exportFormat,
    settings.exportQuality,
    settings.inpaintMethod,
    settings.ocrLanguage,
    settings.translationMode,
    t,
  ]);

  const handleCancelBatch = useCallback(() => {
    batchCancelRef.current = true;
  }, []);

  const handleDownloadFormat = useCallback(
    async (image: ProjectImage, format: 'png' | 'jpeg') => {
      if (isExporting) return;
      setBannerMessage(null);
      setIsExporting(true);
      try {
        await exportSingleImage(image, format, settings.exportQuality);
        setBannerMessage({ tone: 'info', text: t.exportSuccessNotice });
      } catch {
        setBannerMessage({ tone: 'error', text: t.errorExportFailed });
      } finally {
        setIsExporting(false);
      }
    },
    [isExporting, settings.exportQuality, t.errorExportFailed, t.exportSuccessNotice]
  );

  const handleSaveIphonePhotos = useCallback(async () => {
    if (!selectedImage || isExporting) return;
    setBannerMessage(null);
    setIsExporting(true);
    try {
      const outcome = await saveOrShareToIphonePhotos(
        selectedImage,
        settings.exportFormat,
        settings.exportQuality
      );
      if (outcome !== 'cancelled') {
        setBannerMessage({ tone: 'info', text: t.exportSuccessNotice });
      }
    } catch {
      setBannerMessage({ tone: 'error', text: t.errorExportFailed });
    } finally {
      setIsExporting(false);
    }
  }, [
    isExporting,
    selectedImage,
    settings.exportFormat,
    settings.exportQuality,
    t.errorExportFailed,
    t.exportSuccessNotice,
  ]);

  const handleDownloadAllZip = useCallback(async () => {
    if (isExporting || images.length === 0) return;
    setBannerMessage(null);
    setIsExporting(true);
    setZipProgress({ current: 0, total: images.length });
    try {
      const count = await exportBatchAsZip(
        images,
        settings.exportFormat,
        settings.exportQuality,
        (current, total) => setZipProgress({ current, total })
      );
      if (count > 0) {
        setBannerMessage({ tone: 'info', text: t.exportSuccessNotice });
      }
    } catch {
      setBannerMessage({ tone: 'error', text: t.errorExportFailed });
    } finally {
      setIsExporting(false);
      setZipProgress(null);
    }
  }, [
    images,
    isExporting,
    settings.exportFormat,
    settings.exportQuality,
    t.errorExportFailed,
    t.exportSuccessNotice,
  ]);

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-group">
          <img
            src="./icons/icon-192.png"
            alt="App Icon"
            className="brand-logo"
            width={38}
            height={38}
          />
          <div className="brand-copy">
            <h1 className="brand-title">{t.appName}</h1>
            <p className="brand-subtitle">{t.appTagline}</p>
          </div>
        </div>

        <div className="nav-actions">
          <button
            id="toggle-lang-btn"
            type="button"
            className="icon-btn"
            onClick={() =>
              updateSettings({
                uiLanguage: settings.uiLanguage === 'km' ? 'en' : 'km',
              })
            }
            aria-label="Switch interface language"
          >
            <Globe size={16} />
            <span>{t.toggleLang}</span>
          </button>

          <button
            id="toggle-theme-btn"
            type="button"
            className="icon-btn"
            onClick={() =>
              updateSettings({
                theme: settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            aria-label="Toggle theme"
          >
            {settings.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span className="hide-xs">
              {settings.theme === 'dark' ? t.toggleThemeLight : t.toggleThemeDark}
            </span>
          </button>

          <button
            id="open-settings-btn"
            type="button"
            className="icon-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label={t.settings}
          >
            <SettingsIcon size={16} />
            <span className="hide-xs">{t.settings}</span>
          </button>
        </div>
      </header>

      <main className="dashboard-container">
        {bannerMessage && (
          <div
            className={`error-banner ${
              bannerMessage.tone === 'info' ? 'error-banner--info' : ''
            }`}
            role="alert"
          >
            <AlertTriangle size={18} />
            <span>{bannerMessage.text}</span>
            <button
              type="button"
              className="error-close"
              onClick={() => setBannerMessage(null)}
              aria-label={t.close}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <UploadZone
          t={t}
          isLoading={isLoadingFiles}
          loadProgress={loadProgress}
          onFilesSelected={handleFilesSelected}
          onLoadSample={handleLoadSample}
          compact={images.length > 0}
        />

        {dbReady && images.length > 0 && (
          <BatchExportBar
            images={images}
            selectedImage={selectedImage}
            isBatchRunning={isBatchRunning}
            batchProgress={batchProgress}
            isExporting={isExporting}
            zipProgress={zipProgress}
            anyBusy={anyBusy}
            t={t}
            onBatchTranslateAll={handleBatchTranslateAll}
            onCancelBatch={handleCancelBatch}
            onDownloadPng={() =>
              selectedImage && handleDownloadFormat(selectedImage, 'png')
            }
            onDownloadJpg={() =>
              selectedImage && handleDownloadFormat(selectedImage, 'jpeg')
            }
            onSaveIphonePhotos={handleSaveIphonePhotos}
            onDownloadAllZip={handleDownloadAllZip}
          />
        )}

        {dbReady && (
          <div className={`workspace-grid ${images.length === 0 ? 'workspace-grid--single' : ''}`}>
            <ImageQueue
              images={images}
              selectedId={selectedId}
              disabledActions={anyBusy || isExporting}
              t={t}
              onSelect={handleSelectImage}
              onDownloadItem={(img) => handleDownloadFormat(img, settings.exportFormat)}
              onDelete={handleDeleteImage}
              onClearAll={handleClearAll}
            />

            <div className="workspace-main-col">
              <ImagePreview
                image={selectedImage}
                selectedRegionId={selectedRegion?.id ?? null}
                previewLayer={previewLayer}
                t={t}
                onChangePreviewLayer={setPreviewLayer}
                onSelectRegion={setSelectedRegionId}
                onUpdateRegionBox={handleUpdateRegionBox}
              />

              <OcrTranslationPanel
                image={selectedImage}
                selectedRegionId={selectedRegion?.id ?? null}
                isBusy={anyBusy}
                busyMessage={busyMessage}
                busyProgress={busyProgress}
                t={t}
                onRunOcrAndTranslate={handleRunOcrAndTranslate}
                onRetranslateAll={handleRetranslateAll}
                onRetranslateRegion={handleRetranslateRegion}
                onAddManualRegion={handleAddManualRegion}
                onSelectRegion={setSelectedRegionId}
                onUpdateRegion={handleUpdateRegion}
                onDeleteRegion={handleDeleteRegion}
              />

              <InpaintToolbar
                image={selectedImage}
                inpaintMethod={settings.inpaintMethod}
                paddingPx={inpaintPaddingPx}
                isRemoving={isRemovingText}
                t={t}
                onChangeMethod={(method) => updateSettings({ inpaintMethod: method })}
                onChangePadding={setInpaintPaddingPx}
                onRemoveText={handleRemoveChineseText}
                onResetCleaned={handleResetCleaned}
              />

              <KhmerStylePanel
                image={selectedImage}
                selectedRegion={selectedRegion}
                uiLanguage={settings.uiLanguage}
                isRendering={isRenderingKhmer}
                t={t}
                onUpdateRegionStyle={handleUpdateRegionStyle}
                onApplyStyleToAll={handleApplyStyleToAll}
                onResetRegionPosition={handleResetRegionPosition}
                onUpdateAspectRatio={handleUpdateAspectRatio}
                onApplyKhmerText={handleApplyKhmerText}
              />
            </div>
          </div>
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        images={images}
        t={t}
        onUpdate={updateSettings}
        onClearStorage={handleClearAll}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
