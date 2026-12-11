import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Briefcase,
  Filter,
  RotateCcw,
  Bookmark,
  RefreshCw,
  Globe,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import JobCard from '../components/jobs/JobCard';
import EmptyState from '../components/common/EmptyState';
import { SkeletonCard } from '../components/common/LoadingSpinner';
import jobService from '../services/jobService';
import { useAuth } from '../context/AuthContext';

function JobsExplore({ insideDashboard = false }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    location: searchParams.get('location') || '',
    skills: searchParams.get('skills') || '',
    experience: searchParams.get('experience') || '',
    employmentType: searchParams.get('employmentType') || '',
    company: searchParams.get('company') || '',
    sourcePlatform: searchParams.get('sourcePlatform') || '',
    jobOrigin: searchParams.get('jobOrigin') || 'all',
    sort: searchParams.get('sort') || 'newest',
    savedOnly: false,
  });

  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showSyncPanel, setShowSyncPanel] = useState(false);
  const [externalSources, setExternalSources] = useState([]);
  const [syncQuery, setSyncQuery] = useState('react developer');
  const [syncLocation, setSyncLocation] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);

  const isCandidate = user?.role === 'candidate';
  const detailsBasePath = insideDashboard ? '/candidate/jobs' : '/jobs';

  const fetchJobs = useCallback(
    async (targetPage = page, activeFilters = filters) => {
      setLoading(true);
      setError('');
      try {
        const res = await jobService.getJobs({
          q: activeFilters.q,
          location: activeFilters.location,
          skills: activeFilters.skills,
          experience: activeFilters.experience,
          employmentType: activeFilters.employmentType,
          company: activeFilters.company,
          sourcePlatform: activeFilters.sourcePlatform,
          jobOrigin: activeFilters.jobOrigin,
          sort: activeFilters.sort,
          savedOnly: activeFilters.savedOnly ? 'true' : 'false',
          page: targetPage,
          limit: 8,
        });
        setJobs(res.data?.jobs || []);
        setPagination(res.data?.pagination || { total: 0, page: 1, totalPages: 1 });
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load jobs.');
      } finally {
        setLoading(false);
      }
    },
    [filters, page]
  );

  useEffect(() => {
    fetchJobs(page, filters);
  }, [page]);

  useEffect(() => {
    jobService
      .getExternalSources()
      .then((res) => setExternalSources(res.data?.sources || []))
      .catch(() => {});
  }, []);

  const handleSyncExternal = async (e) => {
    e.preventDefault();
    setSyncing(true);
    setError('');
    setSyncResult(null);
    try {
      const res = await jobService.syncExternalJobs({
        query: syncQuery,
        location: syncLocation,
        limitPerSource: 10,
      });
      setSyncResult(res.data || null);
      setPage(1);
      await fetchJobs(1, filters);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to sync external platform jobs.');
    } finally {
      setSyncing(false);
    }
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    const nextParams = new URLSearchParams();
    if (filters.q.trim()) nextParams.set('q', filters.q.trim());
    if (filters.location.trim()) nextParams.set('location', filters.location.trim());
    if (filters.skills.trim()) nextParams.set('skills', filters.skills.trim());
    if (filters.employmentType) nextParams.set('employmentType', filters.employmentType);
    if (filters.sourcePlatform) nextParams.set('sourcePlatform', filters.sourcePlatform);
    setSearchParams(nextParams);
    setPage(1);
    fetchJobs(1, filters);
  };

  const handleReset = () => {
    const resetFilters = {
      q: '',
      location: '',
      skills: '',
      experience: '',
      employmentType: '',
      company: '',
      sourcePlatform: '',
      jobOrigin: 'all',
      sort: 'newest',
      savedOnly: false,
    };
    setFilters(resetFilters);
    setSearchParams({});
    setPage(1);
    fetchJobs(1, resetFilters);
  };

  const handleToggleSave = async (jobId) => {
    try {
      const res = await jobService.toggleSaveJob(jobId);
      const isSaved = res.data?.isSaved;
      setJobs((prev) =>
        prev
          .map((job) => (job._id === jobId ? { ...job, isSaved } : job))
          .filter((job) => !(filters.savedOnly && !job.isSaved))
      );
    } catch {
      // Ignore quietly
    }
  };

  const content = (
    <div className={insideDashboard ? '' : 'max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10'}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {filters.savedOnly ? 'Saved Jobs' : 'Explore Open Positions'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {pagination.total} active opening{pagination.total === 1 ? '' : 's'} available
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user && (
            <button
              type="button"
              onClick={() => setShowSyncPanel((p) => !p)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                showSyncPanel
                  ? 'border-sky-600 bg-sky-50 text-sky-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Fetch External Platform Jobs</span>
            </button>
          )}
          {isCandidate && (
            <button
              type="button"
              onClick={() => {
                const next = { ...filters, savedOnly: !filters.savedOnly };
                setFilters(next);
                setPage(1);
                fetchJobs(1, next);
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                filters.savedOnly
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>{filters.savedOnly ? 'Showing Saved Jobs' : 'Saved Jobs'}</span>
            </button>
          )}
        </div>
      </div>

      {/* External Platform Sync Drawer */}
      {showSyncPanel && user && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5 mb-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Sync Live Jobs from External Platforms
              </h2>
              <p className="text-xs text-slate-600">
                Fetch active roles from free public job feeds (Arbeitnow, Jobicy, RemoteOK, Working Nomads, WeWorkRemotely, YC / HN Jobs, Remotive) — no API key needed — plus optional LinkedIn/Indeed/Naukri/Unstop aggregators when keys are set in{' '}
                <code>backend/.env</code>, from LinkedIn, Indeed, Naukri &amp; Unstop aggregators.
              </p>
            </div>
          </div>

          <form onSubmit={handleSyncExternal} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              value={syncQuery}
              onChange={(e) => setSyncQuery(e.target.value)}
              placeholder="Role or skill (e.g. react, python, intern)"
              className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
            <input
              value={syncLocation}
              onChange={(e) => setSyncLocation(e.target.value)}
              placeholder="Location (optional, e.g. India, Remote)"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={syncing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing...' : 'Sync Live Jobs'}</span>
            </button>
          </form>

          {externalSources.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {externalSources.map((src) => (
                <span
                  key={src.id}
                  title={src.description}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    src.configured
                      ? 'border-emerald-200 bg-white text-emerald-700'
                      : 'border-slate-200 bg-white/70 text-slate-500'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      src.configured ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  />
                  <span>{src.name}</span>
                  <span className="opacity-75">
                    ({src.platformsCovered.join(', ')})
                  </span>
                </span>
              ))}
            </div>
          )}

          {syncResult && (
            <div className="rounded-xl border border-emerald-200 bg-white p-3.5 text-xs text-slate-700 space-y-1.5">
              <p className="font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Synced {syncResult.totalFetched} jobs ({syncResult.upsertedCount} new, {syncResult.modifiedCount} updated)
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {(syncResult.providerReports || []).map((rep) => (
                  <span key={rep.provider} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px]">
                    {rep.provider}: {rep.status} ({rep.fetchedCount})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search & Filters */}
      <form
        onSubmit={handleApplyFilters}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs mb-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder="Job title or keyword"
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
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              value={filters.skills}
              onChange={(e) => setFilters((p) => ({ ...p, skills: e.target.value }))}
              placeholder="Skills (comma-separated, e.g. React, Node.js)"
              className="w-full text-sm focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
          <input
            value={filters.company}
            onChange={(e) => setFilters((p) => ({ ...p, company: e.target.value }))}
            placeholder="Company name"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={filters.sourcePlatform}
            onChange={(e) => setFilters((p) => ({ ...p, sourcePlatform: e.target.value }))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Platforms</option>
            <option value="CareerMatch">CareerMatch</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Indeed">Indeed</option>
            <option value="Naukri">Naukri</option>
            <option value="Unstop">Unstop</option>
            <option value="Arbeitnow">Arbeitnow</option>
            <option value="Jobicy">Jobicy</option>
            <option value="RemoteOK">RemoteOK</option>
            <option value="Working Nomads">Working Nomads</option>
            <option value="WeWorkRemotely">WeWorkRemotely</option>
            <option value="YC / HN Jobs">YC / HN Jobs</option>
            <option value="Remotive">Remotive</option>
            <option value="Adzuna">Adzuna</option>
          </select>
          <select
            value={filters.jobOrigin}
            onChange={(e) => setFilters((p) => ({ ...p, jobOrigin: e.target.value }))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">All Sources</option>
            <option value="internal">Recruiter Posted</option>
            <option value="external">External Platforms</option>
          </select>
          <select
            value={filters.employmentType}
            onChange={(e) => setFilters((p) => ({ ...p, employmentType: e.target.value }))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Internship">Internship</option>
            <option value="Contract">Contract</option>
            <option value="Remote">Remote</option>
          </select>
          <select
            value={filters.sort}
            onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="deadline">Sort: Earliest Deadline</option>
          </select>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
              aria-label="Reset filters"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <SkeletonCard rows={4} />
          <SkeletonCard rows={4} />
          <SkeletonCard rows={4} />
          <SkeletonCard rows={4} />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={filters.savedOnly ? 'No Saved Jobs Yet' : 'No Matching Jobs Found'}
          description={
            filters.savedOnly
              ? 'Bookmark jobs you want to revisit later and they will appear here.'
              : 'Try broadening your search keywords, location, or skill filters.'
          }
          action={
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {jobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                match={job.match || null}
                detailsBasePath={detailsBasePath}
                showBookmark={isCandidate}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50 hover:bg-slate-50 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">
                Page <span className="font-semibold text-slate-900">{pagination.page}</span> of{' '}
                {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50 hover:bg-slate-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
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

export default JobsExplore;
