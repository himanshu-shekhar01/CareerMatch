import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Search,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Globe,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import adminService from '../../services/adminService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';

function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [originFilter, setOriginFilter] = useState('all');
  const [query, setQuery] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { jobOrigin: originFilter };
      if (statusFilter) params.status = statusFilter;
      if (query.trim()) params.q = query.trim();

      const res = await adminService.getJobs(params);
      setJobs(res.data?.jobs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load jobs.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, originFilter, query]);

  useEffect(() => {
    loadJobs();
  }, [statusFilter, originFilter]);

  const handleToggleStatus = async (job) => {
    const nextStatus = job.status === 'Active' ? 'Closed' : 'Active';
    setError('');
    setSuccess('');
    try {
      const res = await adminService.updateJobStatus(job._id, nextStatus);
      const updated = res.data?.job;
      if (updated) {
        setJobs((prev) => prev.map((j) => (j._id === job._id ? updated : j)));
      }
      setSuccess(`Job "${job.title}" marked as ${nextStatus}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update job status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await adminService.deleteJob(deleteTarget._id);
      setJobs((prev) => prev.filter((j) => j._id !== deleteTarget._id));
      setSuccess(`Removed job "${deleteTarget.title}".`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete job.');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Moderation"
        description="Inspect internal and external job listings across the platform, close expired listings, or remove policy-violating posts."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadJobs();
        }}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by job title, company, or platform..."
            className="w-full text-sm focus:outline-none"
          />
        </div>
        <select
          value={originFilter}
          onChange={(e) => setOriginFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All Sources</option>
          <option value="internal">Recruiter Posted</option>
          <option value="external">External Synced</option>
        </select>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Closed">Closed</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Filter
          </button>
        </div>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading platform jobs..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No Jobs Found"
          description="No job listings match your current moderation filters."
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">{job.title}</h2>
                  <StatusBadge status={job.status} />
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    <Globe className="w-3 h-3" />
                    {job.sourcePlatform || 'CareerMatch'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {job.companyName} • {job.location} • Deadline{' '}
                  {new Date(job.applicationDeadline).toLocaleDateString()}
                  {job.recruiterId?.name ? ` • Posted by ${job.recruiterId.name}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(job)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {job.status === 'Active' ? (
                    <ToggleRight className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-4 h-4 text-slate-400" />
                  )}
                  <span>{job.status === 'Active' ? 'Close' : 'Reopen'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(job)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Job Posting?"
        message={`Permanently remove "${deleteTarget?.title}" and clean up its associated matches and applications?`}
        confirmText="Remove Job"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default AdminJobs;
