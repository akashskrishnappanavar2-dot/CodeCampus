import { useEffect, useState } from 'react';
import { LogOut, Moon, Sun, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import {
  getMyDownloads,
  type PersonalDownloadItem,
} from '../services/api.ts';
import { formatDate, formatDateTime } from '../utils/format.ts';
import type { RouteKey } from '../components/Navbar.tsx';

interface ProfilePageProps {
  onNavigate: (route: RouteKey) => void;
}

export function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { profile, isAdmin, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [downloads, setDownloads] = useState<PersonalDownloadItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    setLoading(true);
    getMyDownloads()
      .then((rows) => {
        if (active) setDownloads(rows);
      })
      .catch(() => {
        if (active) setDownloads([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile]);

  if (!profile) return null;

  const handleSignOut = async () => {
    await signOut();
    onNavigate('home');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-7 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#13203A]">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#2256A5]/10 text-[#2256A5] dark:bg-[#3776D3]/20 dark:text-[#7BB0FF]">
            {isAdmin ? <Shield className="h-6 w-6" /> : <User className="h-6 w-6" />}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#142C52] dark:text-white">
              {profile.fullName}
            </h1>
            <p className="mt-0.5 text-sm text-[#52627A] dark:text-[#9FB0C8]">
              {profile.email} · {isAdmin ? 'Administrator' : 'Student (Read-Only)'}
            </p>
            <p className="mt-0.5 font-mono text-xs text-[#52627A] dark:text-[#9FB0C8]">
              Joined {formatDate(profile.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="focus-ring inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F7F9FC] px-3.5 py-2 text-sm font-medium text-[#17243A] hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-[#EDF2F9] dark:hover:bg-[#1B2C4D]"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-4 w-4" />
                Dark
              </>
            ) : (
              <>
                <Sun className="h-4 w-4" />
                Light
              </>
            )}
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="focus-ring rounded-lg bg-[#2256A5] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B478A] dark:bg-[#3776D3]"
            >
              Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-slate-700 dark:bg-[#0F1B33] dark:text-red-300 dark:hover:bg-red-950/30"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Personal download history */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#13203A]">
        <h2 className="font-display text-lg font-semibold text-[#142C52] dark:text-white">
          Recent Downloads
        </h2>
        <div className="mt-4">
          {loading ? (
            <p className="text-sm text-[#52627A] dark:text-[#9FB0C8]">
              Loading download history...
            </p>
          ) : downloads.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {downloads.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium text-[#17243A] dark:text-white">
                      {d.materialTitle}
                    </p>
                    <p className="text-xs text-[#52627A] dark:text-[#9FB0C8]">
                      {d.subjectName} · {d.semesterName} · {d.category}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#52627A] dark:text-[#9FB0C8]">
                    {formatDateTime(d.downloadedAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#52627A] dark:text-[#9FB0C8]">
              You haven&apos;t downloaded any study materials yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
