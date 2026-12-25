import type { RouteKey } from '../components/Navbar.tsx';

interface NotFoundPageProps {
  onNavigate: (route: RouteKey) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <p className="font-mono text-sm font-medium text-[#2256A5] dark:text-[#7BB0FF]">
        404
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#142C52] dark:text-white">
        Page not found
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
        The page you are looking for does not exist or may have been moved.
      </p>
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="focus-ring mt-6 rounded-lg bg-[#2256A5] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1B478A] dark:bg-[#3776D3]"
      >
        Back to Home
      </button>
    </div>
  );
}
