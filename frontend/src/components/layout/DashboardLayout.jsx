import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  LayoutDashboard,
  User,
  FileText,
  Search,
  Sparkles,
  ClipboardList,
  Settings,
  LogOut,
  Building2,
  PlusCircle,
  FolderKanban,
  Users,
  BarChart3,
  ShieldCheck,
  Tags,
  Menu,
  X,
  ClipboardCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ConfirmDialog from '../common/ConfirmDialog';

const NAV_BY_ROLE = {
  candidate: [
    { label: 'Dashboard', to: '/candidate/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', to: '/candidate/profile', icon: User },
    { label: 'Resume Analyzer', to: '/candidate/resume', icon: FileText },
    { label: 'Resume Fit & Prep', to: '/candidate/resume-feedback', icon: ClipboardCheck },
    { label: 'Find Jobs', to: '/candidate/jobs', icon: Search },
    { label: 'Recommended Jobs', to: '/candidate/recommended', icon: Sparkles },
    { label: 'My Applications', to: '/candidate/applications', icon: ClipboardList },
    { label: 'Settings', to: '/candidate/settings', icon: Settings },
  ],
  recruiter: [
    { label: 'Dashboard', to: '/recruiter/dashboard', icon: LayoutDashboard },
    { label: 'Company Profile', to: '/recruiter/company', icon: Building2 },
    { label: 'Post a Job', to: '/recruiter/post-job', icon: PlusCircle },
    { label: 'Manage Jobs', to: '/recruiter/jobs', icon: FolderKanban },
    { label: 'View Applicants', to: '/recruiter/applicants', icon: ClipboardList },
    { label: 'Candidate Search', to: '/recruiter/candidates', icon: Users },
    { label: 'Analytics', to: '/recruiter/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/recruiter/settings', icon: Settings },
  ],
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Users', to: '/admin/users', icon: Users },
    { label: 'Jobs', to: '/admin/jobs', icon: Briefcase },
    { label: 'Applications', to: '/admin/applications', icon: ClipboardList },
    { label: 'Skills Dictionary', to: '/admin/skills', icon: Tags },
    { label: 'Reports & Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ],
};

function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];
  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
      setLogoutDialogOpen(false);
    }
  };

  const renderNavLinks = (onNavigate) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
          <Link to="/" className="flex items-center gap-2.5 text-slate-900">
            <span className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">CareerMatch</span>
          </Link>
        </div>

        {renderNavLinks(undefined)}

        <div className="p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setLogoutDialogOpen(true)}
            className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white flex flex-col h-full shadow-xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2.5 text-slate-900"
              >
                <span className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <Briefcase className="w-5 h-5" />
                </span>
                <span className="text-lg font-bold tracking-tight">CareerMatch</span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderNavLinks(() => setSidebarOpen(false))}

            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  setLogoutDialogOpen(true);
                }}
                className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600 hidden sm:block" />
              <span className="text-sm font-semibold text-slate-700 capitalize">
                {user?.role} Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900 leading-tight">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Sign out of CareerMatch?"
        message="You will need to sign in again to access your dashboard."
        confirmText="Sign Out"
        cancelText="Stay Signed In"
        variant="primary"
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
}

export default DashboardLayout;
