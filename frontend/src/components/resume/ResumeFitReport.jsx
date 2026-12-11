import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  BookOpen,
  Wrench,
  Target,
  Sparkles,
  FileText,
  User,
  ExternalLink,
} from 'lucide-react';

function ResumeFitReport({ evaluation }) {
  if (!evaluation) return null;

  const {
    overallScore = 0,
    selected = false,
    verdict = '',
    verdictCode = 'not_selected',
    verdictSummary = '',
    disclaimer = '',
    jobSummary = {},
    breakdown = {},
    matchedSkills = [],
    missingSkills = [],
    skillsToLearn = [],
    resumeImprovements = [],
    preparationRoadmap = [],
    aiEnhanced = false,
    aiCoaching = null,
  } = evaluation;

  const bannerStyles =
    verdictCode === 'likely_selected'
      ? {
          wrap: 'border-emerald-300 bg-emerald-50/80 text-emerald-950',
          badge: 'bg-emerald-600 text-white',
          icon: <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />,
        }
      : verdictCode === 'borderline'
      ? {
          wrap: 'border-amber-300 bg-amber-50/80 text-amber-950',
          badge: 'bg-amber-600 text-white',
          icon: <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />,
        }
      : {
          wrap: 'border-rose-300 bg-rose-50/80 text-rose-950',
          badge: 'bg-rose-600 text-white',
          icon: <XCircle className="w-6 h-6 text-rose-600 shrink-0" />,
        };

  const breakdownItems = [
    breakdown.skills,
    breakdown.experience,
    breakdown.projects,
    breakdown.resumeQuality,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Selection Verdict Banner */}
      <div className={`rounded-2xl border p-6 shadow-xs ${bannerStyles.wrap}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {bannerStyles.icon}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className={`rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${bannerStyles.badge}`}>
                  {selected ? 'Selected / Shortlist Ready' : 'Not Selected Yet'}
                </span>
                <span className="text-xs font-semibold opacity-80">
                  {jobSummary.title} • {jobSummary.companyName} ({jobSummary.sourcePlatform})
                </span>
              </div>
              <h2 className="mt-2 text-xl font-bold">{verdict}</h2>
              <p className="mt-1 text-sm opacity-90">{verdictSummary}</p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-75">Readiness Score</p>
            <p className="text-3xl font-extrabold">{overallScore}%</p>
          </div>
        </div>

        {verdictCode === 'incomplete' && (
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/candidate/resume"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Upload / Fix Resume</span>
            </Link>
            <Link
              to="/candidate/profile"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <User className="w-3.5 h-3.5" />
              <span>Add Profile Skills</span>
            </Link>
          </div>
        )}

        {jobSummary.externalUrl && (
          <div className="mt-4">
            <a
              href={jobSummary.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold underline"
            >
              <span>View Original Listing on {jobSummary.sourcePlatform}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* 4-Part Score Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-4">Selection Score Breakdown</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {breakdownItems.map((item) => (
            <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1.5">
                <span>{item.label}</span>
                <span>Weight {item.weight}%</span>
              </div>
              <p className="text-xl font-bold text-slate-900">{item.score}%</p>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    item.score >= 70
                      ? 'bg-emerald-600'
                      : item.score >= 45
                      ? 'bg-indigo-600'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${item.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Matched & Missing Skills */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2">
              Matched Skills ({matchedSkills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {matchedSkills.length > 0 ? (
                matchedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-white border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                  >
                    ✓ {skill}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">No matching skills detected yet.</span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800 mb-2">
              Missing Skills to Learn ({missingSkills.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {missingSkills.length > 0 ? (
                missingSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-white border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-700"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="text-xs font-semibold text-emerald-700">
                  All detected required skills are covered!
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* What to Learn Next */}
      {skillsToLearn.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Skills to Learn &amp; Practice to Get Selected
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {skillsToLearn.map((item) => (
              <div key={item.skill} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-bold text-slate-900">{item.skill}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      item.priority === 'High'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {item.priority} Priority
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {(item.focusTopics || []).map((topic) => (
                    <li key={topic}>{topic}</li>
                  ))}
                </ul>
                {item.practiceTask && (
                  <p className="mt-2.5 rounded-lg bg-white border border-slate-200 p-2.5 text-xs text-slate-700">
                    <span className="font-semibold text-indigo-700">Practice Goal:</span>{' '}
                    {item.practiceTask}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resume Improvements & Preparation Roadmap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Wrench className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Resume Improvements Needed</h3>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {resumeImprovements.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1 h-2 w-2 rounded-full bg-indigo-500 shrink-0" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Target className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">Step-by-Step Preparation Plan</h3>
          </div>
          <ol className="space-y-2.5 text-sm text-slate-700 list-decimal pl-5">
            {preparationRoadmap.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      {/* Optional Gemini AI Coaching */}
      {aiEnhanced && aiCoaching && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">AI Career Coach Feedback</h3>
          </div>
          {aiCoaching.coachSummary && (
            <p className="text-sm text-slate-700">{aiCoaching.coachSummary}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiCoaching.bulletImprovements?.length > 0 && (
              <div className="rounded-xl bg-white border border-indigo-100 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-2">
                  Tailored Resume Bullet Ideas
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                  {aiCoaching.bulletImprovements.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}
            {aiCoaching.interviewQuestions?.length > 0 && (
              <div className="rounded-xl bg-white border border-indigo-100 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-2">
                  Likely Interview Questions
                </p>
                <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                  {aiCoaching.interviewQuestions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {disclaimer && (
        <p className="text-xs text-slate-500 text-center">{disclaimer}</p>
      )}
    </div>
  );
}

export default ResumeFitReport;
