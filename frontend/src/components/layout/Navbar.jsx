import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, Menu, X, ArrowRight, LogOut } from 'lucide-react';
import { useAuth, getDashboardPathByRole } from '../../context/AuthContext';

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 text-slate-900 shrink-0">
          <span className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
            <Briefcase className="w-5 h-5" />
          </span>
          <span className="text-xl font-bold tracking-tight">CareerMatch</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="/#how-it-works" className="hover:text-indigo-600 transition">
            How It Works
          </a>
          <a href="/#features" className="hover:text-indigo-600 transition">
            Features
          </a>
          <a href="/#candidates" className="hover:text-indigo-600 transition">
            Candidates
          </a>
          <a href="/#recruiters" className="hover:text-indigo-600 transition">
            Recruiters
          </a>
          <Link to="/jobs" className="hover:text-indigo-600 transition">
            Explore Jobs
          </Link>
        </nav>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isAuthenticated && user ? (
            <>
              <Link
                to={getDashboardPathByRole(user.role)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition shadow-xs"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
            <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-indigo-600">
              How It Works
            </a>
            <a href="/#features" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-indigo-600">
              Features
            </a>
            <a href="/#candidates" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-indigo-600">
              For Candidates
            </a>
            <a href="/#recruiters" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-indigo-600">
              For Recruiters
            </a>
            <Link to="/jobs" onClick={() => setMobileOpen(false)} className="py-1.5 hover:text-indigo-600">
              Explore Jobs
            </Link>
          </div>

          <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
            {isAuthenticated && user ? (
              <>
                <Link
                  to={getDashboardPathByRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Go to Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
