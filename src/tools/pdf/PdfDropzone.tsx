import { UploadCloud } from 'lucide-react';
import { useId, useState } from 'react';
import { MobileUploadButton } from '../../components/MobileUpload/MobileUploadButton';

interface PdfDropzoneProps {
  accept?: string;
  multiple?: boolean;
  label?: string;
  hint?: string;
  disabled?: boolean;
  enableMobileUpload?: boolean;
  mobileToolLabel?: string;
  onFilesSelected: (files: File[]) => void;
  /** Optional explicit source callback ('direct' for computer upload/drop, 'qr' for mobile QR transfer). */
  onFilesSelectedWithSource?: (files: File[], uploadSource: 'direct' | 'qr') => void;
}

export function PdfDropzone({
  accept = 'application/pdf,.pdf',
  multiple = false,
  label = 'Select PDF file',
  hint = 'Drag and drop here, or click to browse from your device. Zero uploads to any server.',
  disabled = false,
  enableMobileUpload = true,
  mobileToolLabel,
  onFilesSelected,
  onFilesSelectedWithSource,
}: PdfDropzoneProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFilesSelectedWithSource?.(files, 'direct');
    onFilesSelected(files);
  };

  const handleQrFiles = (files: File[]) => {
    onFilesSelectedWithSource?.(files, 'qr');
    onFilesSelected(files);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) handleFiles(e.dataTransfer.files);
        }}
        className={`relative rounded-xl border-2 border-dashed px-4 py-7 sm:px-6 sm:py-10 text-center transition-colors ${
          dragging
            ? 'border-accent-blue bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
            : 'border-slate-300 bg-slate-50/70 hover:border-navy-400 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-slate-500'
        } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
        />
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900/5 text-navy-900 dark:bg-slate-800 dark:text-blue-300">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="mt-4 font-display text-base font-semibold text-navy-900 dark:text-white">
          {label}
        </p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {hint}
        </p>
        <div className="mt-5">
          <label
            htmlFor={inputId}
            className="inline-flex min-h-[44px] w-full sm:w-auto cursor-pointer items-center justify-center rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Choose {multiple ? 'Files' : 'File'}
          </label>
        </div>
      </div>

      {enableMobileUpload && (
        <MobileUploadButton
          accept={accept}
          multiple={multiple}
          toolLabel={mobileToolLabel || label}
          disabled={disabled}
          onFilesReceived={handleQrFiles}
        />
      )}
    </div>
  );
}
