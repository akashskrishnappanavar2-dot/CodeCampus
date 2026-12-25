import { useEffect, useState } from 'react';
import { Download, Loader2, X, AlertCircle } from 'lucide-react';
import type { MaterialItem } from '../types.ts';
import { fetchMaterialPdfBlob } from '../services/api.ts';
import { formatDate, formatFileSize } from '../utils/format.ts';

interface PdfPreviewModalProps {
  material: MaterialItem | null;
  onClose: () => void;
  onDownload: (material: MaterialItem) => void;
}

export function PdfPreviewModal({
  material,
  onClose,
  onDownload,
}: PdfPreviewModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!material) return;
    let active = true;
    let createdUrl: string | null = null;

    setLoading(true);
    setError(null);
    setBlobUrl(null);

    fetchMaterialPdfBlob(material.id, 'preview')
      .then(({ blob }) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to preview PDF.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [material]);

  useEffect(() => {
    if (!material) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [material, onClose]);

  if (!material) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/70 p-3 backdrop-blur-sm sm:p-6"
    >
      <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0F1B33]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2
              id="pdf-preview-title"
              className="font-display truncate text-lg font-semibold text-[#17243A] dark:text-white"
            >
              {material.title}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52627A] dark:text-[#9FB0C8]">
              <span>{material.subjectName}</span>
              <span aria-hidden="true">·</span>
              <span>{material.semesterName}</span>
              <span aria-hidden="true">·</span>
              <span>{material.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatFileSize(material.fileSize)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDate(material.createdAt)}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onDownload(material)}
              className="focus-ring inline-flex items-center gap-1.5 rounded-lg bg-[#2256A5] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1B478A] whitespace-nowrap dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-slate-100 dark:bg-[#0B1220]">
          {loading && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-[#52627A] dark:text-[#9FB0C8]">
              <Loader2 className="h-6 w-6 animate-spin text-[#2256A5] dark:text-[#6EA3FF]" />
              Loading PDF preview...
            </div>
          )}

          {!loading && error && (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
              <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
              <p className="font-display text-base font-semibold text-[#17243A] dark:text-white">
                Preview unavailable
              </p>
              <p className="max-w-md text-sm text-[#52627A] dark:text-[#9FB0C8]">{error}</p>
            </div>
          )}

          {!loading && !error && blobUrl && (
            <iframe
              src={blobUrl}
              title={`Preview of ${material.title}`}
              className="h-full w-full border-0"
            />
          )}
        </div>
      </div>
    </div>
  );
}
