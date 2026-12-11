import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  BarChart3,
  Briefcase,
  Users,
  Sparkles,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  PlusCircle,
} from 'lucide-react';
import recruiterService from '../../services/recruiterService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const STATUS_COLORS = {
  Applied: '#0ea5e9',
  'Under Review': '#f59e0b',
  Shortlisted: '#6366f1',
  'Interview Scheduled': '#8b5cf6',
  Accepted: '#10b981',
  Rejected: '#f43f5e',
};

function RecruiterAnalytics() {
  const [days, setDays] = useState(14);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async (targetDays = days) => {
    setLoading(true);
    setError('');
    try {
      const res = await recruiterService.getAnalytics({ days: targetDays });
      setAnalytics(res.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load recruiter analytics.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadAnalytics(days);
  }, [days]);

  const overview = analytics?.overview || {
    totalJobs: 0,
    activeJobs: 0,
    closedJobs: 0,
    totalApplications: 0,
    shortlistedPipeline: 0,
    shortlistRate: 0,
    avgMatchScore: 0,
  };

  const pieData = (analytics?.statusBreakdown || []).filter((item) => item.count > 0);
  const jobPerformance = analytics?.jobPerformance || [];
  const applicationTrend = analytics?.applicationTrend || [];
  const skillDemand = analytics?.skillDemand || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruiter Analytics"
        description="Live job performance, pipeline conversion, and skill-demand visualizations powered by MongoDB aggregations."
        action={
          <div className="flex items-center gap-2.5">
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
            >
              <option value={7}>Last 7 Days</option>
              <option value={14}>Last 14 Days</option>
              <option value={30}>Last 30 Days</option>
            </select>
            <button
              type="button"
              onClick={() => loadAnalytics(days)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Aggregating recruiter analytics..." />
      ) : (
        <>
          {/* Top KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Jobs Posted"
              value={overview.totalJobs}
              subtitle={`${overview.activeJobs} active • ${overview.closedJobs} closed`}
              icon={Briefcase}
              accent="indigo"
            />
            <StatCard
              title="Total Applications"
              value={overview.totalApplications}
              subtitle="Across all your postings"
              icon={Users}
              accent="sky"
            />
            <StatCard
              title="Shortlist / Conversion"
              value={`${overview.shortlistRate}%`}
              subtitle={`${overview.shortlistedPipeline} progressed candidates`}
              icon={TrendingUp}
              accent="emerald"
            />
            <StatCard
              title="Avg. Skill Match"
              value={`${overview.avgMatchScore}%`}
              subtitle="Across received applicants"
              icon={Sparkles}
              accent="amber"
            />
          </div>

          {overview.totalJobs === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No Job Data to Visualize Yet"
              description="Post your first job listing to start tracking applicant pipelines, skill demand, and daily trends."
              action={
                <Link
                  to="/recruiter/post-job"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Post a Job</span>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Line Chart: Daily Applications Trend */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Application Activity Trend ({days} Days)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Daily volume of submitted applications across your job postings.
                  </p>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={applicationTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line
                        type="monotone"
                        dataKey="applications"
                        name="Applications"
                        stroke="#4f46e5"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Chart: Pipeline Status Breakdown */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Applicant Pipeline by Status
                  </h2>
                  <p className="text-xs text-slate-500">
                    Distribution of candidates across hiring stages.
                  </p>
                </div>
                {pieData.length === 0 ? (
                  <div className="h-72 flex items-center justify-center text-sm text-slate-400">
                    No applications received yet.
                  </div>
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="count"
                          nameKey="status"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={90}
                          paddingAngle={3}
                        >
                          {pieData.map((entry) => (
                            <Cell
                              key={entry.status}
                              fill={STATUS_COLORS[entry.status] || '#64748b'}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Bar Chart: Job Performance */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Job Posting Performance
                  </h2>
                  <p className="text-xs text-slate-500">
                    Total applicants vs progressed/shortlisted candidates per job.
                  </p>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={jobPerformance} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="title" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="applicants" name="Applicants" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="shortlisted" name="Shortlisted+" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Bar Chart: Top Required Skills vs Applicant Matches */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Skill Demand vs Applicant Coverage
                  </h2>
                  <p className="text-xs text-slate-500">
                    Most requested skills across your jobs compared with matched applicant skills.
                  </p>
                </div>
                {skillDemand.length === 0 ? (
                  <div className="h-72 flex items-center justify-center text-sm text-slate-400">
                    Add required skills to your job postings to track skill demand.
                  </div>
                ) : (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={skillDemand} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="skill" tick={{ fontSize: 11, fill: '#64748b' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="jobDemand" name="Jobs Requiring Skill" fill="#6366f1" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="applicantMatches" name="Applicant Matches" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default RecruiterAnalytics;
