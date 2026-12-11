import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  FolderClosed,
  Users,
  Sparkles,
  Clock,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import recruiterService from '../../services/recruiterService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';

function RecruiterDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await recruiterService.getDashboardSummary();
        setSummary(res.data || null);
      } catch {
        setSummary(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalJobs = summary?.totalJobs ?? 0;
  const activeCount = summary?.activeJobs ?? 0;
  const closedCount = summary?.closedJobs ?? 0;
  const totalApplications = summary?.totalApplications ?? 0;
  const shortlistedCount = summary?.Shortlisted ?? 0;
  const pendingCount = summary?.pending ?? 0;

  return (
    <div>
      <PageHeader
        title={`Recruiter Workspace — ${user?.name || 'Recruiter'}`}
        description="Manage job postings, review matched applicants, and coordinate interviews."
        action={
          <Link
            to="/recruiter/post-job"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post a Job</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <StatCard
          title="Total Jobs Posted"
          value={loading ? '...' : totalJobs}
          subtitle="Live from MongoDB"
          icon={Briefcase}
          accent="indigo"
        />
        <StatCard
          title="Active Jobs"
          value={loading ? '...' : activeCount}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Closed Jobs"
          value={loading ? '...' : closedCount}
          icon={FolderClosed}
          accent="slate"
        />
        <StatCard
          title="Total Applications"
          value={loading ? '...' : totalApplications}
          subtitle="Across all job postings"
          icon={Users}
          accent="sky"
        />
        <StatCard
          title="Shortlisted Candidates"
          value={loading ? '...' : shortlistedCount}
          icon={Sparkles}
          accent="indigo"
        />
        <StatCard
          title="Pending Applications"
          value={loading ? '...' : pendingCount}
          subtitle="Applied, Review, Interview"
          icon={Clock}
          accent="amber"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { label: 'Company Profile', to: '/recruiter/company' },
            { label: 'Post a New Job', to: '/recruiter/post-job' },
            { label: 'Manage Jobs', to: '/recruiter/jobs' },
            { label: 'View Applicants', to: '/recruiter/applicants' },
            { label: 'Candidate Search', to: '/recruiter/candidates' },
            { label: 'Recruiter Analytics', to: '/recruiter/analytics' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 transition"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default RecruiterDashboard;
