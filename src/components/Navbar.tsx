import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Logo } from './Logo.tsx';
import { useAuth } from '../context/AuthContext.tsx';

export type RouteKey =
  | 'home'
  | 'library'
  | 'question-papers'
  | 'about'
  | 'login'
  | 'dashboard'
  | 'admin'
  | 'profile'
  | 'not-found';

interface NavbarProps {
  currentRoute: RouteKey;
  onNavigate: (route: RouteKey) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { profile, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ key: RouteKey; label: string }> = profile
    ? isAdmin
      ? [
          { key: 'home', label: 'Home' },
          { key: 'library', label: 'Library' },
          { key: 'question-papers', label: 'Question Papers' },
          { key: 'admin', label: 'Admin' },
        ]
      : [
          { key: 'dashboard', label: 'Dashboard' },
          { key: 'library', label: 'Library' },
          { key: 'question-papers', label: 'Question Papers' },
          { key: 'about', label: 'About' },
        ]
    : [
        { key: 'home', label: 'Home' },
        { key: 'library', label: 'Library' },
        { key: 'question-papers', label: 'Question Papers' },
        { key: 'about', label: 'About' },
      ];

  const handleLinkClick = (route: RouteKey) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B1220]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="focus-ring rounded-md whitespace-nowrap shrink-0"
          aria-label="CodeCampus home"
        >
          <Logo />
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {navItems.map((item) => {
            const active =
              item.key === 'about'
                ? currentRoute === 'home'
                : currentRoute === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleLinkClick(item.key)}
                className={`focus-ring relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active && item.key !== 'about'
                    ? 'text-[#2256A5] dark:text-[#6EA3FF]'
                    : 'text-[#52627A] hover:text-[#17243A] dark:text-[#9FB0C8] dark:hover:text-white'
                }`}
              >
                {item.label}
                {active && item.key !== 'about' && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#2256A5] dark:bg-[#6EA3FF]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {profile ? (
            <button
              type="button"
              onClick={() => handleLinkClick('profile')}
              className="focus-ring hidden items-center rounded-lg border border-slate-200 bg-[#F7F9FC] px-4 py-2 text-sm font-medium text-[#17243A] transition-colors hover:border-slate-300 hover:bg-slate-100 whitespace-nowrap shrink-0 md:inline-flex dark:border-slate-700 dark:bg-[#13203A] dark:text-[#EDF2F9] dark:hover:bg-[#1B2C4D]"
            >
              {profile.fullName.split(' ')[0]}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleLinkClick('login')}
              className="focus-ring hidden rounded-lg bg-[#2256A5] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1B478A] whitespace-nowrap shrink-0 md:inline-flex dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
            >
              Student Login
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#17243A] hover:bg-slate-100 md:hidden dark:text-[#EDF2F9] dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-[#0F1B33]">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const active = currentRoute === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleLinkClick(item.key)}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#2256A5]/10 text-[#2256A5] dark:bg-[#3776D3]/20 dark:text-[#82B1FF]'
                      : 'text-[#17243A] hover:bg-slate-100 dark:text-[#EDF2F9] dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="mt-2 border-t border-slate-200 pt-3 dark:border-slate-700">
              {profile ? (
                <button
                  type="button"
                  onClick={() => handleLinkClick('profile')}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-200 bg-[#F7F9FC] px-4 text-sm font-medium text-[#17243A] dark:border-slate-700 dark:bg-[#13203A] dark:text-[#EDF2F9]"
                >
                  Account ({profile.fullName.split(' ')[0]})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleLinkClick('login')}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#2256A5] px-4 text-sm font-medium text-white dark:bg-[#3776D3]"
                >
                  Student Login
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
