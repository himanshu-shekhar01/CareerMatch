import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Upload,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Globe,
  MapPin,
} from 'lucide-react';
import recruiterService from '../../services/recruiterService';
import { resolveAssetUrl } from '../../utils/assetUrl';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';

function CompanyProfile() {
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [syncJobs, setSyncJobs] = useState(true);

  const [formData, setFormData] = useState({
    companyName: '',
    industry: '',
    website: '',
    location: '',
    companySize: '',
    foundedYear: '',
    companyLogo: '',
    linkedin: '',
    description: '',
  });

  useEffect(() => {
    const loadCompany = async () => {
      try {
        const res = await recruiterService.getCompanyProfile();
        const company = res.data?.company;
        if (company) {
          setFormData({
            companyName: company.companyName || '',
            industry: company.industry || '',
            website: company.website || '',
            location: company.location || '',
            companySize: company.companySize || '',
            foundedYear: company.foundedYear || '',
            companyLogo: company.companyLogo || '',
            linkedin: company.linkedin || '',
            description: company.description || '',
          });
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load company profile.');
      } finally {
        setLoading(false);
      }
    };
    loadCompany();
  }, []);

  const handleLogoUpload = async (file) => {
    if (!file) return;
    setError('');
    setSuccess('');

    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setError('Please upload a PNG, JPG, or WEBP logo image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Logo image must be under 2 MB.');
      return;
    }

    setUploadingLogo(true);
    try {
      const res = await recruiterService.uploadCompanyLogo(file);
      const logoUrl = res.data?.companyLogo || '';
      setFormData((prev) => ({ ...prev, companyLogo: logoUrl }));
      setSuccess('Company logo uploaded and applied to your job listings.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload company logo.');
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.companyName.trim()) {
      setError('Company name is required.');
      return;
    }

    setSaving(true);
    try {
      const res = await recruiterService.saveCompanyProfile({
        ...formData,
        syncJobs,
      });
      const jobsUpdated = res.data?.jobsUpdated || 0;
      setSuccess(
        syncJobs && jobsUpdated > 0
          ? `Company profile saved and branding synced across ${jobsUpdated} posted job(s).`
          : 'Company profile saved successfully.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save company profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading company profile..." />;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Company Profile"
        description="Maintain your organization details and logo for automatic branding across posted job listings."
      />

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

      {/* Company Logo Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600 flex items-center justify-center overflow-hidden shrink-0">
            {formData.companyLogo ? (
              <img
                src={resolveAssetUrl(formData.companyLogo)}
                alt={formData.companyName || 'Company Logo'}
                className="h-full w-full object-cover"
              />
            ) : (
              <Building2 className="w-8 h-8" />
            )}
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {formData.companyName || 'Your Organization'}
            </h2>
            <p className="text-xs text-slate-500">
              PNG, JPG, or WEBP up to 2 MB. Automatically appears on your job cards.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handleLogoUpload(e.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingLogo}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
          >
            {uploadingLogo ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
          </button>
        </div>
      </div>

      {/* Company Details Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Company Name *
            </label>
            <input
              required
              value={formData.companyName}
              onChange={(e) => setFormData((p) => ({ ...p, companyName: e.target.value }))}
              placeholder="Acme Tech Pvt Ltd"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Industry</label>
            <input
              value={formData.industry}
              onChange={(e) => setFormData((p) => ({ ...p, industry: e.target.value }))}
              placeholder="Software & Cloud Services"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Headquarters / Location
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2.5">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={formData.location}
                onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
                placeholder="Bengaluru, India"
                className="w-full text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Website</label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2.5">
              <Globe className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={formData.website}
                onChange={(e) => setFormData((p) => ({ ...p, website: e.target.value }))}
                placeholder="https://acmetech.example.com"
                className="w-full text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Company Size</label>
            <select
              value={formData.companySize}
              onChange={(e) => setFormData((p) => ({ ...p, companySize: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="">Select size</option>
              <option value="1-10 employees">1-10 employees</option>
              <option value="11-50 employees">11-50 employees</option>
              <option value="51-200 employees">51-200 employees</option>
              <option value="201-500 employees">201-500 employees</option>
              <option value="500+ employees">500+ employees</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Founded Year</label>
            <input
              value={formData.foundedYear}
              onChange={(e) => setFormData((p) => ({ ...p, foundedYear: e.target.value }))}
              placeholder="2021"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Logo Image URL (optional)
            </label>
            <input
              value={formData.companyLogo}
              onChange={(e) => setFormData((p) => ({ ...p, companyLogo: e.target.value }))}
              placeholder="https://... or upload above"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              LinkedIn Page
            </label>
            <input
              value={formData.linkedin}
              onChange={(e) => setFormData((p) => ({ ...p, linkedin: e.target.value }))}
              placeholder="https://linkedin.com/company/..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            About the Company
          </label>
          <textarea
            rows={4}
            value={formData.description}
            onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describe your company mission, products, engineering culture, and benefits..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={syncJobs}
            onChange={(e) => setSyncJobs(e.target.checked)}
          />
          <span>
            Automatically apply updated company name and logo across my existing posted jobs
          </span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save Company Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default CompanyProfile;
