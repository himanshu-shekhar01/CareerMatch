import { Link } from 'react-router-dom';
import { Construction, ArrowLeft } from 'lucide-react';
import PageHeader from './PageHeader';

function ModuleNoticePage({ title, description, phaseLabel, plannedFeatures = [], backTo }) {
  return (
    <div>
      <PageHeader title={title} description={description} />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs max-w-3xl">
        <div className="flex items-start gap-4">
          <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Construction className="w-5 h-5" />
          </div>
          <div>
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {phaseLabel}
            </span>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">Module Scheduled Next</h2>
            <p className="mt-1 text-sm text-slate-600">
              This route is active and protected by role-based access control. Its full database-backed APIs and interactive UI will be built in {phaseLabel}.
            </p>

            {plannedFeatures.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-sm text-slate-600 list-disc list-inside">
                {plannedFeatures.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>
            )}

            {backTo && (
              <Link
                to={backTo}
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Overview</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ModuleNoticePage;
