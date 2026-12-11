import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Search,
  Filter,
  FileText,
  Download,
  ExternalLink,
  Calendar,
  MapPin,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Video,
  Save,
  Loader2,
} from 'lucide-react';
import recruiterService from '../../services/recruiterService';
import jobService from '../../services/jobService';
import resumeService from '../../services/resumeService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Accepted',
  'Rejected',
];

function ViewApplicants() {
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [filters, setFilters] = useState({
    jobId: '',
    status: '',
    skills: '',
    minMatch: '',
    q: '',
  });

  const [expandedProfile, setExpandedProfile] = useState({});
  const [editingStatusId, setEditingStatusId] = useState(null);
  const [statusForm, setStatusForm] = useState({
    status: 'Under Review',
    recruiterNotes: '',
    interviewDate: '',
    interviewMode: 'Online',
    meetingLink: '',
    interviewNotes: '',
  });
  const [savingStatus, setSavingStatus] = useState(false);

  const loadApplicants = useCallback(async (activeFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (activeFilters.jobId) params.jobId = activeFilters.jobId;
      if (activeFilters.status) params.status = activeFilters.status;
      if (activeFilters.skills.trim()) params.skills = activeFilters.skills.trim();
      if (activeFilters.minMatch !== '') params.minMatch = activeFilters.minMatch;
      if (activeFilters.q.trim()) params.q = activeFilters.q.trim();

      const res = await recruiterService.getApplicants(params);
      setApplicants(res.data?.applicants || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load applicants.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    jobService
      .getMyRecruiterJobs()
      .then((res) => setJobs(res.data?.jobs || []))
      .catch(() => {});
    loadApplicants(filters);
  }, []);

  const handleApplyFilters = (e) => {
    e.preventDefault();
    loadApplicants(filters);
  };

  const openStatusEditor = (app) => {
    if (editingStatusId === app._id) {
      setEditingStatusId(null);
      return;
    }
    setEditingStatusId(app._id);
    setStatusForm({
      status: app.status || 'Under Review',
      recruiterNotes: app.recruiterNotes || '',
      interviewDate: app.interviewDetails?.date
        ? new Date(app.interviewDetails.date).toISOString().slice(0, 16)
        : '',
      interviewMode: app.interviewDetails?.mode || 'Online',
      meetingLink: app.interviewDetails?.meetingLink || '',
      interviewNotes: app.interviewDetails?.notes || '',
    });
  };

  const handleSaveStatus = async (applicationId) => {
    setSavingStatus(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        status: statusForm.status,
        recruiterNotes: statusForm.recruiterNotes,
      };
      if (statusForm.status === 'Interview Scheduled' || statusForm.interviewDate) {
        payload.interviewDetails = {
          date: statusForm.interviewDate || null,
          mode: statusForm.interviewMode,
          meetingLink: statusForm.meetingLink,
          notes: statusForm.interviewNotes,
        };
      }

      const res = await recruiterService.updateApplicationStatus(applicationId, payload);
      const updated = res.data?.application;
      if (updated) {
        setApplicants((prev) =>
          prev.map((item) =>
            item._id === applicationId
              ? { ...item, ...updated, candidateProfile: item.candidateProfile }
              : item
          )
        );
      }
      setEditingStatusId(null);
      setSuccess('Applicant status updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update applicant status.');
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="View Applicants"
        description="Filter applicants by job, technical skills, and match score, review authorized resumes, and update hiring statuses."
      />

      {/* Filters */}
      <form
        onSubmit={handleApplyFilters}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder="Name, email, or job title"
              className="w-full text-sm focus:outline-none"
            />
          </div>

          <select
            value={filters.jobId}
            onChange={(e) => setFilters((p) => ({ ...p, jobId: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All My Jobs ({jobs.length})</option>
            {jobs.map((job) => (
              <option key={job._id} value={job._id}>
                {job.title}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={filters.skills}
              onChange={(e) => setFilters((p) => ({ ...p, skills: e.target.value }))}
              placeholder="Skills (e.g. React, Node.js)"
              className="w-full text-sm focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              max="100"
              value={filters.minMatch}
              onChange={(e) => setFilters((p) => ({ ...p, minMatch: e.target.value }))}
              placeholder="Min Match %"
              className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Filter
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading applicants..." />
      ) : applicants.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Applicants Found"
          description="No candidate applications match your current filters yet."
        />
      ) : (
        <div className="space-y-4">
          {applicants.map((app) => {
            const profile = app.candidateProfile;
            const isProfileOpen = Boolean(expandedProfile[app._id]);
            const isEditing = editingStatusId === app._id;

            return (
              <div
                key={app._id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-slate-900">
                        {app.candidateId?.name || 'Candidate'}
                      </h2>
                      <StatusBadge status={app.status} />
                      <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                        {app.matchingPercentage ?? 0}% Match
                      </span>
                    </div>

                    <p className="mt-1 text-sm font-medium text-slate-600">
                      Applied for <span className="text-slate-900 font-semibold">{app.jobId?.title}</span>
                      {profile?.headline ? ` • ${profile.headline}` : ''}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-500">
                      {app.candidateId?.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {app.candidateId.email}
                        </span>
                      )}
                      {profile?.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {profile.phone}
                        </span>
                      )}
                      {profile?.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {profile.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Applied {new Date(app.appliedAt || app.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {app.resumeId?._id && (
                      <>
                        <a
                          href={resumeService.getResumeUrl(app.resumeId._id, false)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Preview Resume</span>
                        </a>
                        <a
                          href={resumeService.getResumeUrl(app.resumeId._id, true)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => openStatusEditor(app)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      <span>{isEditing ? 'Close Panel' : 'Update Status / Interview'}</span>
                    </button>
                  </div>
                </div>

                {/* Skills summary */}
                <div className="flex flex-wrap gap-1.5">
                  {(app.matchedSkills || []).map((s) => (
                    <span
                      key={`m-${s}`}
                      className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-medium text-emerald-700"
                    >
                      ✓ {s}
                    </span>
                  ))}
                  {(app.missingSkills || []).map((s) => (
                    <span
                      key={`miss-${s}`}
                      className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-medium text-amber-700"
                    >
                      Missing: {s}
                    </span>
                  ))}
                </div>

                {app.coverNote && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Cover Note:</span> {app.coverNote}
                  </div>
                )}

                {app.interviewDetails?.date && (
                  <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3.5 text-xs text-violet-900 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-violet-600" />
                      <span>
                        Interview: {new Date(app.interviewDetails.date).toLocaleString()} (
                        {app.interviewDetails.mode || 'Online'})
                      </span>
                    </p>
                    {app.interviewDetails.meetingLink && (
                      <p>Link: {app.interviewDetails.meetingLink}</p>
                    )}
                    {app.interviewDetails.notes && <p>Notes: {app.interviewDetails.notes}</p>}
                  </div>
                )}

                {/* Status & Interview Editor */}
                {isEditing && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Application Status
                        </label>
                        <select
                          value={statusForm.status}
                          onChange={(e) =>
                            setStatusForm((p) => ({ ...p, status: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                        >
                          {APPLICATION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Interview Date &amp; Time
                        </label>
                        <input
                          type="datetime-local"
                          value={statusForm.interviewDate}
                          onChange={(e) =>
                            setStatusForm((p) => ({ ...p, interviewDate: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Interview Mode
                        </label>
                        <select
                          value={statusForm.interviewMode}
                          onChange={(e) =>
                            setStatusForm((p) => ({ ...p, interviewMode: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                        >
                          <option value="Online">Online (Video)</option>
                          <option value="Phone">Phone</option>
                          <option value="On-site">On-site</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        value={statusForm.meetingLink}
                        onChange={(e) =>
                          setStatusForm((p) => ({ ...p, meetingLink: e.target.value }))
                        }
                        placeholder="Meeting link or office address (optional)"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        value={statusForm.interviewNotes}
                        onChange={(e) =>
                          setStatusForm((p) => ({ ...p, interviewNotes: e.target.value }))
                        }
                        placeholder="Interview instructions for candidate (optional)"
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>

                    <textarea
                      rows={2}
                      value={statusForm.recruiterNotes}
                      onChange={(e) =>
                        setStatusForm((p) => ({ ...p, recruiterNotes: e.target.value }))
                      }
                      placeholder="Internal recruiter notes..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingStatusId(null)}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingStatus}
                        onClick={() => handleSaveStatus(app._id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                      >
                        {savingStatus ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        <span>{savingStatus ? 'Saving...' : 'Save Update'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Expandable Candidate Profile Details */}
                {profile && (
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedProfile((p) => ({ ...p, [app._id]: !p[app._id] }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 cursor-pointer"
                    >
                      {isProfileOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      <span>
                        {isProfileOpen ? 'Hide Candidate Profile' : 'Inspect Candidate Profile'}
                      </span>
                    </button>

                    {isProfileOpen && (
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700">
                        <div>
                          <p className="font-bold text-slate-900 mb-1">Experience</p>
                          {profile.experience?.length > 0 ? (
                            <ul className="space-y-1.5">
                              {profile.experience.map((exp, i) => (
                                <li key={i}>
                                  <span className="font-semibold">{exp.title}</span> at {exp.company}{' '}
                                  {exp.duration ? `(${exp.duration})` : ''}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-slate-400">No experience listed</p>
                          )}

                          <p className="font-bold text-slate-900 mt-3 mb-1">Education</p>
                          {profile.education?.length > 0 ? (
                            <ul className="space-y-1">
                              {profile.education.map((edu, i) => (
                                <li key={i}>
                                  {edu.degree} — {edu.institution} {edu.graduationYear}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-slate-400">No education listed</p>
                          )}
                        </div>

                        <div>
                          <p className="font-bold text-slate-900 mb-1">Projects</p>
                          {profile.projects?.length > 0 ? (
                            <ul className="space-y-1.5">
                              {profile.projects.map((proj, i) => (
                                <li key={i}>
                                  <span className="font-semibold">{proj.title}</span>
                                  {proj.description ? ` — ${proj.description}` : ''}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-slate-400">No projects listed</p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-3">
                            {profile.linkedin && (
                              <a
                                href={profile.linkedin}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                              >
                                LinkedIn <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {profile.github && (
                              <a
                                href={profile.github}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                              >
                                GitHub <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {profile.portfolio && (
                              <a
                                href={profile.portfolio}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                              >
                                Portfolio <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ViewApplicants;
