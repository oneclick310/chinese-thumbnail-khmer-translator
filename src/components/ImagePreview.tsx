import { useRef, useState } from 'react';
import {
  Database,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Shield,
} from 'lucide-react';
import type { BoundingBox, ProjectImage } from '../types';
import type { UITranslations } from '../i18n/translations';
import { estimateDataUrlBytes, formatBytes } from '../utils/imageLoader';

export type PreviewLayer = 'original' | 'cleaned' | 'final';

interface ImagePreviewProps {
  image: ProjectImage | null;
  selectedRegionId: string | null;
  previewLayer: PreviewLayer;
  t: UITranslations;
  onChangePreviewLayer: (layer: PreviewLayer) => void;
  onSelectRegion: (regionId: string) => void;
  onUpdateRegionBox: (regionId: string, box: BoundingBox) => void;
}

interface DragState {
  regionId: string;
  mode: 'move' | 'resize';
  startClientX: number;
  startClientY: number;
  startBox: BoundingBox;
  containerWidth: number;
  containerHeight: number;
}

export function ImagePreview({
  image,
  selectedRegionId,
  previewLayer,
  t,
  onChangePreviewLayer,
  onSelectRegion,
  onUpdateRegionBox,
}: ImagePreviewProps) {
  const [actualSize, setActualSize] = useState(false);
  const [showBoxes, setShowBoxes] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  if (!image) {
    return (
      <section className="preview-panel preview-panel--empty" aria-label="Image preview">
        <div className="empty-state">
          <div className="empty-icon">
            <ImageIcon size={36} />
          </div>
          <h2>{t.emptyPreviewTitle}</h2>
          <p>{t.emptyPreviewDesc}</p>
          <div className="iphone-tip-box">
            <Shield size={16} />
            <span>{t.iphoneSafeNotice}</span>
          </div>
        </div>
      </section>
    );
  }

  const wasScaled =
    image.workingWidth < image.originalWidth || image.workingHeight < image.originalHeight;
  const approxSize = formatBytes(estimateDataUrlBytes(image.originalDataUrl));

  const displayedSrc =
    previewLayer === 'final' && image.finalDataUrl
      ? image.finalDataUrl
      : previewLayer === 'cleaned' && image.cleanedDataUrl
        ? image.cleanedDataUrl
        : image.originalDataUrl;

  const canOverlayBoxes =
    showBoxes &&
    image.regions.length > 0 &&
    previewLayer !== 'final';

  const startDrag = (
    e: React.PointerEvent,
    regionId: string,
    mode: 'move' | 'resize',
    startBox: BoundingBox
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const wrapEl = wrapRef.current;
    if (!wrapEl) return;
    const rect = wrapEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    onSelectRegion(regionId);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    dragRef.current = {
      regionId,
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startBox: { ...startBox },
      containerWidth: rect.width,
      containerHeight: rect.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    e.preventDefault();

    const dxPx = ((e.clientX - drag.startClientX) / drag.containerWidth) * image.workingWidth;
    const dyPx = ((e.clientY - drag.startClientY) / drag.containerHeight) * image.workingHeight;

    if (drag.mode === 'move') {
      const nextX = Math.max(
        0,
        Math.min(image.workingWidth - drag.startBox.width, Math.round(drag.startBox.x + dxPx))
      );
      const nextY = Math.max(
        0,
        Math.min(image.workingHeight - drag.startBox.height, Math.round(drag.startBox.y + dyPx))
      );
      onUpdateRegionBox(drag.regionId, {
        ...drag.startBox,
        x: nextX,
        y: nextY,
      });
    } else {
      const minW = 36;
      const minH = 24;
      const nextW = Math.max(
        minW,
        Math.min(image.workingWidth - drag.startBox.x, Math.round(drag.startBox.width + dxPx))
      );
      const nextH = Math.max(
        minH,
        Math.min(image.workingHeight - drag.startBox.y, Math.round(drag.startBox.height + dyPx))
      );
      onUpdateRegionBox(drag.regionId, {
        ...drag.startBox,
        width: nextW,
        height: nextH,
      });
    }
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <section className="preview-panel" aria-label="Image preview">
      <div className="preview-toolbar">
        <div className="preview-title-block">
          <h2 className="preview-filename" title={image.fileName}>
            {image.fileName}
          </h2>
          <div className="meta-badges">
            <span className="meta-badge">
              {t.originalSize}: {image.originalWidth}×{image.originalHeight}
            </span>
            <span className="meta-badge">
              {t.workingSize}: {image.workingWidth}×{image.workingHeight} ({approxSize})
            </span>
            <span className={`meta-badge ${wasScaled ? 'meta-badge--warn' : 'meta-badge--ok'}`}>
              {wasScaled ? t.scaledForSafety : t.fullResolution}
            </span>
            <span className="meta-badge meta-badge--brand">
              <Database size={12} />
              <span>{t.savedLocallyBadge}</span>
            </span>
          </div>
        </div>

        <div className="preview-toolbar-actions">
          {(image.cleanedDataUrl || image.finalDataUrl) && (
            <div className="segmented-control" role="tablist" aria-label="Compare image layers">
              <button
                id="view-original-tab"
                type="button"
                role="tab"
                aria-selected={previewLayer === 'original'}
                className={`segmented-btn ${previewLayer === 'original' ? 'segmented-btn--active' : ''}`}
                onClick={() => onChangePreviewLayer('original')}
              >
                {t.viewOriginal}
              </button>
              {image.cleanedDataUrl && (
                <button
                  id="view-cleaned-tab"
                  type="button"
                  role="tab"
                  aria-selected={previewLayer === 'cleaned'}
                  className={`segmented-btn ${previewLayer === 'cleaned' ? 'segmented-btn--active' : ''}`}
                  onClick={() => onChangePreviewLayer('cleaned')}
                >
                  {t.viewCleaned}
                </button>
              )}
              {image.finalDataUrl && (
                <button
                  id="view-final-tab"
                  type="button"
                  role="tab"
                  aria-selected={previewLayer === 'final'}
                  className={`segmented-btn ${previewLayer === 'final' ? 'segmented-btn--active' : ''}`}
                  onClick={() => onChangePreviewLayer('final')}
                >
                  {t.viewFinal}
                </button>
              )}
            </div>
          )}

          {image.regions.length > 0 && (
            <button
              id="toggle-ocr-boxes-btn"
              type="button"
              className="icon-btn"
              onClick={() => setShowBoxes((prev) => !prev)}
            >
              {showBoxes ? <EyeOff size={15} /> : <Eye size={15} />}
              <span>{showBoxes ? t.hideBoxes : t.showBoxes}</span>
            </button>
          )}

          <button
            id="preview-zoom-toggle"
            type="button"
            className="icon-btn"
            onClick={() => setActualSize((prev) => !prev)}
          >
            {actualSize ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            <span>{actualSize ? t.fitScreen : t.actualSize}</span>
          </button>
        </div>
      </div>

      <div className={`preview-stage ${actualSize ? 'preview-stage--scroll' : ''}`}>
        <div ref={wrapRef} className="preview-canvas-wrap">
          <img
            src={displayedSrc}
            alt={image.fileName}
            draggable={false}
            className={
              actualSize ? 'preview-img preview-img--actual' : 'preview-img preview-img--fit'
            }
          />

          {canOverlayBoxes && (
            <div className="bbox-overlay" aria-label="Interactive text region boxes">
              {image.regions.map((region, idx) => {
                const leftPct = (region.box.x / image.workingWidth) * 100;
                const topPct = (region.box.y / image.workingHeight) * 100;
                const widthPct = (region.box.width / image.workingWidth) * 100;
                const heightPct = (region.box.height / image.workingHeight) * 100;
                const isSelected = region.id === selectedRegionId;

                return (
                  <div
                    key={region.id}
                    role="button"
                    tabIndex={0}
                    className={`bbox-rect bbox-rect--draggable ${
                      isSelected ? 'bbox-rect--selected' : ''
                    } ${!region.enabled ? 'bbox-rect--disabled' : ''}`}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                    }}
                    title={`${region.chineseText} → ${region.khmerText}`}
                    onPointerDown={(e) => startDrag(e, region.id, 'move', region.box)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectRegion(region.id);
                      }
                    }}
                  >
                    <span className="bbox-tag">#{idx + 1}</span>
                    {isSelected && (
                      <span
                        className="bbox-resize-handle"
                        title="Resize text box"
                        onPointerDown={(e) => startDrag(e, region.id, 'resize', region.box)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
