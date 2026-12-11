import { Link } from 'react-router-dom';
import {
  MapPin,
  Briefcase,
  Clock,
  Calendar,
  Bookmark,
  BookmarkCheck,
  ArrowRight,
  Building2,
  ExternalLink,
  Globe,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { resolveAssetUrl } from '../../utils/assetUrl';

function formatSalary(salaryRange) {
  if (!salaryRange || (!salaryRange.min && !salaryRange.max)) return 'Salary not disclosed';
  const currency = salaryRange.currency || 'INR';
  if (salaryRange.min && salaryRange.max) {
    return `${currency} ${salaryRange.min.toLocaleString()} – ${salaryRange.max.toLocaleString()}`;
  }
  return `${currency} ${(salaryRange.min || salaryRange.max).toLocaleString()}`;
}

function JobCard({
  job,
  match = null,
  detailsBasePath = '/jobs',
  showBookmark = false,
  onToggleSave,
}) {
  const matchScore = match?.matchingPercentage;
  const hasMatch = typeof matchScore === 'number';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-indigo-300 transition flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-12 w-12 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 overflow-hidden">
              {job.companyLogo ? (
                <img
                  src={resolveAssetUrl(job.companyLogo)}
                  alt={job.companyName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building2 className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <Link
                to={`${detailsBasePath}/${job._id}`}
                className="text-lg font-bold text-slate-900 hover:text-indigo-600 transition line-clamp-1"
              >
                {job.title}
              </Link>
              <p className="text-sm font-medium text-slate-600">{job.companyName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                job.isExternal
                  ? 'border-sky-200 bg-sky-50 text-sky-700'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-700'
              }`}
            >
              <Globe className="w-3 h-3" />
              {job.sourcePlatform || 'CareerMatch'}
            </span>
            <StatusBadge status={job.status} />
            {showBookmark && onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(job._id)}
                className={`p-2 rounded-xl border transition cursor-pointer ${
                  job.isSaved
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-600'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
                aria-label={job.isSaved ? 'Unsave job' : 'Save job'}
              >
                {job.isSaved ? (
                  <BookmarkCheck className="w-4 h-4" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
            {job.employmentType}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {job.experience || '0-2 years'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            Apply by {new Date(job.applicationDeadline).toLocaleDateString()}
          </span>
        </div>

        <p className="mt-3 text-sm text-slate-600 line-clamp-2">{job.description}</p>

        {/* Match Progress Bar when available */}
        {hasMatch && (
          <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-700">Skill Match Overlap</span>
              <span
                className={
                  matchScore >= 70
                    ? 'text-emerald-700'
                    : matchScore >= 40
                    ? 'text-indigo-700'
                    : 'text-amber-700'
                }
              >
                {matchScore}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  matchScore >= 70
                    ? 'bg-emerald-600'
                    : matchScore >= 40
                    ? 'bg-indigo-600'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${matchScore}%` }}
              />
            </div>

            {match.explanation && (
              <p className="mt-2 text-xs text-slate-500">{match.explanation}</p>
            )}

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {(match.matchedSkills || []).map((skill) => (
                <span
                  key={`matched-${skill}`}
                  className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-medium text-emerald-700"
                >
                  ✓ {skill}
                </span>
              ))}
              {(match.missingSkills || []).map((skill) => (
                <span
                  key={`missing-${skill}`}
                  className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-medium text-amber-700"
                >
                  Missing: {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Required Skills */}
        {!hasMatch && (job.requiredSkills || []).length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {job.requiredSkills.slice(0, 6).map((skill) => (
              <span
                key={skill}
                className="rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
            {job.requiredSkills.length > 6 && (
              <span className="text-xs text-slate-500 self-center">
                +{job.requiredSkills.length - 6} more
              </span>
            )}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-700">
          {formatSalary(job.salaryRange)}
        </span>

        <div className="flex items-center gap-2">
          {job.isExternal && job.externalUrl && (
            <a
              href={job.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <span>Apply</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <Link
            to={`${detailsBasePath}/${job._id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default JobCard;
