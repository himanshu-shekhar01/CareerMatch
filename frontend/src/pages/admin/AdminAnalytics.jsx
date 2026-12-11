import { useCallback, useEffect, useState } from 'react';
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
import { RefreshCw, AlertCircle } from 'lucide-react';
import adminService from '../../services/adminService';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const ROLE_COLORS = ['#4f46e5', '#0ea5e9', '#10b981'];
const APP_COLORS = ['#0ea5e9', '#f59e0b', '#6366f1', '#8b5cf6', '#10b981', '#f43f5e'];

function AdminAnalytics() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async (targetDays = days) => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getAnalytics({ days: targetDays });
      setData(res.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load platform analytics.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadAnalytics(days);
  }, [days]);

  const usersByRole = (data?.usersByRole || []).filter((u) => u.count > 0);
  const applicationsByStatus = (data?.applicationsByStatus || []).filter((a) => a.count > 0);
  const jobsByPlatform = data?.jobsByPlatform || [];
  const dailyTrend = data?.dailyTrend || [];
  const topSkills = data?.topSkills || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Reports & Analytics"
        description="Platform-wide MongoDB aggregation visualizations across users, job sources, and application conversions."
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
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
        <LoadingSpinner label="Aggregating platform analytics..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">
              User &amp; Application Activity ({days} Days)
            </h2>
            <p className="text-xs text-slate-500 mb-4">Daily new registrations and submitted applications.</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="newUsers" name="New Users" stroke="#4f46e5" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="applications" name="Applications" stroke="#10b981" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">Users by Role</h2>
            <p className="text-xs text-slate-500 mb-4">Registered Candidate, Recruiter, and Admin accounts.</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={usersByRole} dataKey="count" nameKey="role" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {usersByRole.map((entry, idx) => (
                      <Cell key={entry.role} fill={ROLE_COLORS[idx % ROLE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">Jobs by Platform Source</h2>
            <p className="text-xs text-slate-500 mb-4">Total vs Active postings per platform.</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={jobsByPlatform} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="platform" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="total" name="Total Jobs" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="active" name="Active Jobs" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">Top Requested Skills &amp; Pipeline</h2>
            <p className="text-xs text-slate-500 mb-4">Most demanded technical skills across platform jobs.</p>
            {topSkills.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topSkills} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="skill" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="jobsCount" name="Jobs Requiring Skill" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : applicationsByStatus.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={applicationsByStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={90}>
                      {applicationsByStatus.map((entry, idx) => (
                        <Cell key={entry.status} fill={APP_COLORS[idx % APP_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center text-sm text-slate-400">
                Post jobs or submit applications to populate skill &amp; status charts.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminAnalytics;
