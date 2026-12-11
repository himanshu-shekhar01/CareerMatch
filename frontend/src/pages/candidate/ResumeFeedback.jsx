import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  Briefcase,
  FileEdit,
  Loader2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import jobService from '../../services/jobService';
import resumeService from '../../services/resumeService';
import PageHeader from '../../components/common/PageHeader';
import ResumeFitReport from '../../components/resume/ResumeFitReport';

function ResumeFeedback() {
  const [mode, setMode] = useState('existing'); // 'existing' | 'custom'
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [loadingJobs, setLoadingJobs] = useState(true);

  const [customJob, setCustomJob] = useState({
    title: '',
    companyName: '',
    sourcePlatform: 'LinkedIn',
    location: '',
    experience: '0-2 years',
    externalUrl: '',
    description: '',
  });

  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');
  const [evaluation, setEvaluation] = useState(null);

  useEffect(() => {
    const loadJobs = async () => {
      try {
        const res = await jobService.getJobs({ limit: 40, sort: 'newest' });
        const list = res.data?.jobs || [];
        setJobs(list);
        if (list.length > 0) {
          setSelectedJobId(list[0]._id);
        } else {
          setMode('custom');
        }
      } catch {
        setMode('custom');
      } finally {
        setLoadingJobs(false);
      }
    };
    loadJobs();
  }, []);

  const handleEvaluate = async (e) => {
    e.preventDefault();
    setError('');
    setEvaluation(null);

    if (mode === 'existing' && !selectedJobId) {
      setError('Please select a job posting or switch to Paste External Job.');
      return;
    }

    if (mode === 'custom') {
      if (!customJob.title.trim() || customJob.description.trim().length < 20) {
        setError('Please enter a job title and paste a job description (at least 20 characters).');
        return;
      }
    }

    setEvaluating(true);
    try {
      const payload =
        mode === 'existing'
          ? { jobId: selectedJobId }
          : { customJob };

      const res = await resumeService.evaluateResumeFit(payload);
      setEvaluation(res.data?.evaluation || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to evaluate resume readiness.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="Resume Fit & Selection Feedback"
        description="Check whether your resume is ready to get shortlisted for a job—and get a personalized learning & resume-improvement plan if gaps remain."
        action={
          <Link
            to="/candidate/resume"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <FileText className="w-4 h-4" />
            <span>Update My Resume</span>
          </Link>
        }
      />

      {/* Mode Switcher */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('existing')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
              mode === 'existing'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Select From Job Board ({jobs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
              mode === 'custom'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileEdit className="w-4 h-4" />
            <span>Paste Any Job (LinkedIn / Unstop / Indeed / Naukri)</span>
          </button>
        </div>

        <form onSubmit={handleEvaluate} className="space-y-4">
          {mode === 'existing' ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Choose Target Job (CareerMatch &amp; Synced External Platforms)
              </label>
              {loadingJobs ? (
                <p className="text-sm text-slate-500">Loading available jobs...</p>
              ) : jobs.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  No jobs are synced or posted yet. Visit{' '}
                  <Link to="/candidate/jobs" className="font-semibold underline">
                    Find Jobs
                  </Link>{' '}
                  to sync external platform jobs, or switch to{' '}
                  <button
                    type="button"
                    onClick={() => setMode('custom')}
                    className="font-semibold underline cursor-pointer"
                  >
                    Paste Any Job
                  </button>
                  .
                </div>
              ) : (
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  {jobs.map((job) => (
                    <option key={job._id} value={job._id}>
                      [{job.sourcePlatform || 'CareerMatch'}] {job.title} — {job.companyName} ({job.location})
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Job Title *</label>
                  <input
                    required
                    value={customJob.title}
                    onChange={(e) => setCustomJob((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Full Stack Developer Intern"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company</label>
                  <input
                    value={customJob.companyName}
                    onChange={(e) => setCustomJob((p) => ({ ...p, companyName: e.target.value }))}
                    placeholder="e.g. Razorpay, Swiggy"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Platform</label>
                  <select
                    value={customJob.sourcePlatform}
                    onChange={(e) => setCustomJob((p) => ({ ...p, sourcePlatform: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Unstop">Unstop</option>
                    <option value="Indeed">Indeed</option>
                    <option value="Naukri">Naukri.com</option>
                    <option value="Internshala">Internshala</option>
                    <option value="Glassdoor">Glassdoor</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Experience Required</label>
                  <input
                    value={customJob.experience}
                    onChange={(e) => setCustomJob((p) => ({ ...p, experience: e.target.value }))}
                    placeholder="e.g. 0-2 years / Fresher"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Original Job Link (optional)</label>
                  <input
                    value={customJob.externalUrl}
                    onChange={(e) => setCustomJob((p) => ({ ...p, externalUrl: e.target.value }))}
                    placeholder="https://www.linkedin.com/jobs/..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Description &amp; Requirements *
                </label>
                <textarea
                  rows={5}
                  required
                  value={customJob.description}
                  onChange={(e) => setCustomJob((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Paste the full job description and required skills from LinkedIn, Unstop, Indeed, or Naukri..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={evaluating || (mode === 'existing' && jobs.length === 0)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
            >
              {evaluating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ClipboardCheck className="w-4 h-4" />
              )}
              <span>
                {evaluating ? 'Analyzing Resume & Job...' : 'Analyze Resume & Check Selection'}
              </span>
            </button>
          </div>
        </form>
      </div>

      {evaluation && <ResumeFitReport evaluation={evaluation} />}
    </div>
  );
}

export default ResumeFeedback;
