import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Search,
  MapPin,
  Briefcase,
  Calendar,
  ExternalLink,
  Trash2,
  Clock,
  CheckCircle2,
  Sparkles,
  FileText,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Globe,
  Video,
} from 'lucide-react';
import applicationService from '../../services/applicationService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const STATUS_TABS = [
  'All',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Accepted',
  'Rejected',
];

function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    Applied: 0,
    'Under Review': 0,
    Shortlisted: 0,
    'Interview Scheduled': 0,
    Accepted: 0,
    Rejected: 0,
    pending: 0,
  });
  const [activeStatus, setActiveStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [expandedHistory, setExpandedHistory] = useState({});
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadApplications = useCallback(async (statusFilter = activeStatus, q = searchQuery) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter && statusFilter !== 'All') params.status = statusFilter;
      if (q.trim()) params.q = q.trim();
      const res = await applicationService.getMyApplications(params);
      setApplications(res.data?.applications || []);
      if (res.data?.summary) {
        setSummary(res.data.summary);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your job applications.');
    } finally {
      setLoading(false);
    }
  }, [activeStatus, searchQuery]);

  useEffect(() => {
    loadApplications(activeStatus, searchQuery);
  }, [activeStatus]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadApplications(activeStatus, searchQuery);
  };

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    setError('');
    setSuccess('');
    try {
      await applicationService.withdrawApplication(withdrawTarget._id);
      setSuccess(
        `Withdrew application for "${withdrawTarget.jobId?.title || 'this job'}".`
      );
      setWithdrawTarget(null);
      await loadApplications(activeStatus, searchQuery);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to withdraw application.');
      setWithdrawTarget(null);
    } finally {
      setWithdrawing(false);
    }
  };

  const toggleHistory = (appId) => {
    setExpandedHistory((prev) => ({ ...prev, [appId]: !prev[appId] }));
  };

  return (
    <div>
      <PageHeader
        title="My Applications"
        description="Track every job you have applied to, monitor live recruiter status updates, and withdraw pending applications."
        action={
          <Link
            to="/candidate/jobs"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            <Search className="w-4 h-4" />
            <span>Browse Open Jobs</span>
          </Link>
        }
      />

      {/* Live Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Applications"
          value={summary.total}
          subtitle="Duplicate-safe tracked"
          icon={ClipboardList}
          accent="indigo"
        />
        <StatCard
          title="In Progress"
          value={summary.pending}
          subtitle="Applied, Review, Shortlisted"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Interviews Scheduled"
          value={summary['Interview Scheduled']}
          subtitle="Upcoming interview rounds"
          icon={Sparkles}
          accent="sky"
        />
        <StatCard
          title="Accepted Offers"
          value={summary.Accepted}
          subtitle={`${summary.Rejected} rejected`}
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Search & Status Filter Pills */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs mb-6 space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search applications by job title, company, or location..."
              className="w-full text-sm focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
          >
            Filter
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((status) => {
            const count = status === 'All' ? summary.total : summary[status] ?? 0;
            const isActive = activeStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setActiveStatus(status)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                    isActive ? 'bg-indigo-500 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Applications List */}
      {loading ? (
        <LoadingSpinner label="Loading your applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={
            activeStatus === 'All' && !searchQuery
              ? 'No Applications Submitted Yet'
              : 'No Matching Applications'
          }
          description={
            activeStatus === 'All' && !searchQuery
              ? 'Explore open jobs and submit your first application to track progress here.'
              : 'Try clearing your status filter or search query.'
          }
          action={
            activeStatus === 'All' && !searchQuery ? (
              <Link
                to="/candidate/jobs"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                Find Jobs to Apply
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveStatus('All');
                  setSearchQuery('');
                  loadApplications('All', '');
                }}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Show All Applications
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const job = app.jobId;
            const canWithdraw = !['Accepted', 'Rejected'].includes(app.status);
            const isExpanded = Boolean(expandedHistory[app._id]);

            return (
              <div
                key={app._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {job?._id ? (
                        <Link
                          to={`/candidate/jobs/${job._id}`}
                          className="text-lg font-bold text-slate-900 hover:text-indigo-600 transition"
                        >
                          {job.title}
                        </Link>
                      ) : (
                        <span className="text-lg font-bold text-slate-900">
                          Job Listing Unavailable
                        </span>
                      )}
                      <StatusBadge status={app.status} />
                      {job?.sourcePlatform && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          <Globe className="w-3 h-3" />
                          {job.sourcePlatform}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm font-medium text-slate-600">
                      {job?.companyName || 'Company'}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-500">
                      {job?.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {job.location}
                        </span>
                      )}
                      {job?.employmentType && (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                          {job.employmentType}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Applied {new Date(app.appliedAt || app.createdAt).toLocaleDateString()}
                      </span>
                      {app.resumeId?.originalFileName && (
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-slate-400" />
                          {app.resumeId.originalFileName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-700">
                      {app.matchingPercentage ?? 0}% Skill Match
                    </span>
                    <div className="flex items-center gap-2">
                      {job?.isExternal && job?.externalUrl && (
                        <a
                          href={job.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <span>External Link</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {canWithdraw && (
                        <button
                          type="button"
                          onClick={() => setWithdrawTarget(app)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Withdraw</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {app.coverNote && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Your Cover Note:</span>{' '}
                    {app.coverNote}
                  </div>
                )}

                {app.interviewDetails?.date && (
                  <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4 text-xs text-violet-900 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-violet-600" />
                      <span>
                        Interview Scheduled —{' '}
                        {new Date(app.interviewDetails.date).toLocaleString()}
                      </span>
                    </p>
                    {app.interviewDetails.mode && (
                      <p>Mode: {app.interviewDetails.mode}</p>
                    )}
                    {app.interviewDetails.meetingLink && (
                      <p>
                        Link:{' '}
                        <a
                          href={app.interviewDetails.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="underline font-semibold"
                        >
                          {app.interviewDetails.meetingLink}
                        </a>
                      </p>
                    )}
                    {app.interviewDetails.notes && <p>Notes: {app.interviewDetails.notes}</p>}
                  </div>
                )}

                {app.statusHistory?.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => toggleHistory(app._id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      <span>
                        {isExpanded ? 'Hide Status Timeline' : 'View Status Timeline'} (
                        {app.statusHistory.length})
                      </span>
                    </button>

                    {isExpanded && (
                      <ul className="mt-3 space-y-2 border-l-2 border-indigo-200 pl-3.5 text-xs text-slate-600">
                        {app.statusHistory.map((item, idx) => (
                          <li key={idx}>
                            <span className="font-semibold text-slate-900">{item.status}</span>{' '}
                            <span className="text-slate-400">
                              • {new Date(item.changedAt).toLocaleString()}
                            </span>
                            {item.note && <p className="text-slate-500 mt-0.5">{item.note}</p>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw Application?"
        message={`Are you sure you want to withdraw your application for "${withdrawTarget?.jobId?.title || 'this job'}"? This removes it from the recruiter's queue.`}
        confirmText="Withdraw Application"
        loading={withdrawing}
        onConfirm={handleConfirmWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />
    </div>
  );
}

export default MyApplications;
