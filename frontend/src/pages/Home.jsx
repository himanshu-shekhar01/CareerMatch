import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Upload,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  FileSearch,
  Target,
  ClipboardCheck,
  BarChart3,
  ShieldCheck,
  Users,
  Building2,
  Briefcase,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import api from '../services/api';
import { useAuth, getDashboardPathByRole } from '../context/AuthContext';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Upload Your PDF Resume',
    description: 'Upload an existing PDF resume. CareerMatch validates the file signature and extracts text securely.',
    icon: Upload,
  },
  {
    step: '02',
    title: 'Review & Correct Extracted Data',
    description: 'Inspect detected skills, education, and experience. Edit anything manually without losing your changes.',
    icon: SlidersHorizontal,
  },
  {
    step: '03',
    title: 'See Transparent Skill Matches',
    description: 'Compare your verified skills against each job’s required skills to see exact match percentages and skill gaps.',
    icon: Sparkles,
  },
  {
    step: '04',
    title: 'Apply & Track Every Stage',
    description: 'Submit applications with one click and follow status updates from Applied to Interview Scheduled.',
    icon: ClipboardCheck,
  },
];

const PLATFORM_FEATURES = [
  {
    title: 'Rule-Based Resume Analyzer',
    description: 'Extracts contact details, normalized technical skills, education, and experience from PDF resumes without paid APIs.',
    icon: FileSearch,
  },
  {
    title: 'Missing Skill Gap Detection',
    description: 'Highlights exact skills you already meet and the specific skills needed to become a stronger fit.',
    icon: Target,
  },
  {
    title: 'Transparent Match Formula',
    description: 'Every match score is explainable: matched required skills divided by total required skills.',
    icon: Sparkles,
  },
  {
    title: 'Application Status Tracking',
    description: 'Candidates track Applied, Under Review, Shortlisted, Interview Scheduled, Accepted, and Rejected stages.',
    icon: ClipboardCheck,
  },
  {
    title: 'Recruiter Screening Pipeline',
    description: 'Recruiters filter applicants by skills, review authorized resumes, update statuses, and record interview details.',
    icon: Users,
  },
  {
    title: 'Live MongoDB Analytics',
    description: 'Interactive Recharts dashboards powered by real database metrics for candidates, recruiters, and admins.',
    icon: BarChart3,
  },
];

function Home() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    const fetchPublicStats = async () => {
      try {
        const res = await api.get('/stats/public');
        setStats(res.data?.data || null);
      } catch {
        setStats(null);
      } finally {
        setStatsLoading(false);
      }
    };

    fetchPublicStats();
  }, []);

  const handleJobSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    const queryString = params.toString();
    navigate(queryString ? `/jobs?${queryString}` : '/jobs');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* 1. Navigation Bar */}
      <Navbar />

      <main className="flex-1">
        {/* 2. Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white pt-16 pb-20 sm:pt-24 sm:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-200 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI-Assisted Job Portal &amp; Resume Analyzer</span>
                </span>

                <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-tight">
                  Find the Right Job. Build the Right Future.
                </h1>

                <p className="mt-5 text-lg text-slate-600 max-w-2xl leading-relaxed">
                  Upload your resume, discover opportunities that match your skills, and take the next step in your career.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to="/jobs"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 transition shadow-sm"
                  >
                    <span>Explore Jobs</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to={isAuthenticated && user ? getDashboardPathByRole(user.role) : '/register'}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <span>{isAuthenticated ? 'Go to Dashboard' : 'Get Started'}</span>
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    PDF Resume Skill Extraction
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Transparent Match Scores
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Missing Skill Insights
                  </span>
                </div>
              </div>

              {/* Hero Preview Card */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        Sample Match Breakdown
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-slate-900">Backend Developer (Node.js)</h2>
                    </div>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-sm font-bold text-emerald-700">
                      60% Match
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5">
                      <span>Required Skill Overlap (3 of 5)</span>
                      <span>60%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full w-3/5 rounded-full bg-indigo-600" />
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                        Matched Skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {['Node.js', 'Express.js', 'MongoDB'].map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                        Missing Skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {['Docker', 'Redis'].map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <p className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
                    Illustrative preview: CareerMatch computes skill overlap transparently and never hides missing requirements.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Job Search Section */}
        <section className="py-10 bg-slate-50 border-y border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <form
              onSubmit={handleJobSearch}
              className="rounded-2xl bg-white p-3 shadow-sm border border-slate-200 flex flex-col md:flex-row gap-3"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Job title, keyword, or skill (e.g. React, Node.js)"
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <div className="md:w-64 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location or Remote"
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition cursor-pointer shrink-0"
              >
                Search Jobs
              </button>
            </form>
          </div>
        </section>

        {/* 4. How CareerMatch Works */}
        <section id="how-it-works" className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">Workflow</p>
              <h2 className="mt-2 text-3xl font-bold text-slate-900">How CareerMatch Works</h2>
              <p className="mt-3 text-slate-600">
                From resume upload to interview scheduling in four transparent steps.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 flex flex-col"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                        Step {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Main Platform Features */}
        <section id="features" className="py-20 bg-slate-50 border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">Capabilities</p>
              <h2 className="mt-2 text-3xl font-bold text-slate-900">Built for Clarity and Speed</h2>
              <p className="mt-3 text-slate-600">
                Every workflow is designed around real skill matching, clean editing, and end-to-end accountability.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {PLATFORM_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                  >
                    <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6 & 7. Benefits for Candidates & Benefits for Recruiters */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div
              id="candidates"
              className="rounded-2xl border border-slate-200 bg-slate-50/60 p-8 flex flex-col justify-between"
            >
              <div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                  <Users className="w-4 h-4" />
                  <span>For Candidates</span>
                </div>
                <h2 className="mt-4 text-2xl font-bold text-slate-900">
                  Stop Guessing Which Roles Fit Your Resume
                </h2>
                <ul className="mt-5 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Auto-extract skills, education, and contact info from PDF resumes.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Edit and refine parsed details without losing manual corrections.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>See exact matching percentages and missing skills before applying.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Track every application status and interview schedule in one dashboard.</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
                >
                  <span>Join as Candidate</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div
              id="recruiters"
              className="rounded-2xl border border-slate-200 bg-slate-50/60 p-8 flex flex-col justify-between"
            >
              <div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">
                  <Building2 className="w-4 h-4" />
                  <span>For Recruiters</span>
                </div>
                <h2 className="mt-4 text-2xl font-bold text-slate-900">
                  Find Verified Technical Talent Faster
                </h2>
                <ul className="mt-5 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Publish and manage job listings with structured skill requirements.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Filter applicants by detected technical skills and view profiles.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Authorized resume access with full ownership checks on every endpoint.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>Shortlist, reject, and schedule interviews with real-time analytics.</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition"
                >
                  <span>Hire with CareerMatch</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 8. Live Statistics Section (Backed by MongoDB) */}
        <section className="py-16 bg-slate-900 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Live Platform Metrics
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold">Real Database Activity</h2>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Active Candidates', value: stats?.candidates ?? 0, icon: Users },
                { label: 'Registered Recruiters', value: stats?.recruiters ?? 0, icon: Building2 },
                { label: 'Active Job Openings', value: stats?.activeJobs ?? 0, icon: Briefcase },
                { label: 'Applications Tracked', value: stats?.applications ?? 0, icon: ShieldCheck },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="rounded-2xl bg-slate-800/70 border border-slate-700 p-6 text-center"
                  >
                    <Icon className="w-6 h-6 text-indigo-400 mx-auto mb-3" />
                    <p className="text-3xl font-bold">
                      {statsLoading ? '...' : item.value}
                    </p>
                    <p className="mt-1 text-sm text-slate-300">{item.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 9. Call-to-Action Section */}
        <section className="py-20 bg-indigo-600 text-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Ready to Match Your Skills with the Right Opportunity?
            </h2>
            <p className="mt-4 text-indigo-100 text-lg max-w-2xl mx-auto">
              Create your free CareerMatch account in seconds—whether you are looking for your next role or hiring skilled developers.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 transition"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/jobs"
                className="rounded-xl border border-indigo-400 px-6 py-3.5 text-sm font-semibold text-white hover:bg-indigo-500 transition"
              >
                Browse Open Roles
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer */}
      <Footer />
    </div>
  );
}

export default Home;
