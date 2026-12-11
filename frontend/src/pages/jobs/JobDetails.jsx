import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  Clock,
  Calendar,
  Building2,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  AlertCircle,
  ExternalLink,
  Globe,
  ClipboardCheck,
  Loader2,
  Send,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ResumeFitReport from '../../components/resume/ResumeFitReport';
import jobService from '../../services/jobService';
import resumeService from '../../services/resumeService';
import applicationService from '../../services/applicationService';
import { resolveAssetUrl } from '../../utils/assetUrl';
import { useAuth } from '../../context/AuthContext';

function JobDetails({ insideDashboard = false }) {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();

  const [job, setJob] = useState(null);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [match, setMatch] = useState(null);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fitEvaluation, setFitEvaluation] = useState(null);
  const [evaluatingFit, setEvaluatingFit] = useState(false);
  const [fitError, setFitError] = useState('');

  const [showApplyForm, setShowApplyForm] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState('');

  const isCandidate = user?.role === 'candidate';
  const backPath = insideDashboard ? '/candidate/jobs' : '/jobs';

  useEffect(() => {
    const loadJob = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await jobService.getJobById(id);
        setJob(res.data?.job || null);
        setCompanyProfile(res.data?.companyProfile || null);
        setMatch(res.data?.match || null);
        setApplication(res.data?.application || null);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load job details.');
      } finally {
        setLoading(false);
      }
    };
    loadJob();
  }, [id]);

  const handleToggleSave = async () => {
    if (!job) return;
    try {
      const res = await jobService.toggleSaveJob(job._id);
      setJob((prev) => ({ ...prev, isSaved: res.data?.isSaved }));
    } catch {
      // Ignore quietly
    }
  };

  const handleEvaluateResumeFit = async () => {
    if (!job) return;
    setEvaluatingFit(true);
    setFitError('');
    try {
      const res = await resumeService.evaluateResumeFit({ jobId: job._id });
      setFitEvaluation(res.data?.evaluation || null);
    } catch (err) {
      setFitError(err.response?.data?.message || 'Failed to evaluate resume selection fit.');
    } finally {
      setEvaluatingFit(false);
    }
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    if (!job) return;
    setApplying(true);
    setApplyError('');
    setApplySuccess('');
    try {
      const res = await applicationService.applyToJob({
        jobId: job._id,
        coverNote,
      });
      setApplication(res.data?.application || null);
      setShowApplyForm(false);
      setCoverNote('');
      setApplySuccess(
        job.isExternal
          ? 'External job application added to My Applications!'
          : 'Application submitted successfully!'
      );
    } catch (err) {
      setApplyError(err.response?.data?.message || 'Unable to submit application.');
    } finally {
      setApplying(false);
    }
  };

  const isExpired = job && new Date(job.applicationDeadline) < new Date();
  const canAcceptApplications = job && job.status === 'Active' && !isExpired;

  const content = (
    <div className={insideDashboard ? 'max-w-4xl' : 'max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10'}>
      <Link
        to={backPath}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Jobs</span>
      </Link>

      {loading && <LoadingSpinner label="Loading job details..." />}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && job && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="h-14 w-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 overflow-hidden">
                  {job.companyLogo || companyProfile?.companyLogo ? (
                    <img
                      src={resolveAssetUrl(job.companyLogo || companyProfile?.companyLogo)}
                      alt={job.companyName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="w-7 h-7" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        job.isExternal
                          ? 'border-sky-200 bg-sky-50 text-sky-700'
                          : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      {job.sourcePlatform || 'CareerMatch'}
                    </span>
                    <StatusBadge status={job.status} />
                  </div>
                  <p className="mt-1 text-base font-medium text-slate-600">{job.companyName}</p>
                </div>
              </div>

              {isCandidate && (
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                    job.isSaved
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {job.isSaved ? (
                    <BookmarkCheck className="w-4 h-4" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                  <span>{job.isSaved ? 'Saved' : 'Save Job'}</span>
                </button>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs">
              <div>
                <p className="text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Location
                </p>
                <p className="mt-1 font-semibold text-slate-900">{job.location}</p>
              </div>
              <div>
                <p className="text-slate-500 flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5" /> Type
                </p>
                <p className="mt-1 font-semibold text-slate-900">{job.employmentType}</p>
              </div>
              <div>
                <p className="text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Experience
                </p>
                <p className="mt-1 font-semibold text-slate-900">{job.experience}</p>
              </div>
              <div>
                <p className="text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Deadline
                </p>
                <p className="mt-1 font-semibold text-slate-900">
                  {new Date(job.applicationDeadline).toLocaleDateString()}
                </p>
              </div>
            </div>

            {job.salaryRange && (job.salaryRange.min > 0 || job.salaryRange.max > 0) && (
              <p className="mt-4 text-sm text-slate-700">
                <span className="font-semibold">Compensation:</span> {job.salaryRange.currency}{' '}
                {job.salaryRange.min.toLocaleString()} – {job.salaryRange.max.toLocaleString()}
              </p>
            )}

            <div className="mt-6">
              <h2 className="text-base font-bold text-slate-900 mb-2">Job Description</h2>
              <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                {job.description}
              </p>
            </div>

            {companyProfile && (companyProfile.description || companyProfile.website || companyProfile.industry) && (
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 text-xs text-slate-600">
                <p className="text-sm font-bold text-slate-900">
                  About {companyProfile.companyName || job.companyName}
                </p>
                <div className="flex flex-wrap gap-3 text-slate-500">
                  {companyProfile.industry && <span>Industry: {companyProfile.industry}</span>}
                  {companyProfile.companySize && <span>Size: {companyProfile.companySize}</span>}
                  {companyProfile.website && (
                    <a
                      href={companyProfile.website}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      Website
                    </a>
                  )}
                </div>
                {companyProfile.description && (
                  <p className="pt-1 leading-relaxed">{companyProfile.description}</p>
                )}
              </div>
            )}

            <div className="mt-6">
              <h2 className="text-base font-bold text-slate-900 mb-2.5">Required Technical Skills</h2>
              {job.requiredSkills?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {job.requiredSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No specific technical skills listed.</p>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              {!isAuthenticated ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to="/login"
                    className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
                  >
                    Sign In as Candidate to Analyze Resume &amp; Apply
                  </Link>
                  {job.isExternal && job.externalUrl && (
                    <a
                      href={job.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      <span>Apply on {job.sourcePlatform || 'External Site'}</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ) : isCandidate ? (
                <div className="w-full space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    {application ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Applied</span>
                        </span>
                        <StatusBadge status={application.status} />
                        <Link
                          to="/candidate/applications"
                          className="text-sm font-semibold text-indigo-600 hover:underline"
                        >
                          Track in My Applications
                        </Link>
                      </div>
                    ) : canAcceptApplications ? (
                      <button
                        type="button"
                        onClick={() => setShowApplyForm((p) => !p)}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>
                          {job.isExternal ? 'Track Application in CareerMatch' : 'Apply Now'}
                        </span>
                      </button>
                    ) : (
                      <span className="text-sm font-semibold text-rose-600">
                        This job is closed or past its application deadline.
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={handleEvaluateResumeFit}
                      disabled={evaluatingFit}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
                    >
                      {evaluatingFit ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ClipboardCheck className="w-4 h-4" />
                      )}
                      <span>
                        {evaluatingFit
                          ? 'Evaluating Resume...'
                          : 'Check Selection Verdict & Improvement Feedback'}
                      </span>
                    </button>

                    {job.isExternal && job.externalUrl && (
                      <a
                        href={job.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-5 py-2.5 text-sm font-semibold text-sky-800 hover:bg-sky-100 transition"
                      >
                        <span>Apply on {job.sourcePlatform || 'External Site'}</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  {applySuccess && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{applySuccess}</span>
                    </div>
                  )}

                  {applyError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{applyError}</span>
                    </div>
                  )}

                  {showApplyForm && !application && canAcceptApplications && (
                    <form
                      onSubmit={handleSubmitApplication}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                    >
                      <label className="block text-xs font-semibold text-slate-700">
                        Cover Note / Message to Recruiter (optional)
                      </label>
                      <textarea
                        rows={3}
                        maxLength={2000}
                        value={coverNote}
                        onChange={(e) => setCoverNote(e.target.value)}
                        placeholder="Highlight relevant skills, projects, or availability..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowApplyForm(false)}
                          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={applying}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                        >
                          {applying ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>{applying ? 'Submitting...' : 'Confirm & Submit Application'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {fitError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{fitError}</span>
            </div>
          )}

          {fitEvaluation && <ResumeFitReport evaluation={fitEvaluation} />}

          {/* Transparent Match Analysis Card for logged-in Candidates */}
          {isCandidate && match && (
            <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-base font-bold text-slate-900">Your Skill Match Analysis</h2>
                </div>
                <span className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-sm font-bold text-indigo-700">
                  {match.matchingPercentage}% Match
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mb-3">
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{ width: `${match.matchingPercentage}%` }}
                />
              </div>

              <p className="text-xs text-slate-600 mb-4">{match.explanation}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-2">
                    Matched Skills ({match.matchedSkills?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.matchedSkills?.length > 0 ? (
                      match.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">None yet</span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider mb-2">
                    Missing Skills ({match.missingSkills?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.missingSkills?.length > 0 ? (
                      match.missingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-700"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-emerald-600 font-medium">
                        You meet all listed skills!
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (insideDashboard) {
    return content;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">{content}</main>
      <Footer />
    </div>
  );
}

export default JobDetails;
