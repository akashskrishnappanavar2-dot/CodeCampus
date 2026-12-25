import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FileQuestion,
  FolderOpen,
  Search,
} from 'lucide-react';
import type {
  MaterialCategory,
  MaterialItem,
  PublicStats,
  Semester,
  Subject,
} from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { MaterialCard } from '../components/MaterialCard.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import type { RouteKey } from '../components/Navbar.tsx';

interface StudentDashboardPageProps {
  stats: PublicStats | null;
  semesters: Semester[];
  subjects: Subject[];
  materials: MaterialItem[];
  onNavigate: (route: RouteKey) => void;
  onSearchSubmit: (query: string) => void;
  onOpenSemester: (semesterId: number) => void;
  onOpenCategory: (category: MaterialCategory) => void;
  onPreview: (material: MaterialItem) => void;
  onDownload: (material: MaterialItem) => void;
  downloadingId: number | null;
}

export function StudentDashboardPage({
  stats,
  semesters,
  subjects,
  materials,
  onNavigate,
  onSearchSubmit,
  onOpenSemester,
  onOpenCategory,
  onPreview,
  onDownload,
  downloadingId,
}: StudentDashboardPageProps) {
  const { profile } = useAuth();
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    const results: string[] = [];
    const seen = new Set<string>();
    for (const m of materials) {
      if (m.title.toLowerCase().includes(trimmed) && !seen.has(m.title)) {
        seen.add(m.title);
        results.push(m.title);
      }
      if (results.length >= 5) break;
    }
    for (const s of subjects) {
      if (
        s.subjectName.toLowerCase().includes(trimmed) &&
        !seen.has(s.subjectName)
      ) {
        seen.add(s.subjectName);
        results.push(s.subjectName);
      }
      if (results.length >= 8) break;
    }
    return results;
  }, [query, materials, subjects]);

  const recentUploads = useMemo(() => materials.slice(0, 6), [materials]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    onSearchSubmit(query);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Search */}
      <section className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-9 dark:border-slate-800 dark:bg-[#13203A]">
        <p className="text-sm font-medium text-[#2256A5] dark:text-[#7BB0FF]">
          Student Dashboard
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#142C52] sm:text-3xl dark:text-white">
          Welcome back, {profile?.fullName.split(' ')[0] ?? 'Student'}
        </h1>
        <p className="mt-1.5 text-sm text-[#52627A] sm:text-base dark:text-[#9FB0C8]">
          Search notes, previous question papers, assignments, and lab records across all semesters.
        </p>

        <form onSubmit={handleSubmit} className="relative mt-6 max-w-2xl">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search by document title, subject, semester, or category..."
                aria-label="Search study materials"
                className="focus-ring w-full rounded-lg border border-slate-200 bg-[#F7F9FC] py-2.5 pl-10 pr-4 text-sm text-[#17243A] placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9]"
              />
              {showSuggestions && suggestions.length > 0 && (
                <ul className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-[#0F1B33]">
                  {suggestions.map((text) => (
                    <li key={text}>
                      <button
                        type="button"
                        onMouseDown={() => {
                          setQuery(text);
                          setShowSuggestions(false);
                          onSearchSubmit(text);
                        }}
                        className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-[#17243A] hover:bg-slate-100 dark:text-[#EDF2F9] dark:hover:bg-[#1B2C4D]"
                      >
                        <Search className="h-3.5 w-3.5 text-slate-400" />
                        <span className="truncate">{text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="submit"
              className="focus-ring rounded-lg bg-[#2256A5] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B478A] whitespace-nowrap shrink-0 dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
            >
              Search Library
            </button>
          </div>
        </form>
      </section>

      {/* Quick Category Access */}
      <section className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onOpenCategory('Notes')}
          className="focus-ring flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#2256A5]/40 dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40"
        >
          <div>
            <p className="text-sm text-[#52627A] dark:text-[#9FB0C8]">Available Notes</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#142C52] dark:text-white">
              {stats?.totalNotes ?? 0}
            </p>
          </div>
          <BookOpen className="h-6 w-6 text-[#2256A5] dark:text-[#7BB0FF]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('question-papers')}
          className="focus-ring flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#2256A5]/40 dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40"
        >
          <div>
            <p className="text-sm text-[#52627A] dark:text-[#9FB0C8]">Question Papers</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#142C52] dark:text-white">
              {stats?.totalQuestionPapers ?? 0}
            </p>
          </div>
          <FileQuestion className="h-6 w-6 text-[#2256A5] dark:text-[#7BB0FF]" />
        </button>

        <button
          type="button"
          onClick={() => onOpenCategory('Assignment')}
          className="focus-ring flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#2256A5]/40 dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40"
        >
          <div>
            <p className="text-sm text-[#52627A] dark:text-[#9FB0C8]">Assignments</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#142C52] dark:text-white">
              {stats?.totalAssignments ?? 0}
            </p>
          </div>
          <ClipboardList className="h-6 w-6 text-[#2256A5] dark:text-[#7BB0FF]" />
        </button>
      </section>

      {/* Semester Selection */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-[#142C52] dark:text-white">
            Browse by Semester
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="focus-ring inline-flex items-center gap-1 text-sm font-medium text-[#2256A5] dark:text-[#7BB0FF]"
          >
            All materials <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-7">
          {semesters.map((sem) => (
            <button
              key={sem.id}
              type="button"
              onClick={() => onOpenSemester(sem.id)}
              className="focus-ring rounded-xl border border-slate-200 bg-white px-4 py-4 text-left transition-colors hover:border-[#2256A5]/50 dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/50"
            >
              <span className="block font-display text-sm font-semibold text-[#142C52] dark:text-white">
                {sem.semesterName}
              </span>
              <span className="mt-1 block font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                {sem.materialCount ?? 0} files
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Uploads */}
      <section>
        <h2 className="font-display text-xl font-bold text-[#142C52] dark:text-white">
          Recent Uploads
        </h2>
        <div className="mt-4">
          {recentUploads.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recentUploads.map((mat) => (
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
              title="Library is waiting for its first upload"
              description="As soon as the college administrator uploads lecture notes, question papers, or assignments, they will appear right here."
            />
          )}
        </div>
      </section>
    </div>
  );
}
