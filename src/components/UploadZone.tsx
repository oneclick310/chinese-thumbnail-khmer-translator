import { useRef, useState } from 'react';
import { ImagePlus, Images, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import type { UITranslations } from '../i18n/translations';

interface UploadZoneProps {
  t: UITranslations;
  isLoading: boolean;
  loadProgress: { current: number; total: number } | null;
  onFilesSelected: (files: File[]) => void;
  onLoadSample?: () => void;
  compact?: boolean;
}

export function UploadZone({
  t,
  isLoading,
  loadProgress,
  onFilesSelected,
  onLoadSample,
  compact = false,
}: UploadZoneProps) {
  const singleInputRef = useRef<HTMLInputElement>(null);
  const multiInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (fileList && fileList.length > 0) {
      onFilesSelected(Array.from(fileList));
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isLoading) return;
    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) {
      onFilesSelected(droppedFiles);
    }
  };

  return (
    <section
      className={`upload-zone ${compact ? 'upload-zone--compact' : ''} ${
        isDragging ? 'upload-zone--dragging' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label="Upload images"
    >
      {/* Hidden native inputs: compatible with iPhone Photos Library & Apple Files app */}
      <input
        ref={singleInputRef}
        id="upload-single-input"
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />
      <input
        ref={multiInputRef}
        id="upload-multiple-input"
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        multiple
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="upload-actions">
        <button
          id="upload-single-btn"
          type="button"
          className="btn btn-primary"
          disabled={isLoading}
          onClick={() => singleInputRef.current?.click()}
        >
          <ImagePlus size={18} />
          <span>{t.uploadSingle}</span>
        </button>

        <button
          id="upload-multiple-btn"
          type="button"
          className="btn btn-secondary"
          disabled={isLoading}
          onClick={() => multiInputRef.current?.click()}
        >
          <Images size={18} />
          <span>{t.uploadMultiple}</span>
        </button>

        {onLoadSample && !compact && (
          <button
            id="load-sample-drama-btn"
            type="button"
            className="btn btn-secondary"
            disabled={isLoading}
            onClick={onLoadSample}
          >
            <Sparkles size={17} />
            <span>{t.trySampleBtn}</span>
          </button>
        )}
      </div>

      {isLoading && loadProgress ? (
        <div className="upload-progress" role="status" aria-live="polite">
          <div className="upload-progress-row">
            <Loader2 size={16} className="spin" />
            <span>{t.loadingBatch(loadProgress.current, loadProgress.total)}</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.round((loadProgress.current / Math.max(1, loadProgress.total)) * 100)}%`,
              }}
            />
          </div>
        </div>
      ) : (
        !compact && (
          <div className="upload-meta">
            <p className="upload-hint">{t.dropHint}</p>
            <p className="upload-formats">
              <ShieldCheck size={14} />
              <span>{t.supportedFormats}</span>
            </p>
          </div>
        )
      )}
    </section>
  );
}
