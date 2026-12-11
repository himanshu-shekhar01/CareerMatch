import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { useAuth, getDashboardPathByRole } from '../../context/AuthContext';

function AdminSetup() {
  const navigate = useNavigate();
  const { setupAdmin, user, isAuthenticated } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    setupSecret: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.name.trim().length < 2) {
      setError('Administrator name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (formData.password.length < 8) {
      setError('Admin password must be at least 8 characters long.');
      return;
    }
    if (!formData.setupSecret.trim()) {
      setError('Enter the ADMIN_SETUP_SECRET from backend/.env.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await setupAdmin({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        setupSecret: formData.setupSecret,
      });
      navigate(getDashboardPathByRole(created?.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Admin provisioning failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 text-slate-900">
          <span className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <span className="text-2xl font-bold tracking-tight">CareerMatch</span>
        </Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Administrator Setup</h1>
        <p className="mt-2 text-sm text-slate-600">
          Provision an authorized platform administrator using your server setup secret.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-10">
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                placeholder="Platform Administrator"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="admin@careermatch.local"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Password (min 8 characters)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Strong admin password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Admin Setup Secret (<code>ADMIN_SETUP_SECRET</code>)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={formData.setupSecret}
                  onChange={(e) => setFormData((p) => ({ ...p, setupSecret: e.target.value }))}
                  placeholder="Server ADMIN_SETUP_SECRET"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>{submitting ? 'Creating Admin...' : 'Create Administrator Account'}</span>
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Already have an admin account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default AdminSetup;
