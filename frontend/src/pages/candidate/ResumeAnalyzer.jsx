import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  Download,
  ExternalLink,
  RefreshCw,
  Trash2,
  Plus,
  X,
  Save,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  Loader2,
  RotateCcw,
  ClipboardCheck,
} from 'lucide-react';
import resumeService from '../../services/resumeService';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import StatCard from '../../components/common/StatCard';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  skills: [],
  education: [],
  experience: [],
  projects: [],
  certifications: [],
};

const toEditableForm = (data = {}) => ({
  fullName: data.fullName || '',
  email: data.email || '',
  phone: data.phone || '',
  skills: Array.isArray(data.skills) ? [...data.skills] : [],
  education: Array.isArray(data.education) ? data.education.map((e) => ({ ...e })) : [],
  experience: Array.isArray(data.experience) ? data.experience.map((e) => ({ ...e })) : [],
  projects: Array.isArray(data.projects) ? data.projects.map((p) => ({ ...p })) : [],
  certifications: Array.isArray(data.certifications)
    ? data.certifications.map((c) => ({ ...c }))
    : [],
});

function ResumeAnalyzer() {
  const fileInputRef = useRef(null);

  const [resume, setResume] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [overwriteOnReplace, setOverwriteOnReplace] = useState(false);
  const [syncToProfile, setSyncToProfile] = useState(true);
  const [skillInput, setSkillInput] = useState('');
  const [showRawSnapshot, setShowRawSnapshot] = useState(false);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadResume = async () => {
    try {
      const res = await resumeService.getMyResume();
      const loaded = res.data?.resume || null;
      setResume(loaded);
      if (loaded) {
        setFormData(toEditableForm(loaded.correctedData || loaded.extractedData));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load resume details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResume();
  }, []);

  const handleFileUpload = async (file) => {
    if (!file) return;
    setError('');
    setSuccess('');

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Invalid file type. Please upload a PDF document (.pdf).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File is too large. Maximum allowed resume size is 5 MB.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const res = await resumeService.uploadResume(file, {
        onUploadProgress: setUploadProgress,
        overwriteCorrected: overwriteOnReplace,
      });

      const uploadedResume = res.data?.resume;
      setResume(uploadedResume);
      setFormData(toEditableForm(uploadedResume.correctedData || uploadedResume.extractedData));

      if (uploadedResume.analysisStatus === 'scanned_pdf') {
        setSuccess('PDF uploaded, but no selectable text was detected (see warning below).');
      } else if (res.data?.preservedManualCorrections) {
        setSuccess(
          'New PDF uploaded and analyzed. Your previous manual corrections were preserved—check "Raw Extracted" if you want to compare.'
        );
      } else {
        setSuccess('Resume uploaded and analyzed successfully.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload PDF resume.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleReanalyze = async () => {
    setError('');
    setSuccess('');
    setReanalyzing(true);
    try {
      const res = await resumeService.reanalyzeResume(false);
      const updated = res.data?.resume;
      setResume(updated);
      setFormData(toEditableForm(updated.correctedData || updated.extractedData));
      setSuccess(
        updated.hasManualCorrections
          ? 'Re-analysis completed on raw extracted snapshot without overwriting your manual edits.'
          : 'Resume re-analyzed successfully.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to re-analyze resume.');
    } finally {
      setReanalyzing(false);
    }
  };

  const handleResetToExtracted = async () => {
    setResetConfirmOpen(false);
    setError('');
    setSuccess('');
    setReanalyzing(true);
    try {
      const res = await resumeService.reanalyzeResume(true);
      const updated = res.data?.resume;
      setResume(updated);
      setFormData(toEditableForm(updated.extractedData));
      setSuccess('Form reset to raw extracted resume data.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset to extracted data.');
    } finally {
      setReanalyzing(false);
    }
  };

  const handleDeleteResume = async () => {
    if (!resume?._id) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await resumeService.deleteResume(resume._id);
      setResume(null);
      setFormData(EMPTY_FORM);
      setSuccess('Resume deleted successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete resume.');
    } finally {
      setDeleting(false);
      setDeleteConfirmOpen(false);
    }
  };

  const handleSaveCorrections = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await resumeService.saveCorrections({
        ...formData,
        syncToProfile,
      });
      const updated = res.data?.resume;
      setResume(updated);
      setFormData(toEditableForm(updated.correctedData));
      setSuccess(
        syncToProfile
          ? 'Verified resume details saved and synced to your profile.'
          : 'Verified resume details saved.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save resume corrections.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (formData.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput('');
      return;
    }
    setFormData((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setSkillInput('');
  };

  const handleRemoveSkill = (skill) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const addListItem = (key, template) => {
    setFormData((prev) => ({ ...prev, [key]: [...prev[key], template] }));
  };

  const updateListItem = (key, index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: prev[key].map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    }));
  };

  const removeListItem = (key, index) => {
    setFormData((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, idx) => idx !== index),
    }));
  };

  if (loading) {
    return <LoadingSpinner label="Loading Resume Analyzer..." />;
  }

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="Resume Analyzer"
        description="Upload your PDF resume to extract skills and details automatically, then review or edit anything manually."
        action={
          <Link
            to="/candidate/resume-feedback"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Check Job Selection Fit</span>
          </Link>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Upload / Replace Resume Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {resume ? 'Active Resume & Replacement' : 'Upload PDF Resume'}
            </h2>
            <p className="text-xs text-slate-500">
              Only legitimate PDF documents up to 5 MB are accepted (validated via MIME type and PDF header signature).
            </p>
          </div>
          {resume && <StatusBadge status={resume.analysisStatus} />}
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed p-8 text-center transition cursor-pointer ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/60'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
            className="hidden"
          />
          <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
            {uploading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <UploadCloud className="w-6 h-6" />
            )}
          </div>
          <p className="text-sm font-semibold text-slate-900">
            {uploading
              ? `Uploading & Analyzing (${uploadProgress}%)...`
              : resume
              ? 'Click or drag & drop a new PDF to replace your active resume'
              : 'Click to browse or drag & drop your PDF resume here'}
          </p>
          <p className="mt-1 text-xs text-slate-500">PDF only • Max 5 MB • One active resume per candidate</p>

          {uploading && (
            <div className="mt-4 max-w-xs mx-auto h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>

        {resume?.hasManualCorrections && (
          <label className="mt-4 inline-flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={overwriteOnReplace}
              onChange={(e) => setOverwriteOnReplace(e.target.checked)}
            />
            <span>
              If I upload a new PDF, replace my existing manual edits with the newly extracted data
            </span>
          </label>
        )}

        {resume && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 text-indigo-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{resume.originalFileName}</p>
                <p className="text-xs text-slate-500">
                  {(resume.fileSize / 1024).toFixed(1)} KB • Uploaded{' '}
                  {new Date(resume.uploadedAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={resumeService.getResumeUrl(resume._id, false)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Preview</span>
              </a>
              <a
                href={resumeService.getResumeUrl(resume._id, true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
              <button
                type="button"
                onClick={handleReanalyze}
                disabled={reanalyzing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reanalyzing ? 'animate-spin' : ''}`} />
                <span>Re-analyze</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Scanned PDF Warning or Analysis Summary */}
      {resume && (
        <>
          {resume.analysisStatus === 'scanned_pdf' && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex items-start gap-3 text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              <div className="text-sm">
                <p className="font-bold">Scanned / Image-Based PDF Detected</p>
                <p className="mt-1 text-amber-800">{resume.analysisMessage}</p>
              </div>
            </div>
          )}

          {/* Analysis Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Detected Skills"
              value={formData.skills.length}
              subtitle="Verified in form below"
              icon={Sparkles}
              accent="indigo"
            />
            <StatCard
              title="Education Entries"
              value={formData.education.length}
              icon={FileText}
              accent="sky"
            />
            <StatCard
              title="Experience Entries"
              value={formData.experience.length}
              icon={FileText}
              accent="emerald"
            />
            <StatCard
              title="Projects & Certs"
              value={formData.projects.length + formData.certifications.length}
              icon={FileText}
              accent="amber"
            />
          </div>

          {/* Raw Extracted Data Snapshot (Separate from Manual Corrections) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Original Automated Extraction Snapshot
                </h2>
                <p className="text-xs text-slate-500">
                  Stored separately from your verified edits so raw parser results are never mixed with manual corrections.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRawSnapshot((prev) => !prev)}
                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                {showRawSnapshot ? 'Hide Raw Snapshot' : 'Inspect Raw Snapshot'}
              </button>
            </div>

            {showRawSnapshot && (
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-3 text-xs text-slate-600">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <p>
                    <span className="font-semibold text-slate-800">Extracted Name:</span>{' '}
                    {resume.extractedData?.fullName || 'Not detected'}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Extracted Email:</span>{' '}
                    {resume.extractedData?.email || 'Not detected'}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Extracted Phone:</span>{' '}
                    {resume.extractedData?.phone || 'Not detected'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 mb-1.5">
                    Raw Detected Skills ({resume.extractedData?.skills?.length || 0}):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(resume.extractedData?.skills || []).length > 0 ? (
                      resume.extractedData.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-slate-700 font-medium"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400">None detected</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Editable Manual Corrections Form */}
          <form onSubmit={handleSaveCorrections} className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Review &amp; Correct Extracted Information
                  </h2>
                  <p className="text-xs text-slate-500">
                    Edit any field below. Your verified skills will be used for job matching.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Raw Extracted</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    value={formData.fullName}
                    onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                    placeholder="Email from resume"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    value={formData.phone}
                    onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="Phone number"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Technical Skills Editor */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Technical Skills ({formData.skills.length})
                </label>
                <div className="flex gap-2 mb-3">
                  <input
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSkill();
                      }
                    }}
                    placeholder="Add missing skill (e.g. Docker, TypeScript)"
                    className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {formData.skills.length === 0 ? (
                    <p className="text-xs text-slate-400">No skills listed yet.</p>
                  ) : (
                    formData.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          className="text-indigo-500 hover:text-indigo-900 cursor-pointer"
                          aria-label={`Remove ${skill}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Education */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Education</h3>
                <button
                  type="button"
                  onClick={() =>
                    addListItem('education', {
                      degree: '',
                      institution: '',
                      graduationYear: '',
                      grade: '',
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Education</span>
                </button>
              </div>
              {formData.education.map((edu, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-3 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    placeholder="Degree"
                    value={edu.degree}
                    onChange={(e) => updateListItem('education', idx, 'degree', e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs sm:col-span-2"
                  />
                  <input
                    placeholder="Institution"
                    value={edu.institution}
                    onChange={(e) => updateListItem('education', idx, 'institution', e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      placeholder="Year"
                      value={edu.graduationYear}
                      onChange={(e) =>
                        updateListItem('education', idx, 'graduationYear', e.target.value)
                      }
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem('education', idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                      aria-label="Remove education"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Experience */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Experience &amp; Internships</h3>
                <button
                  type="button"
                  onClick={() =>
                    addListItem('experience', {
                      title: '',
                      company: '',
                      duration: '',
                      description: '',
                      isInternship: false,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Experience</span>
                </button>
              </div>
              {formData.experience.map((exp, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-3 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      placeholder="Role / Title"
                      value={exp.title}
                      onChange={(e) => updateListItem('experience', idx, 'title', e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      placeholder="Company"
                      value={exp.company}
                      onChange={(e) => updateListItem('experience', idx, 'company', e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      placeholder="Duration"
                      value={exp.duration}
                      onChange={(e) => updateListItem('experience', idx, 'duration', e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex gap-2 items-start">
                    <textarea
                      rows={2}
                      placeholder="Summary"
                      value={exp.description}
                      onChange={(e) =>
                        updateListItem('experience', idx, 'description', e.target.value)
                      }
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem('experience', idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                      aria-label="Remove experience"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Projects & Certifications */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Projects</h3>
                  <button
                    type="button"
                    onClick={() =>
                      addListItem('projects', { title: '', description: '', techStack: [], link: '' })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Project</span>
                  </button>
                </div>
                {formData.projects.map((proj, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 p-3 space-y-2">
                    <div className="flex gap-2">
                      <input
                        placeholder="Project Title"
                        value={proj.title}
                        onChange={(e) => updateListItem('projects', idx, 'title', e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeListItem('projects', idx)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        aria-label="Remove project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Description"
                      value={proj.description}
                      onChange={(e) =>
                        updateListItem('projects', idx, 'description', e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Certifications</h3>
                  <button
                    type="button"
                    onClick={() =>
                      addListItem('certifications', {
                        name: '',
                        issuer: '',
                        year: '',
                        credentialUrl: '',
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Certification</span>
                  </button>
                </div>
                {formData.certifications.map((cert, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 p-3 space-y-2">
                    <div className="flex gap-2">
                      <input
                        placeholder="Certification Name"
                        value={cert.name}
                        onChange={(e) =>
                          updateListItem('certifications', idx, 'name', e.target.value)
                        }
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeListItem('certifications', idx)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        aria-label="Remove certification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder="Issuer"
                        value={cert.issuer}
                        onChange={(e) =>
                          updateListItem('certifications', idx, 'issuer', e.target.value)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <input
                        placeholder="Year"
                        value={cert.year}
                        onChange={(e) =>
                          updateListItem('certifications', idx, 'year', e.target.value)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={syncToProfile}
                  onChange={(e) => setSyncToProfile(e.target.checked)}
                />
                <span>Sync verified skills &amp; details to My Profile</span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Saving...' : 'Save Verified Resume Data'}</span>
              </button>
            </div>
          </form>
        </>
      )}

      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Delete Active Resume?"
        message="This will permanently delete your uploaded PDF file and extracted resume analysis."
        confirmText="Delete Resume"
        loading={deleting}
        onConfirm={handleDeleteResume}
        onCancel={() => setDeleteConfirmOpen(false)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset to Raw Extracted Data?"
        message="This will replace your current manual edits in the form with the raw parser output."
        confirmText="Reset Form"
        variant="primary"
        onConfirm={handleResetToExtracted}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}

export default ResumeAnalyzer;
