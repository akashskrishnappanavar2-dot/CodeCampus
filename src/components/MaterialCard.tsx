import { Download, Eye, FileText } from 'lucide-react';
import type { MaterialItem } from '../types.ts';
import { formatDate, formatFileSize } from '../utils/format.ts';

interface MaterialCardProps {
  material: MaterialItem;
  onPreview: (material: MaterialItem) => void;
  onDownload: (material: MaterialItem) => void;
  downloadingId?: number | null;
}

export function MaterialCard({
  material,
  onPreview,
  onDownload,
  downloadingId,
}: MaterialCardProps) {
  const isDownloading = downloadingId === material.id;

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#2256A5]/40 dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40">
      <div>
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2256A5]/8 text-[#2256A5] dark:bg-[#3776D3]/15 dark:text-[#7BB0FF]">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-semibold leading-snug text-[#17243A] dark:text-white">
              {material.title}
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52627A] dark:text-[#9FB0C8]">
              <span>{material.subjectName}</span>
              <span aria-hidden="true">·</span>
              <span>{material.semesterName}</span>
              <span aria-hidden="true">·</span>
              <span>{material.category}</span>
            </p>
          </div>
        </div>

        {material.description && (
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
            {material.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-slate-100 pt-3 font-mono text-xs tabular-nums text-[#52627A] dark:border-slate-800 dark:text-[#9FB0C8]">
          <span>{formatDate(material.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <span>{formatFileSize(material.fileSize)}</span>
          {material.academicYear && (
            <>
              <span aria-hidden="true">·</span>
              <span>{material.academicYear}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>
            {material.downloadCount}{' '}
            {material.downloadCount === 1 ? 'download' : 'downloads'}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onPreview(material)}
          className="focus-ring inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2 text-xs font-medium text-[#17243A] transition-colors hover:border-slate-300 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9] dark:hover:bg-[#1B2C4D]"
        >
          <Eye className="h-3.5 w-3.5" />
          Preview
        </button>
        <button
          type="button"
          onClick={() => onDownload(material)}
          disabled={isDownloading}
          className="focus-ring inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#2256A5] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1B478A] disabled:opacity-60 whitespace-nowrap dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
        >
          <Download className="h-3.5 w-3.5" />
          {isDownloading ? 'Saving...' : 'Download'}
        </button>
      </div>
    </article>
  );
}
