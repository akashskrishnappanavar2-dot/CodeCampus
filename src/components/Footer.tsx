import { Moon, Sun } from 'lucide-react';
import { Logo } from './Logo.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import type { RouteKey } from './Navbar.tsx';

interface FooterProps {
  onNavigate: (route: RouteKey) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F1B33]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-sm font-medium text-[#17243A] dark:text-[#EDF2F9]">
              KLE Society&apos;s College of BCA, Gadag
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
              Your Campus. Your Resources. Your Success. A centralized digital library
              for academic notes, previous question papers, assignments, and practical records.
            </p>
          </div>

          <div className="flex flex-wrap gap-12">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#17243A] dark:text-white">
                Explore
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#52627A] dark:text-[#9FB0C8]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="transition-colors hover:text-[#2256A5] dark:hover:text-[#6EA3FF]"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('library')}
                    className="transition-colors hover:text-[#2256A5] dark:hover:text-[#6EA3FF]"
                  >
                    Study Materials
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('question-papers')}
                    className="transition-colors hover:text-[#2256A5] dark:hover:text-[#6EA3FF]"
                  >
                    Question Papers
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#17243A] dark:text-white">
                Appearance
              </h3>
              <div className="mt-3">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="focus-ring inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2 text-sm font-medium text-[#17243A] transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#13203A] dark:text-[#EDF2F9] dark:hover:bg-[#1B2C4D]"
                >
                  {theme === 'light' ? (
                    <>
                      <Moon className="h-4 w-4" />
                      Dark mode
                    </>
                  ) : (
                    <>
                      <Sun className="h-4 w-4" />
                      Light mode
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-[#52627A] sm:flex-row sm:items-center dark:border-slate-800 dark:text-[#9FB0C8]">
          <p>
            &copy; {new Date().getFullYear()} CodeCampus — KLE Society&apos;s College of BCA, Gadag.
          </p>
          <p>Authenticated student library · Verified access only</p>
        </div>
      </div>
    </footer>
  );
}
