import { useEffect, useState } from 'react';
import {
  Camera,
  Plus,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import userService from '../../services/userService';
import { resolveAssetUrl } from '../../utils/assetUrl';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';

function CandidateProfile() {
  const { refreshUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [completion, setCompletion] = useState(0);
  const [skillInput, setSkillInput] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    headline: '',
    profilePicture: '',
    linkedin: '',
    github: '',
    portfolio: '',
    skills: [],
    education: [],
    experience: [],
    projects: [],
    certifications: [],
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await userService.getProfile();
        const { user, profile, profileCompletion } = res.data || {};
        setCompletion(profileCompletion ?? 0);
        setFormData({
          name: user?.name || '',
          email: user?.email || '',
          phone: profile?.phone || '',
          location: profile?.location || '',
          headline: profile?.headline || '',
          profilePicture: profile?.profilePicture || '',
          linkedin: profile?.linkedin || '',
          github: profile?.github || '',
          portfolio: profile?.portfolio || '',
          skills: profile?.skills || [],
          education: profile?.education || [],
          experience: profile?.experience || [],
          projects: profile?.projects || [],
          certifications: profile?.certifications || [],
        });
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load profile.');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleFieldChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
    setSuccess('');
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    setError('');
    setSuccess('');
    try {
      const res = await userService.uploadProfilePicture(file);
      setFormData((prev) => ({ ...prev, profilePicture: res.data?.profilePicture || '' }));
      setSuccess('Profile picture updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload profile picture.');
    } finally {
      setUploadingAvatar(false);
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

  const handleRemoveSkill = (skillToRemove) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  const addItem = (key, template) => {
    setFormData((prev) => ({ ...prev, [key]: [...prev[key], template] }));
  };

  const updateItem = (key, index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: prev[key].map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    }));
  };

  const removeItem = (key, index) => {
    setFormData((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await userService.updateProfile(formData);
      setCompletion(res.data?.profileCompletion ?? completion);
      if (res.data?.profile?.skills) {
        setFormData((prev) => ({ ...prev, skills: res.data.profile.skills }));
      }
      await refreshUser();
      setSuccess('Profile saved successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your profile..." />;
  }

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="My Profile"
        description="Keep your contact details, technical skills, education, and projects up to date."
      />

      {/* Profile Completion Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs mb-6">
        <div className="flex items-center justify-between text-sm font-semibold text-slate-800 mb-2">
          <span>Profile Completion</span>
          <span className="text-indigo-600">{completion}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${completion}%` }}
          />
        </div>
      </div>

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

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info & Avatar */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-slate-900">Basic Information</h2>

          <div className="flex flex-wrap items-center gap-5">
            <div className="h-20 w-20 rounded-2xl bg-indigo-50 border border-indigo-100 overflow-hidden flex items-center justify-center text-indigo-600 font-bold text-xl">
              {formData.profilePicture ? (
                <img
                  src={resolveAssetUrl(formData.profilePicture)}
                  alt={formData.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{(formData.name || 'C').charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div>
              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer transition">
                {uploadingAvatar ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                <span>{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </label>
              <p className="mt-1.5 text-xs text-slate-500">PNG, JPG, or WEBP up to 2 MB.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                name="name"
                value={formData.name}
                onChange={handleFieldChange}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleFieldChange}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <input
                name="phone"
                value={formData.phone}
                onChange={handleFieldChange}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
              <input
                name="location"
                value={formData.location}
                onChange={handleFieldChange}
                placeholder="Bengaluru, India"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Professional Headline</label>
            <input
              name="headline"
              value={formData.headline}
              onChange={handleFieldChange}
              placeholder="B.Tech CSE Final Year | Full-Stack MERN Developer"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">LinkedIn URL</label>
              <input
                name="linkedin"
                value={formData.linkedin}
                onChange={handleFieldChange}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">GitHub URL</label>
              <input
                name="github"
                value={formData.github}
                onChange={handleFieldChange}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Portfolio URL</label>
              <input
                name="portfolio"
                value={formData.portfolio}
                onChange={handleFieldChange}
                placeholder="https://yourportfolio.dev"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Technical Skills */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-1">Technical Skills</h2>
          <p className="text-xs text-slate-500 mb-4">
            These skills are normalized automatically and used for job matching.
          </p>

          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="Add a skill (e.g. React, Node.js, MongoDB)"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {formData.skills.length === 0 ? (
              <p className="text-sm text-slate-400">No skills added yet.</p>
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
                    className="text-indigo-500 hover:text-indigo-800 cursor-pointer"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))
            )}
          </div>
        </section>

        {/* Education */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Education</h2>
            <button
              type="button"
              onClick={() =>
                addItem('education', { degree: '', institution: '', graduationYear: '', grade: '' })
              }
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Education</span>
            </button>
          </div>

          {formData.education.map((edu, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
              <input
                placeholder="Degree (e.g. B.Tech CSE)"
                value={edu.degree}
                onChange={(e) => updateItem('education', idx, 'degree', e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="College / University"
                value={edu.institution}
                onChange={(e) => updateItem('education', idx, 'institution', e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Graduation Year (e.g. 2026)"
                value={edu.graduationYear}
                onChange={(e) => updateItem('education', idx, 'graduationYear', e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  placeholder="CGPA / Percentage"
                  value={edu.grade}
                  onChange={(e) => updateItem('education', idx, 'grade', e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeItem('education', idx)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-xl cursor-pointer"
                  aria-label="Remove education"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Work Experience */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Work Experience &amp; Internships</h2>
            <button
              type="button"
              onClick={() =>
                addItem('experience', {
                  title: '',
                  company: '',
                  duration: '',
                  description: '',
                  isInternship: false,
                })
              }
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Experience</span>
            </button>
          </div>

          {formData.experience.map((exp, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  placeholder="Role / Title"
                  value={exp.title}
                  onChange={(e) => updateItem('experience', idx, 'title', e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Company"
                  value={exp.company}
                  onChange={(e) => updateItem('experience', idx, 'company', e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Duration (e.g. May 2025 - Aug 2025)"
                  value={exp.duration}
                  onChange={(e) => updateItem('experience', idx, 'duration', e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Key responsibilities & achievements"
                value={exp.description}
                onChange={(e) => updateItem('experience', idx, 'description', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(exp.isInternship)}
                    onChange={(e) => updateItem('experience', idx, 'isInternship', e.target.checked)}
                  />
                  <span>This was an internship</span>
                </label>
                <button
                  type="button"
                  onClick={() => removeItem('experience', idx)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Projects */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Projects</h2>
            <button
              type="button"
              onClick={() => addItem('projects', { title: '', description: '', techStack: [], link: '' })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Project</span>
            </button>
          </div>

          {formData.projects.map((proj, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="Project Title"
                  value={proj.title}
                  onChange={(e) => updateItem('projects', idx, 'title', e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="GitHub / Live Link"
                  value={proj.link}
                  onChange={(e) => updateItem('projects', idx, 'link', e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Short project summary"
                value={proj.description}
                onChange={(e) => updateItem('projects', idx, 'description', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => removeItem('projects', idx)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Certifications */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Certifications</h2>
            <button
              type="button"
              onClick={() =>
                addItem('certifications', { name: '', issuer: '', year: '', credentialUrl: '' })
              }
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Certification</span>
            </button>
          </div>

          {formData.certifications.map((cert, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                placeholder="Certification Name"
                value={cert.name}
                onChange={(e) => updateItem('certifications', idx, 'name', e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Issuing Organization"
                value={cert.issuer}
                onChange={(e) => updateItem('certifications', idx, 'issuer', e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  placeholder="Year"
                  value={cert.year}
                  onChange={(e) => updateItem('certifications', idx, 'year', e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeItem('certifications', idx)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-xl cursor-pointer"
                  aria-label="Remove certification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving Profile...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default CandidateProfile;
