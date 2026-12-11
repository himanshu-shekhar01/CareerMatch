import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';

function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center">
                <Briefcase className="w-5 h-5" />
              </span>
              <span className="text-xl font-bold tracking-tight">CareerMatch</span>
            </Link>
            <p className="mt-3 text-sm text-slate-400 max-w-md leading-relaxed">
              An AI-assisted job portal and transparent resume analyzer connecting skilled candidates with recruiters through structured skill matching.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/jobs" className="hover:text-white transition">
                  Explore Jobs
                </Link>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-white transition">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#features" className="hover:text-white transition">
                  Features
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Account</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/login" className="hover:text-white transition">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition">
                  Create Account
                </Link>
              </li>
              <li>
                <a href="/#recruiters" className="hover:text-white transition">
                  For Recruiters
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} CareerMatch. Built with the MERN Stack.</p>
          <p>Transparent Skill Matching &amp; Resume Analysis</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
