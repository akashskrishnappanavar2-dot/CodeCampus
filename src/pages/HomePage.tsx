import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FileQuestion,
  FlaskConical,
  FolderOpen,
  GraduationCap,
} from 'lucide-react';
import type {
  MaterialCategory,
  MaterialItem,
  PublicStats,
  Semester,
} from '../types.ts';
import type { RouteKey } from '../components/Navbar.tsx';
import { MaterialCard } from '../components/MaterialCard.tsx';
import { EmptyState } from '../components/EmptyState.tsx';

interface HomePageProps {
  stats: PublicStats | null;
  semesters: Semester[];
  recentMaterials: MaterialItem[];
  isAdmin: boolean;
  onNavigate: (route: RouteKey) => void;
  onOpenSemester: (semesterId: number) => void;
  onOpenCategory: (category: MaterialCategory) => void;
  onPreview: (material: MaterialItem) => void;
  onDownload: (material: MaterialItem) => void;
  downloadingId: number | null;
}

const HERO_IMG = '/src/assets/images/hero_campus_library_1798209043385.jpg';
const ABOUT_IMG = '/src/assets/images/about_study_collaboration_1798209043476.jpg';
const NOTES_IMG = '/src/assets/images/category_lecture_notes_1798209046312.jpg';
const PAPERS_IMG = '/src/assets/images/category_question_papers_1798209046616.jpg';

export function HomePage({
  stats,
  semesters,
  recentMaterials,
  isAdmin,
  onNavigate,
  onOpenSemester,
  onOpenCategory,
  onPreview,
  onDownload,
  downloadingId,
}: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [aboutImgFailed, setAboutImgFailed] = useState(false);
  const [notesImgFailed, setNotesImgFailed] = useState(false);
  const [papersImgFailed, setPapersImgFailed] = useState(false);

  return (
    <div className="space-y-20">
      {/* Hero Split */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 lg:col-span-6 lg:p-12 dark:border-slate-800 dark:bg-[#13203A]">
            <p className="text-sm font-medium text-[#2256A5] dark:text-[#7BB0FF]">
              KLE Society&apos;s College of BCA, Gadag
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-[#142C52] text-balance dark:text-white">
              Learn Smarter. Grow Together.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#52627A] sm:text-lg dark:text-[#9FB0C8]">
              Your one-stop digital library for college notes, previous question papers,
              assignments, and academic resources.
            </p>
            <p className="mt-3 text-sm font-medium text-[#17243A] dark:text-[#CBD7EA]">
              Your Campus. Your Resources. Your Success.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="focus-ring inline-flex items-center gap-2 rounded-lg bg-[#2256A5] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B478A] whitespace-nowrap dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
              >
                Explore Materials
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('question-papers')}
                className="focus-ring inline-flex items-center rounded-lg border border-slate-200 bg-[#F7F9FC] px-5 py-3 text-sm font-medium text-[#17243A] transition-colors hover:border-slate-300 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9] dark:hover:bg-[#1B2C4D]"
              >
                Question Papers
              </button>
            </div>
          </div>

          <div className="relative min-h-[300px] overflow-hidden rounded-2xl border border-slate-200 bg-[#142C52] lg:col-span-6 lg:min-h-[440px] dark:border-slate-800">
            {!heroImgFailed ? (
              <img
                src={HERO_IMG}
                alt="Bright modern collegiate computer science library interior with oak study desks and laptops"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover lg:h-full"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#142C52] to-[#2256A5] p-10 text-center text-white">
                <GraduationCap className="h-14 w-14 opacity-85" />
                <p className="mt-4 font-display text-xl font-semibold">
                  CodeCampus Digital Library
                </p>
                <p className="mt-1 text-sm text-blue-100">
                  KLE Society&apos;s College of BCA, Gadag
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Full-width 4-metric strip below hero split */}
        <div className="mt-8 grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#13203A]">
          <div className="p-6">
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#142C52] dark:text-white">
              {stats ? stats.totalMaterials : '—'}
            </p>
            <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
              Study materials
            </p>
          </div>
          <div className="p-6">
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#142C52] dark:text-white">
              {stats ? stats.totalQuestionPapers : '—'}
            </p>
            <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
              Question papers
            </p>
          </div>
          <div className="p-6">
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#142C52] dark:text-white">
              {semesters.length || 7}
            </p>
            <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
              Available semesters
            </p>
          </div>
          <div className="p-6">
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#142C52] dark:text-white">
              {stats ? stats.totalDownloads : '—'}
            </p>
            <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
              Total downloads
            </p>
          </div>
        </div>
      </section>

      {/* Recently Uploaded Materials */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#142C52] sm:text-3xl dark:text-white">
              Recently Uploaded Materials
            </h2>
            <p className="mt-1.5 text-sm text-[#52627A] sm:text-base dark:text-[#9FB0C8]">
              The latest verified lecture notes, question papers, and lab records added to CodeCampus.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="focus-ring inline-flex items-center gap-1.5 text-sm font-medium text-[#2256A5] transition-colors hover:text-[#142C52] whitespace-nowrap shrink-0 dark:text-[#7BB0FF] dark:hover:text-white"
          >
            View full library
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-7">
          {recentMaterials.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recentMaterials.map((mat) => (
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
              title="No study materials uploaded yet"
              description={
                isAdmin
                  ? 'Add your official BCA subjects and upload your first PDF note or question paper from the Admin Dashboard.'
                  : 'Resources uploaded by the college administrator will appear here as soon as they are published.'
              }
              actionLabel={isAdmin ? 'Open Admin Dashboard' : undefined}
              onAction={isAdmin ? () => onNavigate('admin') : undefined}
            />
          )}
        </div>
      </section>

      {/* Resource Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#142C52] sm:text-3xl dark:text-white">
            Resource Categories
          </h2>
          <p className="mt-1.5 text-sm text-[#52627A] sm:text-base dark:text-[#9FB0C8]">
            Browse organized academic collections designed for quick exam revision and lab preparation.
          </p>
        </div>

        <div className="mt-7 grid gap-5 lg:grid-cols-2">
          {/* Featured visual card 1: Lecture Notes */}
          <button
            type="button"
            onClick={() => onOpenCategory('Notes')}
            className="focus-ring group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-colors hover:border-[#2256A5]/40 sm:flex-row dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40"
          >
            <div className="aspect-[4/3] w-full shrink-0 overflow-hidden bg-slate-100 sm:w-56 dark:bg-[#0F1B33]">
              {!notesImgFailed ? (
                <img
                  src={NOTES_IMG}
                  alt="Neatly bound academic study notebooks and graph sheets"
                  referrerPolicy="no-referrer"
                  onError={() => setNotesImgFailed(true)}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#2256A5] dark:text-[#7BB0FF]">
                  <BookOpen className="h-10 w-10" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
                  Lecture Notes
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
                  Unit-wise class notes, concept summaries, and reference handouts organized by semester and subject.
                </p>
              </div>
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#2256A5] dark:text-[#7BB0FF]">
                <span className="font-mono tabular-nums">{stats?.totalNotes ?? 0}</span>{' '}
                documents
                <ArrowRight className="h-3.5 w-3.5" />
              </p>
            </div>
          </button>

          {/* Featured visual card 2: Question Papers */}
          <button
            type="button"
            onClick={() => onNavigate('question-papers')}
            className="focus-ring group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-colors hover:border-[#2256A5]/40 sm:flex-row dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40"
          >
            <div className="aspect-[4/3] w-full shrink-0 overflow-hidden bg-slate-100 sm:w-56 dark:bg-[#0F1B33]">
              {!papersImgFailed ? (
                <img
                  src={PAPERS_IMG}
                  alt="Aligned archival academic booklets in crisp white and deep slate blue"
                  referrerPolicy="no-referrer"
                  onError={() => setPapersImgFailed(true)}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#2256A5] dark:text-[#7BB0FF]">
                  <FileQuestion className="h-10 w-10" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
                  Previous Question Papers
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
                  Semester-end papers, internal assessment archives, and model papers sorted by academic year.
                </p>
              </div>
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#2256A5] dark:text-[#7BB0FF]">
                <span className="font-mono tabular-nums">{stats?.totalQuestionPapers ?? 0}</span>{' '}
                papers
                <ArrowRight className="h-3.5 w-3.5" />
              </p>
            </div>
          </button>
        </div>

        {/* Clean typographic secondary categories */}
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onOpenCategory('Assignment')}
            className="focus-ring flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 text-left transition-colors hover:border-[#2256A5]/40 dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40"
          >
            <div>
              <ClipboardList className="h-5 w-5 text-[#2256A5] dark:text-[#7BB0FF]" />
              <h3 className="mt-3 font-display text-base font-semibold text-[#142C52] dark:text-white">
                Assignments
              </h3>
              <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
                Question sets, coursework sheets, and submission guidelines.
              </p>
            </div>
            <p className="mt-4 font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
              {stats?.totalAssignments ?? 0} documents
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenCategory('Practical Record')}
            className="focus-ring flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 text-left transition-colors hover:border-[#2256A5]/40 dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40"
          >
            <div>
              <FlaskConical className="h-5 w-5 text-[#2256A5] dark:text-[#7BB0FF]" />
              <h3 className="mt-3 font-display text-base font-semibold text-[#142C52] dark:text-white">
                Practical Records
              </h3>
              <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
                Lab record formats, program lists, and verified outputs.
              </p>
            </div>
            <p className="mt-4 font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
              {stats?.totalPracticals ?? 0} practical &amp; lab files
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenCategory('Lab Manual')}
            className="focus-ring flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 text-left transition-colors hover:border-[#2256A5]/40 dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/40"
          >
            <div>
              <BookOpen className="h-5 w-5 text-[#2256A5] dark:text-[#7BB0FF]" />
              <h3 className="mt-3 font-display text-base font-semibold text-[#142C52] dark:text-white">
                Lab Manuals
              </h3>
              <p className="mt-1 text-sm text-[#52627A] dark:text-[#9FB0C8]">
                Step-by-step experiment procedures and coding exercises.
              </p>
            </div>
            <p className="mt-4 text-xs font-medium text-[#2256A5] dark:text-[#7BB0FF]">
              Browse manuals →
            </p>
          </button>
        </div>
      </section>

      {/* Available Semesters */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#142C52] sm:text-3xl dark:text-white">
            Available Semesters
          </h2>
          <p className="mt-1.5 text-sm text-[#52627A] sm:text-base dark:text-[#9FB0C8]">
            Select your semester to filter subjects, notes, and previous examination papers.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {semesters.map((sem) => (
            <button
              key={sem.id}
              type="button"
              onClick={() => onOpenSemester(sem.id)}
              className="focus-ring group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#2256A5]/50 hover:bg-[#F7F9FC] dark:border-slate-800 dark:bg-[#13203A] dark:hover:border-[#6EA3FF]/50 dark:hover:bg-[#1B2C4D]"
            >
              <span className="font-display text-base font-semibold text-[#142C52] group-hover:text-[#2256A5] dark:text-white dark:group-hover:text-[#7BB0FF]">
                {sem.semesterName}
              </span>
              <span className="mt-3 font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                {sem.subjectCount ?? 0} subjects · {sem.materialCount ?? 0} files
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* About CodeCampus */}
      <section
        id="about-codecampus"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid items-stretch gap-8 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12 dark:border-slate-800 dark:bg-[#13203A]">
          <div className="min-h-[260px] bg-slate-100 lg:col-span-5 dark:bg-[#0F1B33]">
            {!aboutImgFailed ? (
              <img
                src={ABOUT_IMG}
                alt="University computer science students studying together with laptops and printed notes"
                referrerPolicy="no-referrer"
                onError={() => setAboutImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#142C52] p-8 text-white">
                <GraduationCap className="h-12 w-12 opacity-80" />
              </div>
            )}
          </div>
          <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-7 lg:p-12">
            <p className="text-sm font-medium text-[#2256A5] dark:text-[#7BB0FF]">
              About CodeCampus
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#142C52] sm:text-3xl dark:text-white">
              Built for KLE Society&apos;s College of BCA, Gadag
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#52627A] sm:text-base dark:text-[#9FB0C8]">
              CodeCampus brings every semester&apos;s study material into one structured,
              reliable space. Instead of searching through scattered chat messages before
              exams, verified students can preview and download clean PDF resources curated
              directly by the authorized administrator.
            </p>
            <dl className="mt-7 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-3 dark:border-slate-800">
              <div>
                <dt className="font-display text-sm font-semibold text-[#17243A] dark:text-white">
                  Read-only for students
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
                  Clean, distraction-free access to verified college PDFs.
                </dd>
              </div>
              <div>
                <dt className="font-display text-sm font-semibold text-[#17243A] dark:text-white">
                  Admin-curated library
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
                  Only the authorized administrator can publish or replace documents.
                </dd>
              </div>
              <div>
                <dt className="font-display text-sm font-semibold text-[#17243A] dark:text-white">
                  Authenticated downloads
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
                  Documents are protected behind verified account sign-in.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
