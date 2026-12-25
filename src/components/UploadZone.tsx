import { useRef, useState } from 'react';
import { ImagePlus, Loader2, ShieldCheck } from 'lucide-react';
import type { UITranslations } from '../i18n/translations';

interface UploadZoneProps {
  t: UITranslations;
  isLoading: boolean;
  loadProgress: { current: number; total: number } | null;
  onFilesSelected: (files: File[]) => void;
  compact?: boolean;
}

/**
 * Single unified upload button for iPhone Photo Library & Files/Browser.
 * Supports picking 1 image or multiple images in one tap.
 */
export function UploadZone({
  t,
  isLoading,
  loadProgress,
  onFilesSelected,
  compact = false,
}: UploadZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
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
      aria-label={t.uploadUnifiedBtn}
    >
      {/* Single native file input: on iPhone Safari this shows Photo Library, Take Photo, and Choose Files (Browse) */}
      <input
        ref={fileInputRef}
        id="upload-single-input"
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp,image/*"
        multiple
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="upload-actions upload-actions--single">
        <button
          id="upload-single-btn"
          type="button"
          className="btn btn-primary btn-hero-upload"
          disabled={isLoading}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus size={20} />
          <span>{t.uploadUnifiedBtn}</span>
        </button>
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
