# Chinese Thumbnail Khmer Translator (PWA)

A **100% free, open-source, on-device PWA** that translates Chinese text inside drama thumbnails, movie posters, and video covers into natural Khmer while preserving the original composition, faces, characters, and background.

## Key Features
- **iPhone Safari & PWA Ready**: Install directly to iPhone Home Screen, pick images from Apple Photos or Files, touch drag-and-drop text boxes, and save finished thumbnails straight to iPhone Photos via Web Share API.
- **100% Free On-Device Chinese OCR (`Tesseract.js` v7)**: Detects Chinese text bounding boxes (`chi_sim`, `chi_tra`, or both) directly in the browser with no paid API keys.
- **Free 2-Layer Chinese → Khmer Translation**:
  1. Built-in offline Chinese drama & thumbnail glossary (140+ curated Cambodian viewer phrases + automatic episode pattern matching `第X集`, `全X集`, `更新至第X集`).
  2. Free public online translation fallback (`MyMemory` anonymous tier — zero API key) + manual Khmer editor.
- **On-Device Text Removal & Background Reconstruction**: HTML5 Canvas harmonic diffusion, directional patch blur, and median border color fill — modifying only checked text boxes so faces, hair, and clothing stay untouched.
- **Khmer Typography Engine (`Intl.Segmenter('km')`)**: 8 preloaded Khmer poster fonts (`Kantumruy Pro`, `Moul`, `Koulen`, `Bayon`, `Dangrek`, `Battambang`, `Noto Sans Khmer`, `Suwannaphum`), automatic font-size fitting, stroke outline, drop shadow, translucent pill backdrop, touch repositioning/resizing, and aspect ratio presets (`Original`, `9:16`, `16:9`, `1:1`, `Custom`).
- **Batch Processing (10+ Images) & Export**: Sequential RAM-safe processing for iPhone Safari, local IndexedDB persistence, PNG/JPG download, iPhone Photos share, and batch `.zip` export via `JSZip`.

## Tech Stack (100% Free & Open Source)
- React 19 + TypeScript + Vite
- Vanilla CSS (Blue, White & Dark theme + Khmer/English i18n)
- `tesseract.js`, `jszip`, `lucide-react`
- HTML5 Canvas API, IndexedDB, Service Worker + Web App Manifest

## Development Commands
```bash
npm install
npm run dev       # Local development server
npm run build     # Type-check & production build (dist/)
npm run lint      # Lint with oxlint
npm run preview   # Preview production build locally
```

## Free Deployment (GitHub Pages)
This repository includes `.github/workflows/deploy-pages.yml` and relative Vite asset paths (`base: './'`).
1. Push this project to a GitHub repository (`main` branch).
2. In GitHub → **Settings → Pages → Build and deployment**, select **GitHub Actions**.
3. Open your live free HTTPS URL in **iPhone Safari** and tap **Share → Add to Home Screen**!
