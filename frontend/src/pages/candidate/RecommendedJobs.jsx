import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Info, FileText, User, AlertCircle } from 'lucide-react';
import jobService from '../../services/jobService';
import PageHeader from '../../components/common/PageHeader';
import JobCard from '../../components/jobs/JobCard';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonCard } from '../../components/common/LoadingSpinner';

function RecommendedJobs() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRecommendations = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await jobService.getRecommendedJobs();
      setData(res.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to calculate job recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
  }, []);

  const handleToggleSave = async (jobId) => {
    try {
      const res = await jobService.toggleSaveJob(jobId);
      const isSaved = res.data?.isSaved;
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          recommendations: prev.recommendations.map((rec) =>
            rec.job._id === jobId ? { ...rec, job: { ...rec.job, isSaved } } : rec
          ),
        };
      });
    } catch {
      // Ignore quietly
    }
  };

  const candidateSkills = data?.candidateSkills || [];
  const recommendations = data?.recommendations || [];

  return (
    <div>
      <PageHeader
        title="Recommended Jobs"
        description="Jobs ranked by transparent skill overlap between your verified skills and each role's requirements."
      />

      {data?.disclaimer && (
        <div className="mb-6 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 flex items-start gap-3 text-sm text-indigo-900">
          <Info className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">How Matching Works</p>
            <p className="mt-0.5 text-xs text-indigo-800">{data.disclaimer}</p>
            {candidateSkills.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5 items-center">
                <span className="text-xs font-semibold text-indigo-700 mr-1">Your Verified Skills:</span>
                {candidateSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-white border border-indigo-200 px-2 py-0.5 text-xs font-medium text-indigo-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <SkeletonCard rows={5} />
          <SkeletonCard rows={5} />
        </div>
      ) : candidateSkills.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Add Skills or Analyze Your Resume First"
          description="CareerMatch needs your verified technical skills to calculate match percentages and identify missing skills."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/candidate/resume"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                <FileText className="w-4 h-4" />
                <span>Open Resume Analyzer</span>
              </Link>
              <Link
                to="/candidate/profile"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <User className="w-4 h-4" />
                <span>Edit My Profile</span>
              </Link>
            </div>
          }
        />
      ) : recommendations.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No Active Jobs Available Yet"
          description="Once recruiters publish active job listings with valid deadlines, your personalized match percentages will appear here."
          action={
            <Link
              to="/candidate/jobs"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse Job Board
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {recommendations.map((rec) => (
            <JobCard
              key={rec.job._id}
              job={rec.job}
              match={{
                matchingPercentage: rec.matchingPercentage,
                matchedSkills: rec.matchedSkills,
                missingSkills: rec.missingSkills,
                explanation: rec.explanation,
              }}
              detailsBasePath="/candidate/jobs"
              showBookmark
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default RecommendedJobs;
