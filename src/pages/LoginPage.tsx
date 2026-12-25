import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { PublicConfig } from '../types.ts';
import type { RouteKey } from '../components/Navbar.tsx';
import { Logo } from '../components/Logo.tsx';

interface LoginPageProps {
  config: PublicConfig | null;
  onSuccess: (route: RouteKey) => void;
}

export function LoginPage({ config, onSuccess }: LoginPageProps) {
  const { signIn, signingIn, authError, clearAuthError } = useAuth();

  const handleGoogleSignIn = async () => {
    clearAuthError();
    const profile = await signIn();
    if (profile) {
      onSuccess(profile.role === 'admin' ? 'admin' : 'dashboard');
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10 dark:border-slate-800 dark:bg-[#13203A]">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#142C52] dark:text-white">
            Sign in to CodeCampus
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
            KLE Society&apos;s College of BCA, Gadag. Sign-in is required to view
            CodeCampus, browse semesters, and access study materials.
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={signingIn}
          className="focus-ring mt-7 flex min-h-[46px] w-full items-center justify-center gap-3 rounded-lg bg-[#2256A5] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B478A] disabled:opacity-70 dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
        >
          {signingIn ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M21.35 11.1H12v2.92h5.38c-.23 1.25-.94 2.31-2.01 3.02v2.5h3.25c1.9-1.75 2.98-4.33 2.98-7.4 0-.35-.03-.7-.09-1.04h-.16Z"
                />
                <path
                  fill="currentColor"
                  fillOpacity="0.85"
                  d="M12 22c2.7 0 4.96-.9 6.62-2.46l-3.25-2.5c-.9.6-2.05.96-3.37.96-2.6 0-4.8-1.75-5.59-4.11H3.06v2.58A9.99 9.99 0 0 0 12 22Z"
                />
                <path
                  fill="currentColor"
                  fillOpacity="0.7"
                  d="M6.41 13.89A6 6 0 0 1 6.1 12c0-.66.11-1.3.31-1.89V7.53H3.06A9.99 9.99 0 0 0 2 12c0 1.61.39 3.13 1.06 4.47l3.35-2.58Z"
                />
                <path
                  fill="currentColor"
                  fillOpacity="0.9"
                  d="M12 6c1.47 0 2.79.5 3.83 1.49l2.87-2.87C16.95 2.99 14.7 2 12 2a9.99 9.99 0 0 0-8.94 5.53l3.35 2.58C7.2 7.75 9.4 6 12 6Z"
                />
              </svg>
              Continue with Google
            </>
          )}
        </button>

        <div className="mt-6 rounded-xl border border-slate-200 bg-[#F7F9FC] p-4 dark:border-slate-700 dark:bg-[#0F1B33]">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2256A5] dark:text-[#7BB0FF]" />
            <div className="text-xs leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
              <p className="font-medium text-[#17243A] dark:text-[#EDF2F9]">
                Verified access policy
              </p>
              {config?.domainRestrictionActive ? (
                <p className="mt-1">
                  Student accounts must use an approved college email domain:{' '}
                  <span className="font-mono text-[#17243A] dark:text-white">
                    {config.allowedDomainsHint.map((d) => `@${d}`).join(', ')}
                  </span>
                </p>
              ) : (
                <p className="mt-1">
                  Verified Google accounts are currently accepted. The administrator can
                  restrict access to the official college email domain once confirmed.
                </p>
              )}
              <p className="mt-1.5">
                Students receive read-only access. Administrator privileges are assigned
                exclusively on the server.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
