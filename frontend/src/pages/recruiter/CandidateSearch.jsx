import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  MapPin,
  Filter,
  Users,
  ExternalLink,
  FileText,
  Briefcase,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import recruiterService from '../../services/recruiterService';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';

function CandidateSearch() {
  const [candidates, setCandidates] = useState([]);
  const [searchedSkills, setSearchedSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    skills: '',
    location: '',
    q: '',
    hasResume: false,
  });

  const runSearch = useCallback(async (activeFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const res = await recruiterService.searchCandidates({
        skills: activeFilters.skills,
        location: activeFilters.location,
        q: activeFilters.q,
        hasResume: activeFilters.hasResume ? 'true' : 'false',
      });
      setCandidates(res.data?.candidates || []);
      setSearchedSkills(res.data?.searchedSkills || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to search candidates.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    runSearch(filters);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch(filters);
  };

  const handleReset = () => {
    const clean = { skills: '', location: '', q: '', hasResume: false };
    setFilters(clean);
    runSearch(clean);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidate Search"
        description="Discover candidates by verified technical skills, location, and experience."
      />

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={filters.skills}
              onChange={(e) => setFilters((p) => ({ ...p, skills: e.target.value }))}
              placeholder="Skills (comma-separated, e.g. React, Node.js)"
              className="w-full text-sm focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={filters.location}
              onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value }))}
              placeholder="Location (e.g. Bengaluru, Remote)"
              className="w-full text-sm focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder="Name, headline, project, or experience"
              className="w-full text-sm focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={filters.hasResume}
              onChange={(e) => setFilters((p) => ({ ...p, hasResume: e.target.checked }))}
            />
            <span>Only candidates with an uploaded resume</span>
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Search Candidates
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

      {loading ? (
        <LoadingSpinner label="Searching candidates..." />
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Matching Candidates"
          description="Try broadening your skill tags, location, or keyword search."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {candidates.map((cand) => {
            const matchedLower = new Set(
              (cand.matchedRequestedSkills || []).map((s) => s.toLowerCase())
            );

            return (
              <div
                key={cand.candidateId}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{cand.name}</h2>
                    {cand.headline && (
                      <p className="text-sm font-medium text-slate-600">{cand.headline}</p>
                    )}
                    <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-slate-500">
                      {cand.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {cand.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                        {cand.experience?.length || 0} exp • {cand.projects?.length || 0} projects
                      </span>
                      {cand.hasResume && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <FileText className="w-3.5 h-3.5" />
                          Resume on file
                        </span>
                      )}
                    </div>
                  </div>

                  {searchedSkills.length > 0 && (
                    <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-700 shrink-0">
                      {cand.matchCount}/{searchedSkills.length} Matched
                    </span>
                  )}
                </div>

                {cand.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {cand.skills.slice(0, 12).map((skill) => {
                      const isHit = matchedLower.has(skill.toLowerCase());
                      return (
                        <span
                          key={skill}
                          className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                            isHit
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {isHit ? `✓ ${skill}` : skill}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">{cand.email}</span>
                  <div className="flex gap-3">
                    {cand.linkedin && (
                      <a
                        href={cand.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                      >
                        LinkedIn <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {cand.github && (
                      <a
                        href={cand.github}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                      >
                        GitHub <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {cand.portfolio && (
                      <a
                        href={cand.portfolio}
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
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CandidateSearch;
