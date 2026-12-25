import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Globe,
  Loader2,
  Moon,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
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
import {
  applyPosterPresetToRegions,
  generateAllPosterVariants,
  POSTER_PRESETS,
  type GeneratedPosterVariant,
  type PosterPreset,
} from './engines/typography/posterPresets';
import { UploadZone } from './components/UploadZone';
import { ImageQueue } from './components/ImageQueue';
import { ImagePreview, type PreviewLayer } from './components/ImagePreview';
import { PosterGallery } from './components/PosterGallery';
import { OcrTranslationPanel } from './components/OcrTranslationPanel';
import { InpaintToolbar } from './components/InpaintToolbar';
import { KhmerStylePanel } from './components/KhmerStylePanel';
import { BatchExportBar } from './components/BatchExportBar';
import { SettingsModal } from './components/SettingsModal';
import appLogo from './assets/app-logo.png';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [images, setImages] = useState<ProjectImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [previewLayer, setPreviewLayer] = useState<PreviewLayer>('original');
  const [inpaintPaddingPx, setInpaintPaddingPx] = useState<number>(8);

  // Streamlined 1-click Convert & 6 Khmer Poster Variants state
  const [isConvertingOneClick, setIsConvertingOneClick] = useState(false);
  const [convertStageMsg, setConvertStageMsg] = useState('');
  const [convertProgress, setConvertProgress] = useState(0);
  const [posterVariantsByImage, setPosterVariantsByImage] = useState<
    Record<string, GeneratedPosterVariant[]>
  >({});
  const [selectedPresetByImage, setSelectedPresetByImage] = useState<Record<string, string>>({});
  const [isGeneratingPosters, setIsGeneratingPosters] = useState(false);
  const [quickManualKhmer, setQuickManualKhmer] = useState('');
  const [showQuickManualBox, setShowQuickManualBox] = useState(false);
  const [showAdvancedTools, setShowAdvancedTools] = useState(false);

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
        setShowQuickManualBox(false);
        setQuickManualKhmer('');
      }
      if (errors.length > 0) {
        setBannerMessage({ tone: 'error', text: errors.slice(0, 3).join(' ') });
      }

      setIsLoadingFiles(false);
      setLoadProgress(null);
    },
    [settings.maxWorkingDimension, t]
  );

  // Support pasting images directly copied from Safari / Chrome browser
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedImages: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) pastedImages.push(f);
        }
      }
      if (pastedImages.length > 0) {
        e.preventDefault();
        handleFilesSelected(pastedImages);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFilesSelected]);

  const handleDeleteImage = useCallback(
    (id: string) => {
      deleteImageFromDb(id).catch(() => {});
      setPosterVariantsByImage((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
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
    setPosterVariantsByImage({});
    setSelectedPresetByImage({});
    setSelectedId(null);
    setSelectedRegionId(null);
    setPreviewLayer('original');
  }, []);

  const selectedImage = images.find((img) => img.id === selectedId) ?? null;
  const selectedRegion =
    selectedImage?.regions.find((r) => r.id === selectedRegionId) ??
    selectedImage?.regions[0] ??
    null;

  const activeVariants = selectedImage ? posterVariantsByImage[selectedImage.id] ?? [] : [];
  const activePresetId = selectedImage ? selectedPresetByImage[selectedImage.id] ?? null : null;

  const handleSelectImage = useCallback(
    (id: string) => {
      setSelectedId(id);
      setSelectedRegionId(null);
      setShowQuickManualBox(false);
      const found = images.find((img) => img.id === id);
      setPreviewLayer(
        found?.finalDataUrl ? 'final' : found?.cleanedDataUrl ? 'cleaned' : 'original'
      );
    },
    [images]
  );

  const anyBusy =
    isConvertingOneClick ||
    isBusyOcr ||
    isRemovingText ||
    isRenderingKhmer ||
    isGeneratingPosters ||
    isBatchRunning;

  /**
   * Generates all 6 Khmer Poster font designs for a given image and selects Style 1 by default.
   */
  const buildSixPostersForImage = useCallback(
    async (imageSnapshot: ProjectImage, preferredPresetId?: string) => {
      setIsGeneratingPosters(true);
      try {
        const variants = await generateAllPosterVariants(imageSnapshot);
        setPosterVariantsByImage((prev) => ({
          ...prev,
          [imageSnapshot.id]: variants,
        }));

        const chosen =
          variants.find((v) => v.preset.id === preferredPresetId) ?? variants[0];

        if (chosen) {
          setSelectedPresetByImage((prev) => ({
            ...prev,
            [imageSnapshot.id]: chosen.preset.id,
          }));
          const styledRegions = applyPosterPresetToRegions(
            imageSnapshot.regions,
            chosen.preset
          );
          const finalUrl = await renderKhmerThumbnail(
            { ...imageSnapshot, regions: styledRegions },
            {
              format: settings.exportFormat,
              quality: settings.exportQuality,
            }
          );

          persistImageUpdate(imageSnapshot.id, (img) => ({
            ...img,
            regions: styledRegions,
            cleanedDataUrl: imageSnapshot.cleanedDataUrl,
            finalDataUrl: finalUrl,
            status: 'rendered',
            progress: 100,
          }));
          setPreviewLayer('final');
        }
      } finally {
        setIsGeneratingPosters(false);
      }
    },
    [persistImageUpdate, settings.exportFormat, settings.exportQuality]
  );

  /**
   * 1-CLICK STREAMLINED WORKFLOW (User's Step 2 & Step 3):
   * Single button below the uploaded image:
   * 1) Detect Chinese text (OCR)
   * 2) Translate Chinese -> natural Khmer
   * 3) Remove Chinese text & preserve background
   * 4) Auto-generate 6 Khmer Poster designs with 6 different Khmer fonts!
   */
  const handleOneClickConvertAndMakePosters = useCallback(async () => {
    if (!selectedImage || anyBusy) return;
    const targetId = selectedImage.id;
    setBannerMessage(null);
    setShowQuickManualBox(false);
    setIsConvertingOneClick(true);
    setConvertProgress(8);
    setConvertStageMsg(t.convertStepOcr);

    persistImageUpdate(targetId, (img) => ({
      ...img,
      status: 'ocr',
      progress: 8,
      errorMessage: undefined,
    }));

    try {
      // Step 1: Real Tesseract.js Chinese OCR
      const detectedRegions = await detectChineseTextRegions(
        selectedImage.originalDataUrl,
        settings.ocrLanguage,
        settings.defaultFont,
        (evt) => {
          const pct = Math.min(48, Math.max(8, Math.round(evt.progress * 0.48)));
          setConvertProgress(pct);
        }
      );

      if (detectedRegions.length === 0) {
        persistImageUpdate(targetId, (img) => ({
          ...img,
          regions: [],
          status: 'idle',
          progress: 0,
        }));
        setShowQuickManualBox(true);
        setBannerMessage({ tone: 'info', text: t.noChineseFoundNotice });
        return;
      }

      // Step 2: Free CN -> KH Translation
      setConvertStageMsg(t.convertStepTranslate);
      setConvertProgress(55);
      persistImageUpdate(targetId, (img) => ({
        ...img,
        status: 'translating',
        progress: 55,
      }));

      const translatedRegions: TextRegion[] = [];
      for (let i = 0; i < detectedRegions.length; i++) {
        const region = detectedRegions[i];
        const translation = await translateChineseToKhmer(
          region.chineseText,
          settings.translationMode
        );
        translatedRegions.push({
          ...region,
          khmerText: translation.khmerText,
          translationSource: translation.source,
        });
        setConvertProgress(55 + Math.round(((i + 1) / detectedRegions.length) * 15));
      }

      // Step 3: On-device Chinese Text Removal (Inpainting)
      setConvertStageMsg(t.convertStepRemove);
      setConvertProgress(74);
      persistImageUpdate(targetId, (img) => ({
        ...img,
        regions: translatedRegions,
        status: 'inpainting',
        progress: 74,
      }));

      await new Promise((r) => window.setTimeout(r, 25));

      const cleanedUrl = await removeChineseTextFromImage(
        selectedImage.originalDataUrl,
        selectedImage.mimeType,
        translatedRegions,
        {
          method: settings.inpaintMethod,
          paddingPx: inpaintPaddingPx,
        }
      );

      // Step 4: Generate 6 Beautiful Khmer Poster Styles
      setConvertStageMsg(t.convertStepPosters);
      setConvertProgress(88);

      const preparedImage: ProjectImage = {
        ...selectedImage,
        regions: translatedRegions.map((r) => ({ ...r, removed: r.enabled })),
        cleanedDataUrl: cleanedUrl,
      };

      setSelectedRegionId(preparedImage.regions[0]?.id ?? null);
      setQuickManualKhmer(
        preparedImage.regions
          .map((r) => r.khmerText.trim())
          .filter(Boolean)
          .join('\n')
      );
      await buildSixPostersForImage(preparedImage, POSTER_PRESETS[0].id);
      setConvertProgress(100);
    } catch {
      persistImageUpdate(targetId, (img) => ({
        ...img,
        status: 'error',
        progress: 0,
        errorMessage: t.errorOcrFailed,
      }));
      setBannerMessage({ tone: 'error', text: t.errorOcrFailed });
    } finally {
      setIsConvertingOneClick(false);
      setConvertStageMsg('');
      setConvertProgress(0);
    }
  }, [
    anyBusy,
    buildSixPostersForImage,
    inpaintPaddingPx,
    persistImageUpdate,
    selectedImage,
    settings.defaultFont,
    settings.inpaintMethod,
    settings.ocrLanguage,
    settings.translationMode,
    t,
  ]);

  const handleSelectPosterPreset = useCallback(
    async (preset: PosterPreset, previewDataUrl: string) => {
      if (!selectedImage) return;
      setSelectedPresetByImage((prev) => ({
        ...prev,
        [selectedImage.id]: preset.id,
      }));
      const styledRegions = applyPosterPresetToRegions(selectedImage.regions, preset);
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        regions: styledRegions,
        finalDataUrl: previewDataUrl,
        status: 'rendered',
      }));
      setPreviewLayer('final');
    },
    [persistImageUpdate, selectedImage]
  );

  const handleRegeneratePosters = useCallback(async () => {
    if (!selectedImage || anyBusy || selectedImage.regions.length === 0) return;
    setIsGeneratingPosters(true);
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
      const updatedSnapshot: ProjectImage = {
        ...selectedImage,
        cleanedDataUrl: cleanedUrl,
        regions: selectedImage.regions.map((r) => ({ ...r, removed: r.enabled })),
      };
      await buildSixPostersForImage(updatedSnapshot, activePresetId ?? POSTER_PRESETS[0].id);
    } finally {
      setIsGeneratingPosters(false);
    }
  }, [
    activePresetId,
    anyBusy,
    buildSixPostersForImage,
    inpaintPaddingPx,
    selectedImage,
    settings.inpaintMethod,
  ]);

  /**
   * Lets users type/edit Khmer title directly or adjust the orange Chinese erasure box,
   * then re-erases ALL Chinese text in that box and regenerates all 6 Khmer Posters!
   */
  const handleQuickApplyKhmerAndGeneratePosters = useCallback(async () => {
    if (!selectedImage || anyBusy) return;
    setBannerMessage(null);

    const inputText = quickManualKhmer.trim();
    let finalKhmer = inputText;
    if (inputText && /[\u3400-\u9FFF\uF900-\uFAFF]/.test(inputText)) {
      const tr = await translateChineseToKhmer(inputText, settings.translationMode);
      finalKhmer = tr.khmerText;
      setQuickManualKhmer(finalKhmer);
    }

    let nextRegions = selectedImage.regions;
    if (nextRegions.length === 0) {
      if (!finalKhmer) return;
      const boxWidth = Math.round(selectedImage.workingWidth * 0.88);
      const boxHeight = Math.max(72, Math.round(selectedImage.workingHeight * 0.2));
      const box: BoundingBox = {
        x: Math.round((selectedImage.workingWidth - boxWidth) / 2),
        y: Math.round(selectedImage.workingHeight * 0.72),
        width: boxWidth,
        height: boxHeight,
      };
      nextRegions = [
        {
          id: `manual_${Date.now()}`,
          chineseText: /[\u3400-\u9FFF\uF900-\uFAFF]/.test(inputText) ? inputText : '',
          khmerText: finalKhmer,
          confidence: 0,
          translationSource: 'manual',
          originalBox: { ...box },
          box,
          style: createDefaultKhmerStyle(boxHeight, settings.defaultFont),
          enabled: true,
          removed: true,
        },
      ];
    } else if (finalKhmer) {
      const targetRegionId = selectedRegion?.id ?? nextRegions[0].id;
      nextRegions = nextRegions.map((r) =>
        r.id === targetRegionId
          ? { ...r, khmerText: finalKhmer, translationSource: 'manual', removed: r.enabled }
          : r
      );
    }

    setIsGeneratingPosters(true);
    try {
      const cleanedUrl = await removeChineseTextFromImage(
        selectedImage.originalDataUrl,
        selectedImage.mimeType,
        nextRegions,
        {
          method: settings.inpaintMethod,
          paddingPx: inpaintPaddingPx,
        }
      );

      const updatedSnapshot: ProjectImage = {
        ...selectedImage,
        cleanedDataUrl: cleanedUrl,
        regions: nextRegions,
      };
      persistImageUpdate(selectedImage.id, (img) => ({
        ...img,
        cleanedDataUrl: cleanedUrl,
        regions: nextRegions,
      }));
      setShowQuickManualBox(false);
      await buildSixPostersForImage(updatedSnapshot, activePresetId ?? POSTER_PRESETS[0].id);
    } finally {
      setIsGeneratingPosters(false);
    }
  }, [
    activePresetId,
    anyBusy,
    buildSixPostersForImage,
    inpaintPaddingPx,
    persistImageUpdate,
    quickManualKhmer,
    selectedImage,
    selectedRegion,
    settings.defaultFont,
    settings.inpaintMethod,
    settings.translationMode,
  ]);

  // --- Advanced Editor Handlers ---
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
        regions: img.regions.map((r) =>
          r.id === regionId ? { ...r, box, originalBox: { ...box } } : r
        ),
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

          const styledRegions = applyPosterPresetToRegions(
            translatedRegions.map((r) => ({ ...r, removed: r.enabled })),
            POSTER_PRESETS[0]
          );

          const updatedForRender: ProjectImage = {
            ...item,
            regions: styledRegions,
            cleanedDataUrl: cleanedUrl,
          };

          const finalUrl = await renderKhmerThumbnail(updatedForRender, {
            format: settings.exportFormat,
            quality: settings.exportQuality,
          });

          persistImageUpdate(item.id, (img) => ({
            ...img,
            regions: styledRegions,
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

  const showQueueSidebar = images.length > 1;

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-group">
          <img
            src={appLogo}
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

        {/* STEP 1: Single Unified Upload Button for iPhone Photo Library & Browser/Files */}
        <UploadZone
          t={t}
          isLoading={isLoadingFiles}
          loadProgress={loadProgress}
          onFilesSelected={handleFilesSelected}
          compact={images.length > 0}
        />

        {dbReady && (
          <div
            className={`workspace-grid ${!showQueueSidebar ? 'workspace-grid--single' : ''}`}
          >
            {showQueueSidebar && (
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
            )}

            <div className="workspace-main-col">
              {/* Uploaded Image Preview */}
              <ImagePreview
                image={selectedImage}
                selectedRegionId={selectedRegion?.id ?? null}
                previewLayer={previewLayer}
                t={t}
                onChangePreviewLayer={setPreviewLayer}
                onSelectRegion={setSelectedRegionId}
                onUpdateRegionBox={handleUpdateRegionBox}
              />

              {/* STEP 2: Single Convert Chinese -> Khmer Button Directly Below Uploaded Image */}
              {selectedImage && (
                <section className="convert-cta-panel" aria-label={t.convertCnToKhBtn}>
                  <button
                    id="convert-cn-to-kh-btn"
                    type="button"
                    className="btn btn-primary btn-convert-hero"
                    disabled={anyBusy}
                    onClick={handleOneClickConvertAndMakePosters}
                  >
                    {isConvertingOneClick ? (
                      <Loader2 size={20} className="spin" />
                    ) : (
                      <Wand2 size={20} />
                    )}
                    <span>
                      {isConvertingOneClick ? t.convertingNowBtn : t.convertCnToKhBtn}
                    </span>
                  </button>

                  {isConvertingOneClick && (
                    <div className="ocr-progress-box" role="status" aria-live="polite">
                      <div className="ocr-progress-header">
                        <span>{convertStageMsg}</span>
                        <strong>{convertProgress}%</strong>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${convertProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Quick inline Khmer editor showing ALL detected Chinese regions -> Khmer */}
                  {(showQuickManualBox || activeVariants.length > 0 || selectedImage.regions.length > 0) && (
                    <div className="quick-khmer-edit">
                      {selectedImage.regions.length > 0 ? (
                        <>
                          <div className="quick-region-list">
                            {selectedImage.regions.map((region, idx) => (
                              <div key={region.id} className="quick-region-item">
                                <div className="quick-region-header">
                                  <span className="detected-cn-badge">
                                    <strong>#{idx + 1}</strong>{' '}
                                    {region.chineseText
                                      ? region.chineseText.replace(/\n/g, ' / ')
                                      : settings.uiLanguage === 'km'
                                        ? 'អក្សរខ្មែរបន្ថែមដោយដៃ'
                                        : 'Manual text'}
                                  </span>
                                  <button
                                    type="button"
                                    className="mini-icon-btn mini-icon-btn--danger"
                                    title={t.deleteRegion}
                                    disabled={anyBusy}
                                    onClick={() => handleDeleteRegion(region.id)}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                                <textarea
                                  rows={2}
                                  value={region.khmerText}
                                  placeholder={t.khmerPlaceholder}
                                  onChange={(e) =>
                                    handleUpdateRegion(region.id, {
                                      khmerText: e.target.value,
                                      translationSource: 'manual',
                                    })
                                  }
                                />
                              </div>
                            ))}
                          </div>

                          <div className="quick-khmer-row">
                            <button
                              id="quick-update-posters-btn"
                              type="button"
                              className="btn btn-secondary"
                              disabled={anyBusy}
                              onClick={handleRegeneratePosters}
                            >
                              <Sparkles size={16} />
                              <span>{t.quickApplyPostersBtn}</span>
                            </button>
                            <button
                              id="adjust-erase-area-btn"
                              type="button"
                              className="btn btn-secondary"
                              disabled={anyBusy}
                              onClick={() => {
                                setPreviewLayer('original');
                                setSelectedRegionId(selectedImage.regions[0].id);
                              }}
                            >
                              <span>
                                {settings.uiLanguage === 'km'
                                  ? 'កែប្រអប់លុបអក្សរចិន'
                                  : 'Adjust Erase Area'}
                              </span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <label htmlFor="quick-khmer-input">{t.quickEditTitle}</label>
                          <div className="quick-khmer-row">
                            <textarea
                              id="quick-khmer-input"
                              rows={2}
                              value={quickManualKhmer}
                              placeholder={t.quickEditPlaceholder}
                              onChange={(e) => setQuickManualKhmer(e.target.value)}
                            />
                            <button
                              id="quick-update-posters-btn"
                              type="button"
                              className="btn btn-secondary"
                              disabled={anyBusy || !quickManualKhmer.trim()}
                              onClick={handleQuickApplyKhmerAndGeneratePosters}
                            >
                              <Sparkles size={16} />
                              <span>{t.quickApplyPostersBtn}</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* STEP 3: Auto-Generated 6 Khmer Poster Style Gallery */}
              {selectedImage && (
                <PosterGallery
                  variants={activeVariants}
                  selectedPresetId={activePresetId}
                  uiLanguage={settings.uiLanguage}
                  isGenerating={isGeneratingPosters}
                  isExporting={isExporting}
                  t={t}
                  onSelectPreset={handleSelectPosterPreset}
                  onRegeneratePosters={handleRegeneratePosters}
                  onSaveIphonePhotos={handleSaveIphonePhotos}
                  onDownloadPng={() => handleDownloadFormat(selectedImage, 'png')}
                  onDownloadJpg={() => handleDownloadFormat(selectedImage, 'jpeg')}
                />
              )}

              {/* Collapsible Pro / Advanced Editor (keeps main iPhone view ultra-clean!) */}
              {selectedImage && (
                <div className="advanced-drawer">
                  <button
                    id="toggle-advanced-btn"
                    type="button"
                    className="advanced-toggle-btn"
                    aria-expanded={showAdvancedTools}
                    onClick={() => setShowAdvancedTools((prev) => !prev)}
                  >
                    <span className="advanced-toggle-label">
                      <SlidersHorizontal size={16} />
                      <span>
                        {showAdvancedTools ? t.hideAdvancedTools : t.showAdvancedTools}
                      </span>
                    </span>
                    {showAdvancedTools ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>

                  {showAdvancedTools && (
                    <div className="advanced-tools-stack">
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
                        onDownloadPng={() => handleDownloadFormat(selectedImage, 'png')}
                        onDownloadJpg={() => handleDownloadFormat(selectedImage, 'jpeg')}
                        onSaveIphonePhotos={handleSaveIphonePhotos}
                        onDownloadAllZip={handleDownloadAllZip}
                      />
                    </div>
                  )}
                </div>
              )}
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
