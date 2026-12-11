import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Search, AlertCircle } from 'lucide-react';
import adminService from '../../services/adminService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const STATUS_OPTIONS = [
  '',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Accepted',
  'Rejected',
];

function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    Applied: 0,
    Shortlisted: 0,
    'Interview Scheduled': 0,
    Accepted: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (status) params.status = status;
      if (query.trim()) params.q = query.trim();

      const res = await adminService.getApplications(params);
      setApplications(res.data?.applications || []);
      if (res.data?.summary) setSummary(res.data.summary);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load platform applications.');
    } finally {
      setLoading(false);
    }
  }, [status, query]);

  useEffect(() => {
    loadApplications();
  }, [status]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Activity"
        description="Monitor platform-wide job application submissions and hiring pipeline progress."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Applications" value={summary.total} icon={ClipboardList} accent="indigo" />
        <StatCard title="Applied" value={summary.Applied} icon={ClipboardList} accent="sky" />
        <StatCard title="Shortlisted / Interview" value={(summary.Shortlisted || 0) + (summary['Interview Scheduled'] || 0)} icon={ClipboardList} accent="amber" />
        <StatCard title="Accepted" value={summary.Accepted} icon={ClipboardList} accent="emerald" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadApplications();
        }}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col sm:flex-row gap-3"
      >
        <div className="flex-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by job title, company, or candidate..."
            className="w-full text-sm focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st || 'all'} value={st}>
              {st || 'All Statuses'}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
        >
          Filter
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading platform applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No Applications Found"
          description="No submitted applications match the selected filter."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Candidate</th>
                <th className="px-5 py-3.5">Job &amp; Company</th>
                <th className="px-5 py-3.5">Match</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => (
                <tr key={app._id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{app.candidateId?.name || 'Candidate'}</p>
                    <p className="text-xs text-slate-500">{app.candidateId?.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{app.jobId?.title || 'Job Deleted'}</p>
                    <p className="text-xs text-slate-500">
                      {app.jobId?.companyName} ({app.jobId?.sourcePlatform || 'CareerMatch'})
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-bold text-indigo-700">
                    {app.matchingPercentage ?? 0}%
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {new Date(app.appliedAt || app.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminApplications;
