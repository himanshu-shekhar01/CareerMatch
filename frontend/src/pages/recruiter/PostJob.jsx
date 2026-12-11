import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, X, Save, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import jobService from '../../services/jobService';
import recruiterService from '../../services/recruiterService';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';

function PostJob() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    companyName: '',
    companyLogo: '',
    description: '',
    requiredSkills: [],
    experience: '0-2 years',
    location: '',
    employmentType: 'Full-time',
    salaryMin: '',
    salaryMax: '',
    currency: 'INR',
    applicationDeadline: '',
    status: 'Active',
  });

  useEffect(() => {
    if (!isEditMode) {
      recruiterService
        .getCompanyProfile()
        .then((res) => {
          const company = res.data?.company;
          if (company) {
            setFormData((prev) => ({
              ...prev,
              companyName: prev.companyName || company.companyName || '',
              companyLogo: prev.companyLogo || company.companyLogo || '',
              location: prev.location || company.location || '',
            }));
          }
        })
        .catch(() => {});
      return;
    }

    const loadJob = async () => {
      try {
        const res = await jobService.getJobById(id);
        const job = res.data?.job;
        if (job) {
          setFormData({
            title: job.title || '',
            companyName: job.companyName || '',
            companyLogo: job.companyLogo || '',
            description: job.description || '',
            requiredSkills: job.requiredSkills || [],
            experience: job.experience || '0-2 years',
            location: job.location || '',
            employmentType: job.employmentType || 'Full-time',
            salaryMin: job.salaryRange?.min ? String(job.salaryRange.min) : '',
            salaryMax: job.salaryRange?.max ? String(job.salaryRange.max) : '',
            currency: job.salaryRange?.currency || 'INR',
            applicationDeadline: job.applicationDeadline
              ? new Date(job.applicationDeadline).toISOString().split('T')[0]
              : '',
            status: job.status || 'Active',
          });
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load job posting.');
      } finally {
        setLoading(false);
      }
    };

    loadJob();
  }, [id, isEditMode]);

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (formData.requiredSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput('');
      return;
    }
    setFormData((p) => ({ ...p, requiredSkills: [...p.requiredSkills, trimmed] }));
    setSkillInput('');
  };

  const handleRemoveSkill = (skill) => {
    setFormData((p) => ({
      ...p,
      requiredSkills: p.requiredSkills.filter((s) => s !== skill),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.title.trim().length < 2) {
      setError('Job title must be at least 2 characters.');
      return;
    }
    if (!formData.companyName.trim() || !formData.location.trim()) {
      setError('Company name and location are required.');
      return;
    }
    if (formData.description.trim().length < 20) {
      setError('Job description must be at least 20 characters.');
      return;
    }
    if (!formData.applicationDeadline) {
      setError('Application deadline is required.');
      return;
    }

    const payload = {
      title: formData.title.trim(),
      companyName: formData.companyName.trim(),
      companyLogo: formData.companyLogo.trim(),
      description: formData.description.trim(),
      requiredSkills: formData.requiredSkills,
      experience: formData.experience.trim(),
      location: formData.location.trim(),
      employmentType: formData.employmentType,
      salaryRange: {
        min: Number(formData.salaryMin) || 0,
        max: Number(formData.salaryMax) || 0,
        currency: formData.currency || 'INR',
      },
      applicationDeadline: formData.applicationDeadline,
      status: formData.status,
    };

    setSubmitting(true);
    try {
      if (isEditMode) {
        await jobService.updateJob(id, payload);
        setSuccess('Job posting updated successfully.');
      } else {
        await jobService.createJob(payload);
        setSuccess('Job posting published successfully.');
      }
      setTimeout(() => navigate('/recruiter/jobs'), 700);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save job posting.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading job details..." />;
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={isEditMode ? 'Edit Job Posting' : 'Post a New Job'}
        description="Define clear technical skill requirements so CareerMatch can rank matching candidates accurately."
      />

      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Job Title</label>
            <input
              required
              value={formData.title}
              onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
              placeholder="Full Stack MERN Developer"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
            <input
              required
              value={formData.companyName}
              onChange={(e) => setFormData((p) => ({ ...p, companyName: e.target.value }))}
              placeholder="Acme Tech Pvt Ltd"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
            <input
              required
              value={formData.location}
              onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
              placeholder="Bengaluru / Remote"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Employment Type</label>
            <select
              value={formData.employmentType}
              onChange={(e) => setFormData((p) => ({ ...p, employmentType: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Experience</label>
            <input
              value={formData.experience}
              onChange={(e) => setFormData((p) => ({ ...p, experience: e.target.value }))}
              placeholder="0-2 years / Fresher"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Application Deadline</label>
            <input
              type="date"
              required
              value={formData.applicationDeadline}
              onChange={(e) => setFormData((p) => ({ ...p, applicationDeadline: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Min Salary</label>
            <input
              type="number"
              min="0"
              value={formData.salaryMin}
              onChange={(e) => setFormData((p) => ({ ...p, salaryMin: e.target.value }))}
              placeholder="600000"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Max Salary</label>
            <input
              type="number"
              min="0"
              value={formData.salaryMax}
              onChange={(e) => setFormData((p) => ({ ...p, salaryMax: e.target.value }))}
              placeholder="1200000"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Currency</label>
            <select
              value={formData.currency}
              onChange={(e) => setFormData((p) => ({ ...p, currency: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
        </div>

        {isEditMode && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Job Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
              className="w-full sm:w-48 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="Active">Active</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Required Technical Skills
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
              placeholder="Add required skill (e.g. React, Node.js, MongoDB)"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {formData.requiredSkills.map((skill) => (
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
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Job Description</label>
          <textarea
            rows={5}
            required
            value={formData.description}
            onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describe responsibilities, tech stack, and qualifications (minimum 20 characters)..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/recruiter/jobs')}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{submitting ? 'Saving...' : isEditMode ? 'Update Job' : 'Publish Job'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default PostJob;
