import { useMemo } from 'react';
import { FolderOpen, RotateCcw, Search } from 'lucide-react';
import {
  MATERIAL_CATEGORIES,
  type MaterialCategory,
  type MaterialItem,
  type Semester,
  type Subject,
} from '../types.ts';
import { MaterialCard } from '../components/MaterialCard.tsx';
import { EmptyState } from '../components/EmptyState.tsx';

export interface LibraryFilters {
  search: string;
  semesterId: number | 'all';
  subjectId: number | 'all';
  category: MaterialCategory | 'All';
  sort: 'newest' | 'oldest' | 'downloads' | 'title';
}

interface LibraryPageProps {
  semesters: Semester[];
  subjects: Subject[];
  materials: MaterialItem[];
  loading: boolean;
  filters: LibraryFilters;
  onChangeFilters: (next: LibraryFilters) => void;
  onPreview: (material: MaterialItem) => void;
  onDownload: (material: MaterialItem) => void;
  downloadingId: number | null;
}

export function LibraryPage({
  semesters,
  subjects,
  materials,
  loading,
  filters,
  onChangeFilters,
  onPreview,
  onDownload,
  downloadingId,
}: LibraryPageProps) {
  const availableSubjects = useMemo(() => {
    if (filters.semesterId === 'all') return subjects;
    return subjects.filter((s) => s.semesterId === filters.semesterId);
  }, [subjects, filters.semesterId]);

  const filteredMaterials = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = materials.filter((m) => {
      if (filters.semesterId !== 'all' && m.semesterId !== filters.semesterId) return false;
      if (filters.subjectId !== 'all' && m.subjectId !== filters.subjectId) return false;
      if (filters.category !== 'All' && m.category !== filters.category) return false;
      if (q) {
        const hay = `${m.title} ${m.description} ${m.subjectName} ${m.subjectCode} ${m.semesterName} ${m.category} ${m.academicYear}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (filters.sort) {
      case 'oldest':
        sorted.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );
        break;
      case 'downloads':
        sorted.sort((a, b) => b.downloadCount - a.downloadCount);
        break;
      case 'title':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        sorted.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
    }
    return sorted;
  }, [materials, filters]);

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.semesterId !== 'all' ||
    filters.subjectId !== 'all' ||
    filters.category !== 'All' ||
    filters.sort !== 'newest';

  const resetFilters = () =>
    onChangeFilters({
      search: '',
      semesterId: 'all',
      subjectId: 'all',
      category: 'All',
      sort: 'newest',
    });

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#142C52] dark:text-white">
          Study Materials Library
        </h1>
        <p className="mt-2 text-sm text-[#52627A] sm:text-base dark:text-[#9FB0C8]">
          Browse and search notes, question papers, assignments, practical records, and lab manuals.
        </p>
      </div>

      {/* Filters toolbar */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#13203A]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) =>
                onChangeFilters({ ...filters, search: e.target.value })
              }
              placeholder="Search title, subject, semester, or category..."
              aria-label="Search study materials"
              className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] py-2.5 pl-10 pr-4 text-sm text-[#17243A] placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by semester"
              value={filters.semesterId}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  semesterId:
                    e.target.value === 'all' ? 'all' : Number(e.target.value),
                  subjectId: 'all',
                })
              }
              className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
            >
              <option value="all">All Semesters</option>
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.semesterName}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by subject"
              value={filters.subjectId}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  subjectId:
                    e.target.value === 'all' ? 'all' : Number(e.target.value),
                })
              }
              className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
            >
              <option value="all">All Subjects</option>
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.subjectName}
                  {sub.subjectCode ? ` (${sub.subjectCode})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort materials"
              value={filters.sort}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  sort: e.target.value as LibraryFilters['sort'],
                })
              }
              className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-2.5 text-sm text-[#17243A] dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="downloads">Most downloaded</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Category segmented buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...MATERIAL_CATEGORIES] as const).map((cat) => {
              const active = filters.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, category: cat })}
                  className={`focus-ring rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#2256A5] text-white dark:bg-[#3776D3]'
                      : 'bg-[#F7F9FC] text-[#52627A] hover:bg-slate-100 hover:text-[#17243A] dark:bg-[#0F1B33] dark:text-[#9FB0C8] dark:hover:bg-[#1B2C4D] dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
              {filteredMaterials.length}{' '}
              {filteredMaterials.length === 1 ? 'resource' : 'resources'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="focus-ring inline-flex items-center gap-1 text-xs font-medium text-[#2256A5] hover:underline dark:text-[#7BB0FF]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13203A]"
            />
          ))}
        </div>
      ) : filteredMaterials.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredMaterials.map((mat) => (
            <MaterialCard
              key={mat.id}
              material={mat}
              onPreview={onPreview}
              onDownload={onDownload}
              downloadingId={downloadingId}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FolderOpen className="h-6 w-6" />}
          title={hasActiveFilters ? 'No matching resources found' : 'No study materials yet'}
          description={
            hasActiveFilters
              ? 'Try clearing one or more filters or searching with a different keyword.'
              : 'Study materials uploaded by the college administrator will appear here.'
          }
          actionLabel={hasActiveFilters ? 'Reset filters' : undefined}
          onAction={hasActiveFilters ? resetFilters : undefined}
        />
      )}
    </div>
  );
}
