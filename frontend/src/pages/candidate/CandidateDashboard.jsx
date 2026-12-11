import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  ClipboardList,
  CheckCircle2,
  Clock,
  XCircle,
  User,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import userService from '../../services/userService';
import applicationService from '../../services/applicationService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';

function CandidateDashboard() {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [appSummary, setAppSummary] = useState({ total: 0, pending: 0, Accepted: 0, Rejected: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSummary = async () => {
      try {
        const [profRes, appRes] = await Promise.allSettled([
          userService.getProfile(),
          applicationService.getMyApplications(),
        ]);
        if (profRes.status === 'fulfilled') {
          setProfileData(profRes.value.data || null);
        }
        if (appRes.status === 'fulfilled' && appRes.value.data?.summary) {
          setAppSummary(appRes.value.data.summary);
        }
      } catch {
        setProfileData(null);
      } finally {
        setLoading(false);
      }
    };
    loadSummary();
  }, []);

  const profileCompletion = profileData?.profileCompletion ?? 0;
  const resumeSummary = profileData?.resumeSummary || null;
  const skills = profileData?.profile?.skills || [];

  const resumeStatusLabel = resumeSummary
    ? resumeSummary.analysisStatus === 'scanned_pdf'
      ? 'Scanned PDF'
      : 'Analyzed'
    : 'Not Uploaded';

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name || 'Candidate'}`}
        description="Track your profile completion, resume analysis, skill matches, and applications."
        action={
          <Link
            to="/candidate/resume"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            <FileText className="w-4 h-4" />
            <span>{resumeSummary ? 'Manage Resume' : 'Analyze Resume'}</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Profile Completion"
          value={loading ? '...' : `${profileCompletion}%`}
          subtitle="Live from your profile"
          icon={User}
          accent="indigo"
        />
        <StatCard
          title="Resume Status"
          value={loading ? '...' : resumeStatusLabel}
          subtitle={resumeSummary ? resumeSummary.originalFileName : 'Upload a PDF resume'}
          icon={FileText}
          accent={resumeSummary ? 'emerald' : 'amber'}
        />
        <StatCard
          title="Technical Skills"
          value={loading ? '...' : skills.length}
          subtitle="Verified profile skills"
          icon={Sparkles}
          accent="sky"
        />
        <StatCard
          title="Total Applications"
          value={loading ? '...' : appSummary.total}
          subtitle="Live from MongoDB"
          icon={ClipboardList}
          accent="slate"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard title="Pending Applications" value={loading ? '...' : appSummary.pending} icon={Clock} accent="amber" />
        <StatCard title="Accepted Applications" value={loading ? '...' : appSummary.Accepted} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Rejected Applications" value={loading ? '...' : appSummary.Rejected} icon={XCircle} accent="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
          <p className="mt-1 text-sm text-slate-500">
            Jump directly to any section of your candidate workspace.
          </p>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Complete My Profile', to: '/candidate/profile' },
              { label: 'Upload PDF Resume', to: '/candidate/resume' },
              { label: 'Check Resume Fit & Prep', to: '/candidate/resume-feedback' },
              { label: 'Browse & Sync Jobs', to: '/candidate/jobs' },
              { label: 'View Recommended Jobs', to: '/candidate/recommended' },
              { label: 'My Applications', to: '/candidate/applications' },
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

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Detected &amp; Verified Skills</h2>
          {skills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.slice(0, 14).map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-700"
                >
                  {skill}
                </span>
              ))}
              {skills.length > 14 && (
                <span className="text-xs text-slate-500 self-center">
                  +{skills.length - 14} more
                </span>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              Upload your PDF resume in Resume Analyzer or add your skills in My Profile so CareerMatch can match you with relevant roles.
            </p>
          )}
          <Link
            to="/candidate/resume"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            <span>Open Resume Analyzer</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default CandidateDashboard;
