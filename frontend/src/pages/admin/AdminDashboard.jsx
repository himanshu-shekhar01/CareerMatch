import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Briefcase, ClipboardList, Building2, ArrowRight, Tags, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import adminService from '../../services/adminService';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';

function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await adminService.getDashboard();
        setStats(res.data || null);
      } catch {
        setStats(null);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div>
      <PageHeader
        title="Platform Administration"
        description={`Signed in as ${user?.name || 'Admin'} — monitor users, jobs, applications, and skill dictionaries.`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <StatCard
          title="Candidates"
          value={loading ? '...' : stats?.candidates ?? 0}
          subtitle="Registered job seekers"
          icon={Users}
          accent="indigo"
        />
        <StatCard
          title="Recruiters"
          value={loading ? '...' : stats?.recruiters ?? 0}
          subtitle="Registered employers"
          icon={Building2}
          accent="sky"
        />
        <StatCard
          title="Active Jobs"
          value={loading ? '...' : stats?.activeJobs ?? 0}
          subtitle={`${stats?.totalJobs ?? 0} total (${stats?.externalJobs ?? 0} external)`}
          icon={Briefcase}
          accent="emerald"
        />
        <StatCard
          title="Applications"
          value={loading ? '...' : stats?.totalApplications ?? 0}
          subtitle="Platform-wide submissions"
          icon={ClipboardList}
          accent="amber"
        />
        <StatCard
          title="Skills Dictionary"
          value={loading ? '...' : stats?.totalSkills ?? 0}
          subtitle="Canonical skills tracked"
          icon={Tags}
          accent="slate"
        />
        <StatCard
          title="Inactive Accounts"
          value={loading ? '...' : stats?.inactiveUsers ?? 0}
          subtitle="Deactivated users"
          icon={ShieldAlert}
          accent="rose"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Administration Modules</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { label: 'Manage Users', to: '/admin/users' },
            { label: 'Moderate Jobs', to: '/admin/jobs' },
            { label: 'Monitor Applications', to: '/admin/applications' },
            { label: 'Skills Dictionary', to: '/admin/skills' },
            { label: 'Reports & Analytics', to: '/admin/analytics' },
            { label: 'Platform Settings', to: '/admin/settings' },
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

export default AdminDashboard;
