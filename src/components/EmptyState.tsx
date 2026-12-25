import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#13203A]">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2256A5]/8 text-[#2256A5] dark:bg-[#3776D3]/15 dark:text-[#7BB0FF]">
        {icon}
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-[#17243A] dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#52627A] dark:text-[#9FB0C8]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="focus-ring mt-5 inline-flex items-center rounded-lg bg-[#2256A5] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1B478A] dark:bg-[#3776D3] dark:hover:bg-[#2A62B5]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
