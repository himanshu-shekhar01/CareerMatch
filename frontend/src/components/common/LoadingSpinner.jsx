import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center py-12 text-indigo-600 gap-2 text-sm font-medium">
      <Loader2 className="w-5 h-5 animate-spin" />
      <span>{label}</span>
    </div>
  );
}

export function SkeletonCard({ rows = 3 }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 animate-pulse space-y-3">
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-3 w-full rounded bg-slate-100" />
      ))}
    </div>
  );
}

export default LoadingSpinner;
