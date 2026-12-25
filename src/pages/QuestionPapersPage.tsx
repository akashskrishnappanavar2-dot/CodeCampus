import { useMemo, useState } from 'react';
import { Download, Eye, FileQuestion, RotateCcw } from 'lucide-react';
import {
  EXAM_TYPES,
  type MaterialItem,
  type Semester,
  type Subject,
} from '../types.ts';
import { formatDate, formatFileSize } from '../utils/format.ts';
import { EmptyState } from '../components/EmptyState.tsx';

interface QuestionPapersPageProps {
  semesters: Semester[];
  subjects: Subject[];
  materials: MaterialItem[];
  loading: boolean;
  onPreview: (material: MaterialItem) => void;
  onDownload: (material: MaterialItem) => void;
  downloadingId: number | null;
}

export function QuestionPapersPage({
  semesters,
  subjects,
  materials,
  loading,
  onPreview,
  onDownload,
  downloadingId,
}: QuestionPapersPageProps) {
  const [semesterId, setSemesterId] = useState<number | 'all'>('all');
  const [subjectId, setSubjectId] = useState<number | 'all'>('all');
  const [academicYear, setAcademicYear] = useState<string>('All');
  const [examType, setExamType] = useState<string>('All');

  const papers = useMemo(
    () => materials.filter((m) => m.category === 'Question Paper'),
    [materials],
  );

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const p of papers) {
      if (p.academicYear.trim()) set.add(p.academicYear.trim());
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [papers]);

  const availableSubjects = useMemo(() => {
    if (semesterId === 'all') return subjects;
    return subjects.filter((s) => s.semesterId === semesterId);
  }, [subjects, semesterId]);

  const filtered = useMemo(() => {
    return papers.filter((p) => {
      if (semesterId !== 'all' && p.semesterId !== semesterId) return false;
      if (subjectId !== 'all' && p.subjectId !== subjectId) return false;
      if (academicYear !== 'All' && p.academicYear !== academicYear) return false;
      if (examType !== 'All' && p.examType !== examType) return false;
      return true;
    });
  }, [papers, semesterId, subjectId, academicYear, examType]);

  const hasFilters =
    semesterId !== 'all' ||
    subjectId !== 'all' ||
    academicYear !== 'All' ||
    examType !== 'All';

  const reset = () => {
    setSemesterId('all');
    setSubjectId('all');
    setAcademicYear('All');
    setExamType('All');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#142C52] dark:text-white">
          Previous Question Papers
        </h1>
        <p className="mt-2 text-sm text-[#52627A] sm:text-base dark:text-[#9FB0C8]">
          Organized archive of examination papers by semester, subject, academic year, and exam type.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-[#13203A]">
        <select
          aria-label="Filter by semester"
          value={semesterId}
          onChange={(e) => {
            setSemesterId(e.target.value === 'all' ? 'all' : Number(e.target.value));
            setSubjectId('all');
          }}
          className="focus-ring rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
        >
          <option value="all">All Semesters</option>
          {semesters.map((s) => (
            <option key={s.id} value={s.id}>
              {s.semesterName}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by subject"
          value={subjectId}
          onChange={(e) =>
            setSubjectId(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="focus-ring rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
        >
          <option value="all">All Subjects</option>
          {availableSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.subjectName}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by academic year"
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
          className="focus-ring rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
        >
          <option value="All">All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by examination type"
          value={examType}
          onChange={(e) => setExamType(e.target.value)}
          className="focus-ring rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
        >
          <option value="All">All Exam Types</option>
          {EXAM_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <div className="flex items-center justify-between gap-2 px-1">
          <span className="font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
            {filtered.length} {filtered.length === 1 ? 'paper' : 'papers'}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={reset}
              className="focus-ring inline-flex items-center gap-1 text-xs font-medium text-[#2256A5] hover:underline dark:text-[#7BB0FF]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Table / List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13203A]"
            />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13203A]">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-[#52627A] dark:border-slate-800 dark:text-[#9FB0C8]">
                <th className="px-5 py-3.5">Question Paper</th>
                <th className="px-5 py-3.5">Semester &amp; Subject</th>
                <th className="px-5 py-3.5">Year</th>
                <th className="px-5 py-3.5">Exam Type</th>
                <th className="px-5 py-3.5 text-right">Size</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((paper) => (
                <tr
                  key={paper.id}
                  className="transition-colors hover:bg-[#F7F9FC] dark:hover:bg-[#1B2C4D]/40"
                >
                  <td className="px-5 py-4">
                    <p className="font-medium text-[#17243A] dark:text-white">
                      {paper.title}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                      Uploaded {formatDate(paper.createdAt)} · {paper.downloadCount}{' '}
                      downloads
                    </p>
                  </td>
                  <td className="px-5 py-4 text-[#52627A] dark:text-[#9FB0C8]">
                    <p className="text-[#17243A] dark:text-[#EDF2F9]">
                      {paper.subjectName}
                    </p>
                    <p className="text-xs">{paper.semesterName}</p>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs tabular-nums text-[#17243A] dark:text-[#EDF2F9]">
                    {paper.academicYear || '—'}
                  </td>
                  <td className="px-5 py-4 text-xs text-[#52627A] dark:text-[#9FB0C8]">
                    {paper.examType || '—'}
                  </td>
                  <td className="px-5 py-4 text-right font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                    {formatFileSize(paper.fileSize)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onPreview(paper)}
                        className="focus-ring inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#17243A] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9] dark:hover:bg-[#1B2C4D]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownload(paper)}
                        disabled={downloadingId === paper.id}
                        className="focus-ring inline-flex items-center gap-1 rounded-lg bg-[#2256A5] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B478A] disabled:opacity-60 dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {downloadingId === paper.id ? 'Saving...' : 'Download'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={<FileQuestion className="h-6 w-6" />}
          title={hasFilters ? 'No question papers match those filters' : 'No question papers uploaded yet'}
          description={
            hasFilters
              ? 'Reset the filters above to browse all available papers.'
              : 'Previous examination papers uploaded by the administrator will be organized here by year and exam type.'
          }
          actionLabel={hasFilters ? 'Reset filters' : undefined}
          onAction={hasFilters ? reset : undefined}
        />
      )}
    </div>
  );
}
