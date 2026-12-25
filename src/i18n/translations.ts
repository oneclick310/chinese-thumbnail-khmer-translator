import type { KhmerFontFamily, UILanguage } from '../types';

export const KHMER_FONTS: {
  family: KhmerFontFamily;
  labelKm: string;
  labelEn: string;
  sample: string;
}[] = [
  {
    family: 'KhmerPosterMoul',
    labelKm: 'មូល Poster 3D (ពុម្ពក្នុងគម្រោង • ដូចរូបគំរូ)',
    labelEn: 'KhmerPosterMoul (Bundled Reference Font)',
    sample: 'អ្នកដឹកជញ្ជូនអាហារ បេសកកម្មត្រូវតែសម្រេច',
  },
  {
    family: 'Kantumruy Pro',
    labelKm: 'កន្ទុម្រុយ ប្រូ (ទំនើប)',
    labelEn: 'Kantumruy Pro (Modern)',
    sample: 'អគ្គនាយកផ្តាច់ការ ស្នេហ៍ផ្អែមល្ហែម',
  },
  {
    family: 'Moul',
    labelKm: 'មូល (ចំណងជើងភាពយន្ត)',
    labelEn: 'Moul (Cinema Title)',
    sample: 'រឿងភាគចិន ពេញនិយម',
  },
  {
    family: 'Koulen',
    labelKm: 'គូលែន (ធំច្បាស់)',
    labelEn: 'Koulen (Bold Poster)',
    sample: 'ភាគបញ្ចប់ ពេញមួយរឿង',
  },
  {
    family: 'Bayon',
    labelKm: 'បាយ័ន (ទាក់ទាញ)',
    labelEn: 'Bayon (Display)',
    sample: 'វិលត្រឡប់មកសងសឹក',
  },
  {
    family: 'Dangrek',
    labelKm: 'ដងរែក (រឹងមាំ)',
    labelEn: 'Dangrek (Strong)',
    sample: 'ស្នេហាឆ្លងភព បុរាណ',
  },
  {
    family: 'Battambang',
    labelKm: 'បាត់ដំបង (ស្រួលអាន)',
    labelEn: 'Battambang (Readable)',
    sample: 'ភាគទី ០១ ដល់ ២៤',
  },
  {
    family: 'Noto Sans Khmer',
    labelKm: 'ណូតូ ខ្មែរ (ស្អាត)',
    labelEn: 'Noto Sans Khmer (Clean)',
    sample: 'បកប្រែដោយឥតគិតថ្លៃ',
  },
  {
    family: 'Suwannaphum',
    labelKm: 'សុវណ្ណភូមិ (បុរាណ)',
    labelEn: 'Suwannaphum (Drama Serif)',
    sample: 'កំពូលអ្នកប្រយុទ្ធទេព',
  },
];

export interface UITranslations {
  appName: string;
  appTagline: string;
  toggleThemeDark: string;
  toggleThemeLight: string;
  toggleLang: string;
  settings: string;
  uploadSingle: string;
  uploadMultiple: string;
  uploadUnifiedBtn: string;
  trySampleBtn: string;
  convertCnToKhBtn: string;
  convertingNowBtn: string;
  convertStepOcr: string;
  convertStepTranslate: string;
  convertStepRemove: string;
  convertStepPosters: string;
  posterGalleryTitle: string;
  posterGallerySubtitle: string;
  generatingPostersNow: string;
  refreshPostersBtn: string;
  quickEditTitle: string;
  quickEditPlaceholder: string;
  quickApplyPostersBtn: string;
  showAdvancedTools: string;
  hideAdvancedTools: string;
  dropHint: string;
  supportedFormats: string;
  loadingBatch: (current: number, total: number) => string;
  queueTitle: (count: number) => string;
  clearAll: string;
  confirmClearAll: string;
  deleteImage: string;
  emptyPreviewTitle: string;
  emptyPreviewDesc: string;
  originalSize: string;
  workingSize: string;
  scaledForSafety: string;
  fullResolution: string;
  fitScreen: string;
  actualSize: string;
  showBoxes: string;
  hideBoxes: string;
  statusLabels: {
    idle: string;
    ocr: string;
    translating: string;
    inpainting: string;
    rendered: string;
    error: string;
  };
  savedLocallyBadge: string;
  iphoneSafeNotice: string;
  errorUnsupported: (name: string) => string;
  errorDecode: (name: string) => string;
  errorOcrFailed: string;
  noChineseFoundNotice: string;
  // Step 3 OCR & Translation panel
  ocrPanelTitle: string;
  detectedCount: (count: number) => string;
  detectAndTranslateBtn: string;
  scanningNow: string;
  retranslateAllBtn: string;
  addManualBoxBtn: string;
  ocrEmptyHint: string;
  ocrFirstTimeNotice: string;
  ocrProgressLoading: string;
  ocrProgressRecognizing: string;
  ocrProgressTranslating: (current: number, total: number) => string;
  chineseOriginalLabel: string;
  khmerTranslationLabel: string;
  chinesePlaceholder: string;
  khmerPlaceholder: string;
  retranslateSingle: string;
  deleteRegion: string;
  sourceGlossary: string;
  sourceOnlineFree: string;
  sourceOfflineFallback: string;
  sourceManual: string;
  step3CompleteTitle: string;
  step3CompleteDesc: string;
  // Step 4 Text removal & inpainting
  inpaintPanelTitle: string;
  enabledRegionsCount: (count: number) => string;
  inpaintPaddingLabel: string;
  inpaintPaddingHint: string;
  removeChineseTextBtn: string;
  removingTextNow: string;
  resetCleanedBtn: string;
  inpaintSafetyNote: string;
  viewOriginal: string;
  viewCleaned: string;
  viewFinal: string;
  errorInpaintFailed: string;
  step4CompleteTitle: string;
  step4CompleteDesc: string;
  // Step 5 Khmer typography & aspect ratio
  typoPanelTitle: string;
  dragHintBadge: string;
  applyKhmerTextBtn: string;
  renderingKhmerNow: string;
  applyStyleAllBtn: string;
  resetPosBtn: string;
  khmerFontLabel: string;
  fontSizeLabel: string;
  autoFitTag: string;
  autoFitLabel: string;
  textColorLabel: string;
  outlineLabel: string;
  shadowLabel: string;
  alignAndBackdropLabel: string;
  backdropPillLabel: string;
  aspectRatioLabel: string;
  aspectOriginal: string;
  aspectCustom: string;
  customWidthLabel: string;
  customHeightLabel: string;
  errorRenderFailed: string;
  step5CompleteTitle: string;
  step5CompleteDesc: string;
  // Step 6 Batch & Export
  batchExportTitle: string;
  readyToExportCount: (ready: number, total: number) => string;
  batchTranslateBtn: (count: number) => string;
  stopBatchBtn: string;
  batchProgressText: (current: number, total: number, fileName: string) => string;
  batchCompletedNotice: (done: number, total: number) => string;
  downloadPngBtn: string;
  downloadJpgBtn: string;
  saveIphonePhotosBtn: string;
  downloadAllZipBtn: (count: number) => string;
  zippingProgress: (current: number, total: number) => string;
  downloadSingleItem: string;
  iphoneExportInstructions: string;
  exportSuccessNotice: string;
  errorExportFailed: string;
  // Settings modal
  settingsTitle: string;
  close: string;
  ocrLangLabel: string;
  ocrLangSim: string;
  ocrLangTra: string;
  ocrLangBoth: string;
  translationModeLabel: string;
  translationModeAuto: string;
  translationModeOffline: string;
  inpaintMethodLabel: string;
  inpaintDiffusion: string;
  inpaintPatchBlur: string;
  inpaintSolidSample: string;
  maxResLabel: string;
  maxResHint: string;
  defaultFontLabel: string;
  exportFormatLabel: string;
  exportQualityLabel: string;
  storageTitle: string;
  storageUsed: (count: number, size: string) => string;
  clearStorageBtn: string;
}

export const UI_TEXT: Record<UILanguage, UITranslations> = {
  km: {
    appName: 'Chinese Thumbnail Khmer Translator',
    appTagline: 'បកប្រែរូបភាពរឿងចិនជាភាសាខ្មែរ • ឥតគិតថ្លៃ ១០០%',
    toggleThemeDark: 'ងងឹត',
    toggleThemeLight: 'ភ្លឺ',
    toggleLang: 'EN',
    settings: 'ការកំណត់',
    uploadSingle: 'បញ្ចូលរូប ១ សន្លឹក',
    uploadMultiple: 'បញ្ចូលច្រើនរូប (Batch)',
    uploadUnifiedBtn: 'ជ្រើសរូបភាពពី Photo ឬ Browser',
    trySampleBtn: 'សាកល្បងរូបគំរូរឿងចិន',
    convertCnToKhBtn: 'បម្លែងអក្សរចិន → ភាសាខ្មែរ',
    convertingNowBtn: 'កំពុងបម្លែង & បង្កើត Poster ខ្មែរ...',
    convertStepOcr: 'ជំហាន ១/៤ • កំពុងស្កេនអក្សរចិនលើរូបភាព...',
    convertStepTranslate: 'ជំហាន ២/៤ • កំពុងបកប្រែអក្សរចិន → ភាសាខ្មែរ...',
    convertStepRemove: 'ជំហាន ៣/៤ • កំពុងលុបអក្សរចិន & រក្សាផ្ទៃខាងក្រោយ...',
    convertStepPosters: 'ជំហាន ៤/៤ • កំពុងបង្កើត Poster ពុម្ពអក្សរខ្មែរ ៦ ម៉ូតស្អាតៗ...',
    posterGalleryTitle: 'ជ្រើសរើសម៉ូត Poster ពុម្ពអក្សរខ្មែរ (៦ ម៉ូតស្អាតៗ)',
    posterGallerySubtitle:
      'ចុចលើម៉ូត Poster ណាដែលអ្នកពេញចិត្ត ដើម្បីបង្ហាញធំ និងរក្សាទុកចូល iPhone Photos ភ្លាមៗ!',
    generatingPostersNow: 'កំពុងគូរម៉ូត Poster ពុម្ពអក្សរខ្មែរទាំង ៦...',
    refreshPostersBtn: 'បង្កើតម៉ូតឡើងវិញ',
    quickEditTitle: 'វាយ ឬកែពាក្យខ្មែរផ្ទាល់ (សម្រាប់ Poster ទាំង ៦ ម៉ូត)',
    quickEditPlaceholder: 'ឧ. អគ្គនាយកផ្តាច់ការ ស្នេហ៍ផ្អែមល្ហែម • ភាគទី ១២',
    quickApplyPostersBtn: 'អាប់ដេត Poster ទាំង ៦ ម៉ូត',
    showAdvancedTools: 'កែសម្រួលលម្អិត (កែពាក្យ / អូសទីតាំង / 9:16 / Batch ZIP)',
    hideAdvancedTools: 'លាក់ផ្ទាំងកែសម្រួលលម្អិត',
    dropHint: 'ចុចប៊ូតុងខាងលើដើម្បីជ្រើស ១ រូប ឬច្រើនរូបពី iPhone Photo Library និង Files / Browser',
    supportedFormats: 'គាំទ្រ JPG, JPEG, PNG, WEBP • ដំណើរការផ្ទាល់លើឧបករណ៍',
    loadingBatch: (current, total) => `កំពុងផ្ទុករូបភាព ${current} / ${total}...`,
    queueTitle: (count) => `បញ្ជីរូបភាព (${count})`,
    clearAll: 'លុបទាំងអស់',
    confirmClearAll: 'តើអ្នកប្រាកដថាចង់លុបរូបភាពទាំងអស់ចេញពីឧបករណ៍មែនទេ?',
    deleteImage: 'លុបរូបនេះ',
    emptyPreviewTitle: 'មិនទាន់មានរូបភាពនៅឡើយទេ',
    emptyPreviewDesc:
      'សូមចុចប៊ូតុង «ជ្រើសរូបភាពពី Photo ឬ Browser» ខាងលើ រួចចុច «បម្លែងអក្សរចិន → ភាសាខ្មែរ» ដើម្បីបង្កើត Poster ពុម្ពអក្សរខ្មែរ ៦ ម៉ូតស្អាតៗដោយស្វ័យប្រវត្តិ!',
    originalSize: 'ទំហំដើម',
    workingSize: 'ទំហំធ្វើការ',
    scaledForSafety: 'បង្រួមសុវត្ថិភាព RAM iPhone',
    fullResolution: 'រក្សាទំហំដើម ១០០%',
    fitScreen: 'សមនឹងអេក្រង់',
    actualSize: 'ទំហំ ១០០%',
    showBoxes: 'បង្ហាញប្រអប់ OCR',
    hideBoxes: 'លាក់ប្រអប់ OCR',
    statusLabels: {
      idle: 'រួចរាល់សម្រាប់ OCR',
      ocr: 'កំពុងស្កេនអក្សរចិន...',
      translating: 'កំពុងបកប្រែ...',
      inpainting: 'កំពុងលុបអក្សរចិន...',
      rendered: 'រួចរាល់',
      error: 'មានបញ្ហា',
    },
    savedLocallyBadge: 'IndexedDB',
    iphoneSafeNotice:
      'គន្លឹះ iPhone៖ កម្មវិធីផ្ទុករូបម្តងមួយសន្លឹក និងសម្អាត RAM ស្វ័យប្រវត្តិ ដើម្បីការពារ Safari កុំឱ្យគាំងពេលបញ្ចូល ១០+ រូប។',
    errorUnsupported: (name) => `ឯកសារ «${name}» មិនគាំទ្រទេ។ សូមជ្រើស JPG, JPEG, PNG ឬ WEBP។`,
    errorDecode: (name) => `មិនអាចអានរូបភាព «${name}» បានទេ។ សូមសាកល្បងរូបផ្សេង។`,
    errorOcrFailed: 'ការស្កេន OCR ជួបបញ្ហា។ សូមពិនិត្យអ៊ីនធឺណិតសម្រាប់ការទាញយកទិន្នន័យភាសាចិនលើកដំបូង រួចសាកល្បងម្តងទៀត។',
    noChineseFoundNotice:
      'OCR រកមិនឃើញអក្សរចិនច្បាស់លាស់លើរូបនេះទេ (អាចមកពីពុម្ពអក្សរសិល្បៈពិបាកអាន)។ អ្នកអាចចុច «បន្ថែមប្រអប់ដោយដៃ» ដើម្បីវាយអក្សរចិន ឬខ្មែរផ្ទាល់បាន!',
    ocrPanelTitle: 'លទ្ធផល OCR ចិន និង ផ្ទាំងកែសម្រួលបកប្រែខ្មែរ',
    detectedCount: (count) => `${count} ប្រអប់`,
    detectAndTranslateBtn: 'ស្កេនអក្សរចិន & បកប្រែជាខ្មែរ',
    scanningNow: 'កំពុងស្កេន & បកប្រែ...',
    retranslateAllBtn: 'បកប្រែឡើងវិញទាំងអស់',
    addManualBoxBtn: 'បន្ថែមប្រអប់ដោយដៃ',
    ocrEmptyHint:
      'ចុច «ស្កេនអក្សរចិន & បកប្រែជាខ្មែរ» ដើម្បីឱ្យ AI ចាប់ទីតាំងអក្សរចិនទាំងអស់លើរូបភាព និងបកប្រែជាភាសាខ្មែរដោយស្វ័យប្រវត្តិ។',
    ocrFirstTimeNotice:
      'ចំណាំ៖ ការប្រើលើកដំបូងនឹងទាញយកទិន្នន័យភាសាចិនឥតគិតថ្លៃ (chi_sim ~15MB) មកទុកក្នុងទូរស័ព្ទម្តងគត់ — លើកក្រោយៗនឹងដំណើរការលឿន និងប្រើ Offline បាន!',
    ocrProgressLoading: 'កំពុងផ្ទុកម៉ាស៊ីន OCR ភាសាចិន (Tesseract.js)...',
    ocrProgressRecognizing: 'កំពុងស្កេនចាប់អក្សរចិនលើរូបភាព...',
    ocrProgressTranslating: (current, total) => `កំពុងបកប្រែ ចិន → ខ្មែរ (${current}/${total})...`,
    chineseOriginalLabel: 'អក្សរចិនដើម (អាចកែបានបើ OCR អានខុស)',
    khmerTranslationLabel: 'ការបកប្រែភាសាខ្មែរ (អាចកែឱ្យពីរោះធម្មជាតិ)',
    chinesePlaceholder: 'ឧ. 霸道总裁 完整版 第1集...',
    khmerPlaceholder: 'វាយ ឬកែសម្រួលអក្សរខ្មែរនៅទីនេះ...',
    retranslateSingle: 'បកប្រែប្រអប់នេះឡើងវិញ',
    deleteRegion: 'លុបប្រអប់នេះ',
    sourceGlossary: 'វចនានុក្រមរឿងចិន',
    sourceOnlineFree: 'បកប្រែឥតគិតថ្លៃ Online',
    sourceOfflineFallback: 'Offline ក្នុងម៉ាស៊ីន',
    sourceManual: 'កែដោយដៃ',
    step3CompleteTitle: 'ជំហានទី ៣ រួចរាល់ — ត្រៀមសម្រាប់ជំហានទី ៤ (លុបអក្សរចិនលើរូបភាព)',
    step3CompleteDesc:
      'អ្នកអាចកែសម្រួលអក្សរខ្មែរ ឬដោះធីកប្រអប់ណាដែលមិនចង់លុប (ឧ. ជាន់លើមុខតួអង្គ)។ នៅជំហានទី ៤ យើងនឹងបន្ថែមម៉ាស៊ីនលុបអក្សរចិន និងជួសជុលផ្ទៃខាងក្រោយ!',
    inpaintPanelTitle: 'លុបអក្សរចិន & ជួសជុលផ្ទៃខាងក្រោយ (Inpainting)',
    enabledRegionsCount: (count) => `នឹងលុប ${count} ប្រអប់`,
    inpaintPaddingLabel: 'ពង្រីកគែមលុប (Padding សម្រាប់ស្រមោលអក្សរ)',
    inpaintPaddingHint: '3px–6px ជួយលុបស្រមោល និងស៊ុមព័ទ្ធជុំវិញអក្សរចិនឱ្យស្អាត។',
    removeChineseTextBtn: 'លុបអក្សរចិនចេញពីរូបភាព',
    removingTextNow: 'កំពុងលុបអក្សរចិន & ជួសជុលផ្ទៃខាងក្រោយ...',
    resetCleanedBtn: 'ត្រឡប់ទៅរូបដើម',
    inpaintSafetyNote:
      'ប្រព័ន្ធលុបតែក្នុងប្រអប់ដែលបានធីកប៉ុណ្ណោះ — មុខតួអង្គ សក់ សម្លៀកបំពាក់ និងផ្ទៃផ្សេងទៀតត្រូវបានរក្សាដើម ១០០%។',
    viewOriginal: 'រូបដើម',
    viewCleaned: 'លុបអក្សររួច',
    viewFinal: 'រូបខ្មែររួចរាល់',
    errorInpaintFailed: 'មិនអាចលុបអក្សរចិនបានទេ។ សូមសាកល្បងម្តងទៀត។',
    step4CompleteTitle: 'ជំហានទី ៤ រួចរាល់ — ត្រៀមសម្រាប់ជំហានទី ៥ (បញ្ចូលពុម្ពអក្សរខ្មែរ)',
    step4CompleteDesc:
      'សូមចុចប្តូរ «រូបដើម / លុបអក្សររួច» ខាងលើដើម្បីប្រៀបធៀប។ នៅជំហានទី ៥ យើងនឹងបញ្ចូលអក្សរខ្មែរចូលលើរូបនេះដោយស្វ័យប្រវត្តិ (Auto-Fit, Font ខ្មែរ ៨ ម៉ូត, Outline/Shadow និងអូសដោយម្រាមដៃ)!',
    typoPanelTitle: 'រចនាពុម្ពអក្សរខ្មែរ & ទំហំរូបភាព (Typography)',
    dragHintBadge: 'អូសប្រអប់លើរូបដើម្បីផ្លាស់ទី',
    applyKhmerTextBtn: 'បញ្ចូលអក្សរខ្មែរលើរូបភាព',
    renderingKhmerNow: 'កំពុងគូរពុម្ពអក្សរខ្មែរលើរូបភាព...',
    applyStyleAllBtn: 'ប្រើម៉ូតនេះលើគ្រប់ប្រអប់',
    resetPosBtn: 'ដាក់ទីតាំងដើមវិញ',
    khmerFontLabel: 'ជ្រើសរើសពុម្ពអក្សរខ្មែរ (៨ ម៉ូត)',
    fontSizeLabel: 'ទំហំអក្សរ',
    autoFitTag: 'ស្វ័យប្រវត្តិ (Auto-Fit)',
    autoFitLabel: 'សម្រួលទំហំស្វ័យប្រវត្តិ',
    textColorLabel: 'ពណ៌អក្សរខ្មែរ',
    outlineLabel: 'ស៊ុមព័ទ្ធអក្សរ (Outline)',
    shadowLabel: 'ស្រមោលអក្សរ (Shadow)',
    alignAndBackdropLabel: 'តម្រឹមអក្សរ & ផ្ទៃស្រអាប់',
    backdropPillLabel: 'ដាក់ផ្ទៃស្រអាប់ក្រោយអក្សរ',
    aspectRatioLabel: 'ទំហំរូបភាពចុងក្រោយ (មិនទាញឱ្យខូចមុខតួអង្គ)',
    aspectOriginal: 'ទំហំដើម (Original)',
    aspectCustom: 'កំណត់ខ្លួនឯង (Custom)',
    customWidthLabel: 'ទទឹង (px)',
    customHeightLabel: 'កម្ពស់ (px)',
    errorRenderFailed: 'មិនអាចគូរពុម្ពអក្សរខ្មែរលើរូបភាពបានទេ។ សូមសាកល្បងម្តងទៀត។',
    step5CompleteTitle: 'ជំហានទី ៥ រួចរាល់ — ត្រៀមសម្រាប់ជំហានទី ៦ (Batch ១០+ រូប & Export PNG/JPG/ZIP)',
    step5CompleteDesc:
      'អ្នកអាចប្តូរមើល «រូបដើម / លុបអក្សររួច / រូបខ្មែររួចរាល់» ខាងលើ។ នៅជំហានទី ៦ យើងនឹងបន្ថែមប៊ូតុង បកប្រែច្រើនរូបម្តង (Batch Translate), ទាញយក PNG/JPG ចូល iPhone Photos និង Download All ZIP!',
    batchExportTitle: 'បកប្រែច្រើនរូបម្តង (Batch) & ទាញយករូបភាព (Export)',
    readyToExportCount: (ready, total) => `រួចរាល់ ${ready} / ${total} រូប`,
    batchTranslateBtn: (count) => `បកប្រែទាំងអស់ (${count} រូប)`,
    stopBatchBtn: 'បញ្ឈប់ Batch',
    batchProgressText: (current, total, fileName) =>
      `កំពុងដំណើរការរូបទី ${current} / ${total}: ${fileName}`,
    batchCompletedNotice: (done, total) =>
      `បញ្ចប់ការបកប្រែ Batch បាន ${done} / ${total} រូប! អ្នកអាចចុចលើរូបនីមួយៗដើម្បីកែបន្ថែម ឬចុច Download All ZIP។`,
    downloadPngBtn: 'ទាញយក PNG',
    downloadJpgBtn: 'ទាញយក JPG',
    saveIphonePhotosBtn: 'រក្សាទុកចូល iPhone Photos',
    downloadAllZipBtn: (count) => `ទាញយកទាំងអស់ ZIP (${count})`,
    zippingProgress: (current, total) => `កំពុងបង្កើត ZIP (${current}/${total})...`,
    downloadSingleItem: 'ទាញយករូបនេះ',
    iphoneExportInstructions:
      'របៀបរក្សាទុកលើ iPhone៖ ចុច «រក្សាទុកចូល iPhone Photos» → រើស «Save Image» ដើម្បីចូល Photos ភ្លាមៗ។ សម្រាប់ «ZIP» វាត្រូវបានរក្សាទុកក្នុងកម្មវិធី Files → Downloads (ចុចលើ File ZIP ដើម្បីពន្លា)។',
    exportSuccessNotice: 'បានរក្សាទុក / ទាញយករូបភាពដោយជោគជ័យ!',
    errorExportFailed: 'មិនអាចទាញយករូបភាពបានទេ។ សូមសាកល្បងម្តងទៀត។',
    settingsTitle: 'ការកំណត់កម្មវិធី',
    close: 'បិទ',
    ocrLangLabel: 'ភាសាអក្សរចិនសម្រាប់ OCR',
    ocrLangSim: 'ចិនសាមញ្ញ (Simplified — ពេញនិយមសម្រាប់រឿងចិន)',
    ocrLangTra: 'ចិនប្រពៃណី (Traditional — ហុងកុង/តៃវ៉ាន់)',
    ocrLangBoth: 'ទាំងពីរ (សាមញ្ញ + ប្រពៃណី — យឺតជាងបន្តិច)',
    translationModeLabel: 'របៀបបកប្រែ ចិន → ខ្មែរ (ឥតគិតថ្លៃ)',
    translationModeAuto: 'ស្វ័យប្រវត្តិ (វចនានុក្រមរឿងចិន + សេវាឥតគិតថ្លៃ Online)',
    translationModeOffline: 'Offline ១០០% (ប្រើតែវចនានុក្រមក្នុងម៉ាស៊ីន)',
    inpaintMethodLabel: 'វិធីសាស្ត្រលុបអក្សរចិន (Inpainting)',
    inpaintDiffusion: 'Diffusion Fill (ជួសជុលផ្ទៃខាងក្រោយធម្មជាតិ — ណែនាំ)',
    inpaintPatchBlur: 'Soft Patch Blur (ផ្ទៃព្រិលរលោង)',
    inpaintSolidSample: 'Border Color Sample (សម្រាប់ផ្ទៃពណ៌រាប)',
    maxResLabel: 'កម្រិតទំហំអតិបរមាសម្រាប់ RAM iPhone',
    maxResHint: 'ទំហំ 1600px គឺច្បាស់ល្អសម្រាប់ Thumbnail និងមានសុវត្ថិភាពខ្ពស់សម្រាប់ iPhone Safari។',
    defaultFontLabel: 'ពុម្ពអក្សរខ្មែរលំនាំដើម',
    exportFormatLabel: 'ប្រភេទឯកសារពេលទាញយក (Export)',
    exportQualityLabel: 'គុណភាពរូប JPG',
    storageTitle: 'អង្គផ្ទុកទិន្នន័យក្នុងឧបករណ៍ (IndexedDB)',
    storageUsed: (count, size) => `រក្សាទុក ${count} រូបភាព (ប្រមាណ ${size})`,
    clearStorageBtn: 'សម្អាតរូបភាពទាំងអស់',
  },
  en: {
    appName: 'Chinese Thumbnail Khmer Translator',
    appTagline: 'Translate Chinese drama thumbnails into Khmer • 100% Free',
    toggleThemeDark: 'Dark',
    toggleThemeLight: 'Light',
    toggleLang: 'ខ្មែរ',
    settings: 'Settings',
    uploadSingle: 'Upload Image',
    uploadMultiple: 'Upload Multiple Images',
    uploadUnifiedBtn: 'Choose Image from Photo or Browser',
    trySampleBtn: 'Try Sample Drama Thumbnail',
    convertCnToKhBtn: 'Convert Chinese → Khmer',
    convertingNowBtn: 'Converting & Generating 6 Khmer Posters...',
    convertStepOcr: 'Step 1/4 • Detecting Chinese text...',
    convertStepTranslate: 'Step 2/4 • Translating Chinese → Khmer...',
    convertStepRemove: 'Step 3/4 • Removing Chinese text & preserving background...',
    convertStepPosters: 'Step 4/4 • Generating 6 Khmer poster font styles...',
    posterGalleryTitle: 'Choose Your Khmer Poster Style (6 Beautiful Fonts)',
    posterGallerySubtitle:
      'Tap any poster style below to preview it full-size and save directly to iPhone Photos!',
    generatingPostersNow: 'Rendering 6 Khmer poster designs...',
    refreshPostersBtn: 'Regenerate Styles',
    quickEditTitle: 'Quick Edit Khmer Text (Updates all 6 Posters)',
    quickEditPlaceholder: 'e.g. អគ្គនាយកផ្តាច់ការ • ភាគទី ១២',
    quickApplyPostersBtn: 'Update All 6 Posters',
    showAdvancedTools: 'Advanced Editor (Edit Boxes / Drag / 9:16 / Batch ZIP)',
    hideAdvancedTools: 'Hide Advanced Editor',
    dropHint: 'Tap above to pick 1 or multiple images from iPhone Photo Library or Files / Browser',
    supportedFormats: 'Supports JPG, JPEG, PNG, WEBP • Processed locally on your device',
    loadingBatch: (current, total) => `Loading image ${current} of ${total}...`,
    queueTitle: (count) => `Image Queue (${count})`,
    clearAll: 'Clear All',
    confirmClearAll: 'Remove all saved images from local device storage?',
    deleteImage: 'Delete image',
    emptyPreviewTitle: 'No images loaded yet',
    emptyPreviewDesc:
      'Tap "Upload Image" or "Upload Multiple Images" to load Chinese drama thumbnails from iPhone Photos or Files. Images are automatically saved locally in IndexedDB.',
    originalSize: 'Original',
    workingSize: 'Working',
    scaledForSafety: 'iPhone RAM-Safe Scale',
    fullResolution: '100% Original Scale',
    fitScreen: 'Fit Screen',
    actualSize: '100% View',
    showBoxes: 'Show OCR Boxes',
    hideBoxes: 'Hide OCR Boxes',
    statusLabels: {
      idle: 'Ready for OCR',
      ocr: 'Scanning Chinese text...',
      translating: 'Translating...',
      inpainting: 'Removing Chinese text...',
      rendered: 'Completed',
      error: 'Error',
    },
    savedLocallyBadge: 'IndexedDB',
    iphoneSafeNotice:
      'iPhone Tip: Batch images are decoded sequentially with automatic canvas memory cleanup to prevent Safari crashes.',
    errorUnsupported: (name) => `File "${name}" is not supported. Please choose JPG, JPEG, PNG, or WEBP.`,
    errorDecode: (name) => `Could not decode image "${name}". Please try another file.`,
    errorOcrFailed:
      'OCR scan failed. Please ensure an internet connection is available the first time Chinese OCR data is downloaded, then try again.',
    noChineseFoundNotice:
      'No clear Chinese text was automatically detected (some stylized poster fonts are hard for OCR). Tap "Add Text Box Manually" to type Chinese or Khmer directly.',
    ocrPanelTitle: 'Chinese OCR Results & Khmer Translation Editor',
    detectedCount: (count) => `${count} regions`,
    detectAndTranslateBtn: 'Detect Chinese Text & Translate',
    scanningNow: 'Scanning & Translating...',
    retranslateAllBtn: 'Re-translate All',
    addManualBoxBtn: 'Add Text Box Manually',
    ocrEmptyHint:
      'Tap "Detect Chinese Text & Translate" to scan all Chinese regions on this thumbnail and translate them into natural Khmer automatically.',
    ocrFirstTimeNotice:
      'Note: First run downloads free Chinese OCR training data (~15MB) and caches it in your browser — subsequent runs are fast and work offline!',
    ocrProgressLoading: 'Loading Chinese OCR engine (Tesseract.js)...',
    ocrProgressRecognizing: 'Detecting & extracting Chinese text...',
    ocrProgressTranslating: (current, total) => `Translating Chinese → Khmer (${current}/${total})...`,
    chineseOriginalLabel: 'Detected Chinese (editable if OCR misread)',
    khmerTranslationLabel: 'Khmer Translation (edit for natural phrasing)',
    chinesePlaceholder: 'e.g. 霸道总裁 完整版 第1集...',
    khmerPlaceholder: 'Type or refine Khmer translation here...',
    retranslateSingle: 'Re-translate this box',
    deleteRegion: 'Delete region',
    sourceGlossary: 'Drama Glossary',
    sourceOnlineFree: 'Free Online',
    sourceOfflineFallback: 'Offline Fallback',
    sourceManual: 'Edited',
    step3CompleteTitle: 'Step 3 Ready — Next Up: Step 4 (Remove Chinese Text)',
    step3CompleteDesc:
      'Review or edit Khmer wording and uncheck any box overlapping a face. In Step 4 we will build on-device Chinese text removal & background reconstruction.',
    inpaintPanelTitle: 'Remove Chinese Text & Reconstruct Background (Inpainting)',
    enabledRegionsCount: (count) => `${count} enabled`,
    inpaintPaddingLabel: 'Edge Padding (Covers glow/drop-shadow)',
    inpaintPaddingHint: '3px–6px cleanly erases outlines and drop-shadows around Chinese titles.',
    removeChineseTextBtn: 'Remove Chinese Text',
    removingTextNow: 'Removing Chinese text & reconstructing background...',
    resetCleanedBtn: 'Reset to Original',
    inpaintSafetyNote:
      'Only pixels inside checked regions are modified — faces, hair, clothing, and surrounding composition remain 100% untouched.',
    viewOriginal: 'Original',
    viewCleaned: 'Cleaned',
    viewFinal: 'Final Khmer',
    errorInpaintFailed: 'Failed to remove Chinese text. Please try again.',
    step4CompleteTitle: 'Step 4 Ready — Next Up: Step 5 (Khmer Typography & Rendering)',
    step4CompleteDesc:
      'Use "Original / Cleaned" above to compare before and after. In Step 5 we will insert auto-fitted Khmer text with 8 fonts, outline, shadow, touch drag-and-drop, and aspect ratios!',
    typoPanelTitle: 'Khmer Typography & Output Dimensions',
    dragHintBadge: 'Drag boxes on image to reposition',
    applyKhmerTextBtn: 'Apply Khmer Text',
    renderingKhmerNow: 'Rendering Khmer typography...',
    applyStyleAllBtn: 'Apply Style to All Boxes',
    resetPosBtn: 'Reset Position',
    khmerFontLabel: 'Khmer Font Family (8 Poster Fonts)',
    fontSizeLabel: 'Font Size',
    autoFitTag: 'Auto-Fit',
    autoFitLabel: 'Auto-Fit to Box',
    textColorLabel: 'Text Color',
    outlineLabel: 'Text Outline (Stroke)',
    shadowLabel: 'Drop Shadow Blur',
    alignAndBackdropLabel: 'Alignment & Soft Backdrop',
    backdropPillLabel: 'Translucent Backdrop Pill',
    aspectRatioLabel: 'Output Aspect Ratio (Never stretches faces)',
    aspectOriginal: 'Original Size',
    aspectCustom: 'Custom',
    customWidthLabel: 'Width (px)',
    customHeightLabel: 'Height (px)',
    errorRenderFailed: 'Could not render Khmer text on the image. Please try again.',
    step5CompleteTitle: 'Step 5 Ready — Next Up: Step 6 (Batch 10+ Images & PNG/JPG/ZIP Export)',
    step5CompleteDesc:
      'Switch between "Original / Cleaned / Final Khmer" above. In Step 6 we will add Batch Translate for 10+ images, PNG/JPG export to iPhone Photos, and Download All ZIP!',
    batchExportTitle: 'Batch Processing & Export (PNG / JPG / ZIP)',
    readyToExportCount: (ready, total) => `${ready} / ${total} ready`,
    batchTranslateBtn: (count) => `Batch Translate All (${count})`,
    stopBatchBtn: 'Stop Batch',
    batchProgressText: (current, total, fileName) =>
      `Processing image ${current} / ${total}: ${fileName}`,
    batchCompletedNotice: (done, total) =>
      `Batch translation finished (${done} / ${total}). Tap any image in the queue to fine-tune or tap Download All ZIP.`,
    downloadPngBtn: 'Download PNG',
    downloadJpgBtn: 'Download JPG',
    saveIphonePhotosBtn: 'Save to iPhone Photos',
    downloadAllZipBtn: (count) => `Download All ZIP (${count})`,
    zippingProgress: (current, total) => `Creating ZIP (${current}/${total})...`,
    downloadSingleItem: 'Download this image',
    iphoneExportInstructions:
      'iPhone Save Guide: Tap "Save to iPhone Photos" → choose "Save Image" to save directly into Apple Photos. ZIP files save to Apple Files → Downloads (tap the .zip file to extract).',
    exportSuccessNotice: 'Image exported successfully!',
    errorExportFailed: 'Could not export image. Please try again.',
    settingsTitle: 'Application Settings',
    close: 'Close',
    ocrLangLabel: 'Chinese OCR Language',
    ocrLangSim: 'Simplified Chinese (Best for Mainland dramas)',
    ocrLangTra: 'Traditional Chinese (HK / Taiwan posters)',
    ocrLangBoth: 'Both Simplified + Traditional (Slightly slower)',
    translationModeLabel: 'CN → KH Translation Mode (Free)',
    translationModeAuto: 'Auto (Offline Drama Glossary + Free Online Fallback)',
    translationModeOffline: '100% Offline (Built-in Drama Glossary only)',
    inpaintMethodLabel: 'Chinese Text Removal Method (Inpainting)',
    inpaintDiffusion: 'Diffusion Fill (Natural background reconstruction — Recommended)',
    inpaintPatchBlur: 'Soft Patch Blur (Smooth backdrop)',
    inpaintSolidSample: 'Border Color Sample (Best for solid boxes)',
    maxResLabel: 'Max Working Resolution (iPhone RAM Guard)',
    maxResHint: '1600px stays sharp for thumbnails while preventing iPhone Safari out-of-memory crashes.',
    defaultFontLabel: 'Default Khmer Font',
    exportFormatLabel: 'Default Export Format',
    exportQualityLabel: 'JPG Export Quality',
    storageTitle: 'Local Device Storage (IndexedDB)',
    storageUsed: (count, size) => `${count} images stored (~${size})`,
    clearStorageBtn: 'Clear All Stored Images',
  },
};
