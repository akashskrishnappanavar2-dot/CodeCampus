import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ToastProvider, useToast } from './context/ToastContext.tsx';
import { Navbar, type RouteKey } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { PdfPreviewModal } from './components/PdfPreviewModal.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { StudentDashboardPage } from './pages/StudentDashboardPage.tsx';
import { LibraryPage, type LibraryFilters } from './pages/LibraryPage.tsx';
import { QuestionPapersPage } from './pages/QuestionPapersPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import {
  getMaterials,
  getPublicConfig,
  getPublicStats,
  getSemesters,
  getSubjects,
  triggerAuthenticatedDownload,
} from './services/api.ts';
import type {
  MaterialCategory,
  MaterialItem,
  PublicConfig,
  PublicStats,
  Semester,
  Subject,
} from './types.ts';

function parseHashRoute(): RouteKey {
  const hash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (!hash || hash === 'home') return 'home';
  if (hash === 'library') return 'library';
  if (hash === 'question-papers') return 'question-papers';
  if (hash === 'about') return 'about';
  if (hash === 'login') return 'login';
  if (hash === 'dashboard') return 'dashboard';
  if (hash === 'admin') return 'admin';
  if (hash === 'profile') return 'profile';
  return 'not-found';
}

function CodeCampusApp() {
  const { profile, isAdmin, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [route, setRoute] = useState<RouteKey>(() => parseHashRoute());
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [libraryFilters, setLibraryFilters] = useState<LibraryFilters>({
    search: '',
    semesterId: 'all',
    subjectId: 'all',
    category: 'All',
    sort: 'newest',
  });

  const [previewMaterial, setPreviewMaterial] = useState<MaterialItem | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const navigate = useCallback((next: RouteKey) => {
    if (next === 'about') {
      setRoute('home');
      window.location.hash = '#/home';
      setTimeout(() => {
        document
          .getElementById('about-codecampus')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    setRoute(next);
    window.location.hash = `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      if (parsed === 'about') {
        setRoute('home');
        setTimeout(() => {
          document
            .getElementById('about-codecampus')
            ?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } else {
        setRoute(parsed);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const loadConfig = useCallback(async () => {
    try {
      const cfg = await getPublicConfig();
      setConfig(cfg);
    } catch {
      // ignore non-critical config fetch failure on login screen
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (!profile) {
      setStats(null);
      setSemesters([]);
      setSubjects([]);
      setMaterials([]);
      setPreviewMaterial(null);
      setLoadingData(false);
      return;
    }
    setLoadingData(true);
    setLoadError(null);
    try {
      const [cfg, st, sems, subs, mats] = await Promise.all([
        getPublicConfig(),
        getPublicStats(),
        getSemesters(),
        getSubjects(),
        getMaterials({ sort: 'newest' }),
      ]);
      setConfig(cfg);
      setStats(st);
      setSemesters(sems);
      setSubjects(subs);
      setMaterials(mats);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Could not connect to the CodeCampus database.';
      setLoadError(msg);
    } finally {
      setLoadingData(false);
    }
  }, [profile]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (authLoading) return;
    if (!profile) {
      setStats(null);
      setSemesters([]);
      setSubjects([]);
      setMaterials([]);
      setPreviewMaterial(null);
      setLoadingData(false);
      return;
    }
    refreshData();
  }, [authLoading, profile, refreshData]);

  const handleOpenSemester = useCallback(
    (semesterId: number) => {
      setLibraryFilters({
        search: '',
        semesterId,
        subjectId: 'all',
        category: 'All',
        sort: 'newest',
      });
      navigate('library');
    },
    [navigate],
  );

  const handleOpenCategory = useCallback(
    (category: MaterialCategory) => {
      setLibraryFilters({
        search: '',
        semesterId: 'all',
        subjectId: 'all',
        category,
        sort: 'newest',
      });
      navigate('library');
    },
    [navigate],
  );

  const handleSearchSubmit = useCallback(
    (query: string) => {
      setLibraryFilters({
        search: query,
        semesterId: 'all',
        subjectId: 'all',
        category: 'All',
        sort: 'newest',
      });
      navigate('library');
    },
    [navigate],
  );

  const handlePreview = useCallback(
    (material: MaterialItem) => {
      if (!profile) {
        showToast('Please sign in with your verified email to preview PDFs.', 'info');
        navigate('login');
        return;
      }
      setPreviewMaterial(material);
    },
    [profile, navigate, showToast],
  );

  const handleDownload = useCallback(
    async (material: MaterialItem) => {
      if (!profile) {
        showToast('Please sign in with your verified email to download PDFs.', 'info');
        navigate('login');
        return;
      }
      setDownloadingId(material.id);
      try {
        await triggerAuthenticatedDownload(material);
        showToast(`Downloaded "${material.title}".`, 'success');
        await refreshData();
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : 'Download failed.',
          'error',
        );
      } finally {
        setDownloadingId(null);
      }
    },
    [profile, navigate, showToast, refreshData],
  );

  const renderPage = () => {
    if (loadError && route === 'home' && semesters.length === 0) {
      return (
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <p className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
            Unable to load library data
          </p>
          <p className="mt-2 text-sm text-[#52627A] dark:text-[#9FB0C8]">
            {loadError}
          </p>
          <button
            type="button"
            onClick={refreshData}
            className="mt-5 rounded-lg bg-[#2256A5] px-5 py-2.5 text-sm font-medium text-white dark:bg-[#3776D3]"
          >
            Try Again
          </button>
        </div>
      );
    }

    switch (route) {
      case 'home':
      case 'about':
        return (
          <HomePage
            stats={stats}
            semesters={semesters}
            recentMaterials={materials.slice(0, 6)}
            isAdmin={isAdmin}
            onNavigate={navigate}
            onOpenSemester={handleOpenSemester}
            onOpenCategory={handleOpenCategory}
            onPreview={handlePreview}
            onDownload={handleDownload}
            downloadingId={downloadingId}
          />
        );
      case 'login':
        return <LoginPage config={config} onSuccess={navigate} />;
      case 'library':
        return (
          <LibraryPage
            semesters={semesters}
            subjects={subjects}
            materials={materials}
            loading={loadingData}
            filters={libraryFilters}
            onChangeFilters={setLibraryFilters}
            onPreview={handlePreview}
            onDownload={handleDownload}
            downloadingId={downloadingId}
          />
        );
      case 'question-papers':
        return (
          <QuestionPapersPage
            semesters={semesters}
            subjects={subjects}
            materials={materials}
            loading={loadingData}
            onPreview={handlePreview}
            onDownload={handleDownload}
            downloadingId={downloadingId}
          />
        );
      case 'dashboard':
        if (!authLoading && !profile) {
          return <LoginPage config={config} onSuccess={navigate} />;
        }
        return (
          <StudentDashboardPage
            stats={stats}
            semesters={semesters}
            subjects={subjects}
            materials={materials}
            onNavigate={navigate}
            onSearchSubmit={handleSearchSubmit}
            onOpenSemester={handleOpenSemester}
            onOpenCategory={handleOpenCategory}
            onPreview={handlePreview}
            onDownload={handleDownload}
            downloadingId={downloadingId}
          />
        );
      case 'admin':
        if (authLoading) {
          return (
            <div className="mx-auto max-w-4xl px-4 py-20 text-center text-sm text-[#52627A] dark:text-[#9FB0C8]">
              Verifying administrator access...
            </div>
          );
        }
        if (!profile) {
          return <LoginPage config={config} onSuccess={navigate} />;
        }
        if (!isAdmin) {
          return (
            <div className="mx-auto max-w-lg px-4 py-20 text-center">
              <h1 className="font-display text-2xl font-bold text-[#142C52] dark:text-white">
                Administrator access required
              </h1>
              <p className="mt-2 text-sm text-[#52627A] dark:text-[#9FB0C8]">
                Your account has read-only student access. Only the authorized CodeCampus
                administrator can open this page.
              </p>
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="mt-6 rounded-lg bg-[#2256A5] px-5 py-2.5 text-sm font-medium text-white dark:bg-[#3776D3]"
              >
                Go to Student Dashboard
              </button>
            </div>
          );
        }
        return (
          <AdminDashboardPage
            semesters={semesters}
            subjects={subjects}
            materials={materials}
            onDataChanged={refreshData}
            onPreview={handlePreview}
            onDownload={handleDownload}
          />
        );
      case 'profile':
        if (!authLoading && !profile) {
          return <LoginPage config={config} onSuccess={navigate} />;
        }
        return <ProfilePage onNavigate={navigate} />;
      default:
        return <NotFoundPage onNavigate={navigate} />;
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F9FC] px-4 text-center text-sm text-[#52627A] dark:bg-[#0B1220] dark:text-[#9FB0C8]">
        Checking your CodeCampus session...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#F7F9FC] text-[#17243A] dark:bg-[#0B1220] dark:text-[#EDF2F9]">
        <main className="flex flex-1 items-center justify-center">
          <LoginPage config={config} onSuccess={navigate} />
        </main>
        <footer className="border-t border-slate-200 py-5 text-center text-xs text-[#52627A] dark:border-slate-800 dark:text-[#9FB0C8]">
          &copy; {new Date().getFullYear()} CodeCampus — KLE Society&apos;s College of BCA, Gadag. Sign-in required.
        </footer>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC] text-[#17243A] dark:bg-[#0B1220] dark:text-[#EDF2F9]">
      <Navbar currentRoute={route} onNavigate={navigate} />
      <main className="flex-1">{renderPage()}</main>
      <Footer onNavigate={navigate} />
      <PdfPreviewModal
        material={previewMaterial}
        onClose={() => setPreviewMaterial(null)}
        onDownload={handleDownload}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CodeCampusApp />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
