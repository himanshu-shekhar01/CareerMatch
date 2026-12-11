const Job = require('../models/Job');
const {
  getSkillDictionary,
  extractSkillsFromText,
  normalizeSkillList,
} = require('./skillExtractor');

const DEFAULT_DEADLINE_DAYS = 30;
const FETCH_TIMEOUT_MS = 9000;

const stripHtml = (html = '') => {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<\/(p|div|li|br|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
};

const mapEmploymentType = (raw = '', isRemote = false) => {
  const val = String(raw || '').toLowerCase();
  if (val.includes('intern')) return 'Internship';
  if (val.includes('part')) return 'Part-time';
  if (val.includes('contract') || val.includes('freelance')) return 'Contract';
  if (isRemote || val.includes('remote')) return 'Remote';
  return 'Full-time';
};

const detectPlatformName = (raw = '', fallback = 'External') => {
  const s = String(raw || '').toLowerCase();
  if (s.includes('linkedin')) return 'LinkedIn';
  if (s.includes('unstop') || s.includes('dare2compete')) return 'Unstop';
  if (s.includes('naukri')) return 'Naukri';
  if (s.includes('indeed')) return 'Indeed';
  if (s.includes('internshala')) return 'Internshala';
  if (s.includes('glassdoor')) return 'Glassdoor';
  if (s.includes('wellfound') || s.includes('angel')) return 'Wellfound';
  if (s.includes('remotive')) return 'Remotive';
  if (s.includes('arbeitnow')) return 'Arbeitnow';
  if (s.includes('jobicy')) return 'Jobicy';
  if (s.includes('remoteok')) return 'RemoteOK';
  if (s.includes('working nomads') || s.includes('workingnomads')) return 'Working Nomads';
  if (s.includes('weworkremotely')) return 'WeWorkRemotely';
  if (s.includes('hacker news') || s.includes('yc')) return 'YC / HN Jobs';
  if (s.includes('adzuna')) return 'Adzuna';
  const cleaned = String(raw || '').replace(/^via\s+/i, '').trim();
  return cleaned || fallback;
};

const safeFetchJson = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      Accept: 'application/json',
      'User-Agent': 'CareerMatch-JobAggregator/1.0',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
  }

  return res.json();
};

const safeFetchText = async (url) => {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      Accept: 'application/rss+xml, application/xml, text/xml, text/plain',
      'User-Agent': 'CareerMatch-JobAggregator/1.0',
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
  }

  return res.text();
};

const decodeXmlEntities = (str = '') =>
  String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const extractXmlTag = (xml = '', tagName = '') => {
  const rx = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = xml.match(rx);
  return match ? decodeXmlEntities(match[1]).trim() : '';
};

const buildNormalizedExternalJob = async (raw, dictionary) => {
  const title = String(raw.title || '').trim().slice(0, 120);
  const companyName = String(raw.companyName || 'Hiring Company').trim().slice(0, 120);
  const plainDesc = stripHtml(raw.description || '');
  const description =
    plainDesc.length >= 20
      ? plainDesc.slice(0, 6000)
      : `${title} at ${companyName} (${raw.location || 'Remote'}). View full details on ${raw.sourcePlatform}.`;

  const textForSkills = `${title}\n${description}\n${(raw.tags || []).join(' ')}`;
  const extracted = await extractSkillsFromText(textForSkills, dictionary);
  const combinedSkills = await normalizeSkillList(
    [...(raw.explicitSkills || []), ...extracted, ...(raw.tags || [])].slice(0, 20),
    dictionary
  );

  // Keep tags that are either in dictionary or explicitly provided (avoid noisy generic words)
  const dictLower = new Set(dictionary.map((d) => d.name.toLowerCase()));
  const cleanSkills = combinedSkills.filter(
    (s) => dictLower.has(s.toLowerCase()) || (raw.explicitSkills || []).includes(s)
  );

  const deadline =
    raw.deadline && !Number.isNaN(new Date(raw.deadline).getTime())
      ? new Date(raw.deadline)
      : new Date(Date.now() + DEFAULT_DEADLINE_DAYS * 24 * 60 * 60 * 1000);

  return {
    recruiterId: null,
    isExternal: true,
    sourcePlatform: detectPlatformName(raw.sourcePlatform, 'External'),
    externalId: String(raw.externalId || '').trim().slice(0, 200),
    externalUrl: String(raw.externalUrl || '').trim(),
    syncedAt: new Date(),
    title: title.length >= 2 ? title : 'Software Role',
    companyName,
    companyLogo: String(raw.companyLogo || '').trim(),
    description,
    requiredSkills: cleanSkills,
    experience: String(raw.experience || 'Not specified').trim().slice(0, 60),
    location: String(raw.location || 'Remote').trim().slice(0, 120),
    employmentType: mapEmploymentType(raw.employmentType, raw.isRemote),
    salaryRange: {
      min: Number(raw.salaryMin) || 0,
      max: Number(raw.salaryMax) || 0,
      currency: String(raw.currency || 'USD').trim().slice(0, 10),
    },
    applicationDeadline: deadline,
    status: 'Active',
  };
};

const fetchFromRemotive = async ({ query = '', limit = 15 }) => {
  const params = new URLSearchParams();
  if (query.trim()) params.set('search', query.trim());
  params.set('limit', String(Math.min(30, Math.max(5, limit))));

  const data = await safeFetchJson(`https://remotive.com/api/remote-jobs?${params.toString()}`);
  return (data.jobs || []).slice(0, limit).map((job) => ({
    sourcePlatform: 'Remotive',
    externalId: String(job.id),
    externalUrl: job.url || '',
    title: job.title,
    companyName: job.company_name,
    companyLogo: job.company_logo || '',
    description: job.description || '',
    tags: Array.isArray(job.tags) ? job.tags : [],
    location: job.candidate_required_location || 'Remote',
    employmentType: job.job_type || 'Remote',
    isRemote: true,
  }));
};

const fetchFromArbeitnow = async ({ query = '', location = '', limit = 15 }) => {
  const data = await safeFetchJson('https://www.arbeitnow.com/api/job-board-api');
  const qLower = query.trim().toLowerCase();
  const locLower = location.trim().toLowerCase();

  const filtered = (data.data || []).filter((job) => {
    const hay = `${job.title} ${job.company_name} ${job.description} ${(job.tags || []).join(' ')}`.toLowerCase();
    const matchesQ = !qLower || qLower.split(/\s+/).some((tok) => hay.includes(tok));
    const matchesLoc =
      !locLower ||
      String(job.location || '').toLowerCase().includes(locLower) ||
      (locLower === 'remote' && job.remote);
    return matchesQ && matchesLoc;
  });

  return filtered.slice(0, limit).map((job) => ({
    sourcePlatform: 'Arbeitnow',
    externalId: String(job.slug),
    externalUrl: job.url || '',
    title: job.title,
    companyName: job.company_name,
    description: job.description || '',
    tags: Array.isArray(job.tags) ? job.tags : [],
    location: job.location || (job.remote ? 'Remote' : 'Europe / Remote'),
    employmentType: Array.isArray(job.job_types) ? job.job_types[0] : 'Full-time',
    isRemote: Boolean(job.remote),
  }));
};

const fetchFromJobicy = async ({ query = '', location = '', limit = 15 }) => {
  const params = new URLSearchParams({
    count: String(Math.min(25, Math.max(5, limit))),
  });
  if (query.trim()) params.set('tag', query.trim().split(/\s+/)[0]);

  const data = await safeFetchJson(`https://jobicy.com/api/v2/remote-jobs?${params.toString()}`);
  const locLower = location.trim().toLowerCase();

  const results = (data.jobs || []).filter((job) => {
    if (!locLower) return true;
    const geo = String(job.jobGeo || '').toLowerCase();
    return geo.includes(locLower) || geo.includes('anywhere') || locLower === 'remote';
  });

  return results.slice(0, limit).map((job) => ({
    sourcePlatform: 'Jobicy',
    externalId: String(job.id),
    externalUrl: job.url || '',
    title: job.jobTitle,
    companyName: job.companyName || 'Company',
    companyLogo: job.companyLogo || '',
    description: job.jobDescription || job.jobExcerpt || '',
    location: job.jobGeo || 'Remote',
    experience: job.jobLevel || 'Not specified',
    employmentType: Array.isArray(job.jobType) ? job.jobType[0] : job.jobType || 'Remote',
    isRemote: true,
    salaryMin: Number(job.salaryMin) || 0,
    salaryMax: Number(job.salaryMax) || 0,
    currency: job.salaryCurrency || 'USD',
    deadline: job.expiryDate || null,
  }));
};

const fetchFromJSearch = async ({ query = 'software developer', location = '', limit = 15 }) => {
  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) return null;

  const host = process.env.JSEARCH_RAPIDAPI_HOST || 'jsearch.p.rapidapi.com';
  const searchQuery = [query.trim() || 'software developer', location.trim()].filter(Boolean).join(' in ');
  const url = `https://${host}/search?query=${encodeURIComponent(searchQuery)}&page=1&num_pages=1`;

  const data = await safeFetchJson(url, {
    headers: {
      'x-rapidapi-key': apiKey,
      'x-rapidapi-host': host,
    },
  });

  return (data.data || []).slice(0, limit).map((job) => ({
    sourcePlatform: detectPlatformName(job.job_publisher, 'LinkedIn'),
    externalId: String(job.job_id),
    externalUrl: job.job_apply_link || job.job_google_link || '',
    title: job.job_title,
    companyName: job.employer_name || 'Company',
    companyLogo: job.employer_logo || '',
    description: job.job_description || '',
    explicitSkills: Array.isArray(job.job_required_skills) ? job.job_required_skills : [],
    location:
      [job.job_city, job.job_state, job.job_country].filter(Boolean).join(', ') ||
      (job.job_is_remote ? 'Remote' : 'Unspecified'),
    employmentType: job.job_employment_type || 'Full-time',
    isRemote: Boolean(job.job_is_remote),
    salaryMin: job.job_min_salary || 0,
    salaryMax: job.job_max_salary || 0,
    currency: job.job_salary_currency || 'USD',
    deadline: job.job_offer_expiration_datetime_utc || null,
  }));
};

const fetchFromSerpApi = async ({ query = 'software developer', location = 'India', limit = 15 }) => {
  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) return null;

  const params = new URLSearchParams({
    engine: 'google_jobs',
    q: query.trim() || 'software developer',
    api_key: apiKey,
  });
  if (location.trim()) params.set('location', location.trim());

  const data = await safeFetchJson(`https://serpapi.com/search.json?${params.toString()}`);

  return (data.jobs_results || []).slice(0, limit).map((job, idx) => ({
    sourcePlatform: detectPlatformName(job.via, 'Google Jobs'),
    externalId: String(job.job_id || `${job.title}-${job.company_name}-${idx}`),
    externalUrl: job.apply_options?.[0]?.link || job.share_link || '',
    title: job.title,
    companyName: job.company_name || 'Company',
    description: job.description || '',
    location: job.location || location || 'Remote',
    employmentType: (job.extensions || []).join(' '),
  }));
};

const fetchFromRemoteOK = async ({ query = '', location = '', limit = 15 }) => {
  const data = await safeFetchJson('https://remoteok.com/api');
  const qLower = query.trim().toLowerCase();
  const locLower = location.trim().toLowerCase();

  const items = (Array.isArray(data) ? data : []).filter((job) => job && job.id && job.position);
  const filtered = items.filter((job) => {
    const hay = `${job.position} ${job.company || ''} ${job.description || ''} ${(job.tags || []).join(' ')}`.toLowerCase();
    const matchesQ = !qLower || qLower.split(/\s+/).some((tok) => hay.includes(tok));
    const matchesLoc =
      !locLower ||
      String(job.location || 'Remote').toLowerCase().includes(locLower) ||
      locLower === 'remote';
    return matchesQ && matchesLoc;
  });

  return filtered.slice(0, limit).map((job) => ({
    sourcePlatform: 'RemoteOK',
    externalId: String(job.id),
    externalUrl: job.apply_url || job.url || '',
    title: job.position,
    companyName: job.company || 'Company',
    companyLogo: job.company_logo || job.logo || '',
    description: job.description || '',
    tags: Array.isArray(job.tags) ? job.tags : [],
    location: job.location || 'Remote',
    employmentType: 'Remote',
    isRemote: true,
    salaryMin: Number(job.salary_min) || 0,
    salaryMax: Number(job.salary_max) || 0,
    currency: 'USD',
  }));
};

const fetchFromWorkingNomads = async ({ query = '', location = '', limit = 15 }) => {
  const data = await safeFetchJson('https://www.workingnomads.com/api/exposed_jobs/');
  const qLower = query.trim().toLowerCase();
  const locLower = location.trim().toLowerCase();

  const items = Array.isArray(data) ? data : [];
  const filtered = items.filter((job) => {
    const hay = `${job.title || ''} ${job.company_name || ''} ${job.description || ''} ${job.tags || ''}`.toLowerCase();
    const matchesQ = !qLower || qLower.split(/\s+/).some((tok) => hay.includes(tok));
    const matchesLoc =
      !locLower ||
      String(job.location || 'Remote').toLowerCase().includes(locLower) ||
      locLower === 'remote';
    return matchesQ && matchesLoc;
  });

  return filtered.slice(0, limit).map((job, idx) => ({
    sourcePlatform: 'Working Nomads',
    externalId: String(job.url || `${job.title}-${idx}`).slice(0, 200),
    externalUrl: job.url || '',
    title: job.title,
    companyName: job.company_name || 'Company',
    description: job.description || '',
    tags: typeof job.tags === 'string' ? job.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    location: job.location || 'Remote',
    employmentType: 'Remote',
    isRemote: true,
  }));
};

const fetchFromWeWorkRemotely = async ({ query = '', location = '', limit = 15 }) => {
  const xml = await safeFetchText('https://weworkremotely.com/remote-jobs.rss');
  const rawItems = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  const qLower = query.trim().toLowerCase();
  const locLower = location.trim().toLowerCase();

  const parsed = rawItems.map((block, idx) => {
    const rawTitle = extractXmlTag(block, 'title');
    const colonIdx = rawTitle.indexOf(':');
    const companyName = colonIdx > 0 ? rawTitle.slice(0, colonIdx).trim() : 'Company';
    const title = colonIdx > 0 ? rawTitle.slice(colonIdx + 1).trim() : rawTitle;
    const region = extractXmlTag(block, 'region') || 'Remote';
    const skillsRaw = extractXmlTag(block, 'skills');
    const link = extractXmlTag(block, 'link') || extractXmlTag(block, 'guid');
    const jobType = extractXmlTag(block, 'type') || 'Remote';
    const description = extractXmlTag(block, 'description');
    const logoMatch = block.match(/<media:content[^>]*url="([^"]+)"/i);

    return {
      sourcePlatform: 'WeWorkRemotely',
      externalId: String(link || `${rawTitle}-${idx}`).slice(0, 200),
      externalUrl: link,
      title,
      companyName,
      companyLogo: logoMatch ? logoMatch[1] : '',
      description,
      tags: skillsRaw ? skillsRaw.split(',').map((s) => s.trim()).filter(Boolean) : [],
      location: region,
      employmentType: jobType,
      isRemote: true,
    };
  });

  return parsed
    .filter((job) => {
      const hay = `${job.title} ${job.companyName} ${job.description} ${job.tags.join(' ')}`.toLowerCase();
      const matchesQ = !qLower || qLower.split(/\s+/).some((tok) => hay.includes(tok));
      const matchesLoc =
        !locLower ||
        String(job.location || '').toLowerCase().includes(locLower) ||
        locLower === 'remote';
      return matchesQ && matchesLoc;
    })
    .slice(0, limit);
};

const fetchFromHackerNews = async ({ query = '', location = '', limit = 15 }) => {
  const params = new URLSearchParams({
    tags: 'job',
    hitsPerPage: String(Math.min(30, Math.max(10, limit * 2))),
  });
  if (query.trim()) params.set('query', query.trim());

  const data = await safeFetchJson(`https://hn.algolia.com/api/v1/search_by_date?${params.toString()}`);
  const locLower = location.trim().toLowerCase();

  const hits = (data.hits || []).filter((hit) => {
    if (!hit.title) return false;
    if (!locLower) return true;
    return `${hit.title} ${hit.story_text || ''}`.toLowerCase().includes(locLower);
  });

  return hits.slice(0, limit).map((hit) => {
    const rawTitle = String(hit.title || '');
    const hiringSplit = rawTitle.split(/\s+is\s+hiring\s+/i);
    const companyName = hiringSplit.length > 1 ? hiringSplit[0].trim() : 'YC Startup';
    const roleTitle = hiringSplit.length > 1 ? hiringSplit.slice(1).join(' ') : rawTitle;
    const locMatch = rawTitle.match(/\(([^)]+)\)\s*$/);

    return {
      sourcePlatform: 'YC / HN Jobs',
      externalId: String(hit.objectID),
      externalUrl: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
      title: roleTitle.slice(0, 120),
      companyName: companyName.slice(0, 120),
      description:
        hit.story_text ||
        `${rawTitle}. Apply directly on the company's YC / Hacker News job posting link.`,
      location: locMatch ? locMatch[1] : 'Startup / Remote',
      employmentType: 'Full-time',
    };
  });
};

const fetchFromAdzuna = async ({ query = 'developer', location = '', limit = 15 }) => {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return null;

  const country = process.env.ADZUNA_COUNTRY || 'in';
  const params = new URLSearchParams({
    app_id: appId,
    app_key: appKey,
    results_per_page: String(Math.min(25, limit)),
    what: query.trim() || 'software developer',
  });
  if (location.trim()) params.set('where', location.trim());

  const data = await safeFetchJson(
    `https://api.adzuna.com/v1/api/jobs/${encodeURIComponent(country)}/search/1?${params.toString()}`
  );

  return (data.results || []).slice(0, limit).map((job) => ({
    sourcePlatform: 'Adzuna',
    externalId: String(job.id),
    externalUrl: job.redirect_url || '',
    title: job.title,
    companyName: job.company?.display_name || 'Company',
    description: job.description || '',
    location: job.location?.display_name || location || country.toUpperCase(),
    employmentType: job.contract_time || job.contract_type || 'Full-time',
    salaryMin: job.salary_min || 0,
    salaryMax: job.salary_max || 0,
    currency: country === 'in' ? 'INR' : 'USD',
  }));
};

const getExternalSourcesStatus = () => {
  const hasJSearch = Boolean(process.env.RAPIDAPI_KEY);
  const hasSerpApi = Boolean(process.env.SERPAPI_KEY);
  const hasAdzuna = Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);

  return [
    {
      id: 'remotive',
      name: 'Remotive',
      platformsCovered: ['Remotive'],
      configured: true,
      requiresApiKey: false,
      description: 'Free public remote tech job feed (active out-of-the-box).',
    },
    {
      id: 'arbeitnow',
      name: 'Arbeitnow',
      platformsCovered: ['Arbeitnow'],
      configured: true,
      requiresApiKey: false,
      description: 'Free public developer & engineering job board API (active out-of-the-box).',
    },
    {
      id: 'jobicy',
      name: 'Jobicy',
      platformsCovered: ['Jobicy'],
      configured: true,
      requiresApiKey: false,
      description: 'Free public remote tech & engineering job feed (active out-of-the-box).',
    },
    {
      id: 'remoteok',
      name: 'RemoteOK',
      platformsCovered: ['RemoteOK'],
      configured: true,
      requiresApiKey: false,
      description: 'Free public remote software & tech jobs JSON API (active out-of-the-box).',
    },
    {
      id: 'workingnomads',
      name: 'Working Nomads',
      platformsCovered: ['Working Nomads'],
      configured: true,
      requiresApiKey: false,
      description: 'Free public remote developer & engineering jobs API (active out-of-the-box).',
    },
    {
      id: 'weworkremotely',
      name: 'WeWorkRemotely',
      platformsCovered: ['WeWorkRemotely'],
      configured: true,
      requiresApiKey: false,
      description: 'Free public RSS job feed for engineering, product & design roles (active out-of-the-box).',
    },
    {
      id: 'hackernews',
      name: 'YC / Hacker News Jobs',
      platformsCovered: ['YC / HN Jobs'],
      configured: true,
      requiresApiKey: false,
      description: 'Free public Y Combinator startup job postings via Algolia HN API (active out-of-the-box).',
    },
    {
      id: 'jsearch',
      name: 'JSearch (RapidAPI)',
      platformsCovered: ['LinkedIn', 'Indeed', 'Naukri', 'Glassdoor'],
      configured: hasJSearch,
      requiresApiKey: true,
      envKeys: ['RAPIDAPI_KEY'],
      description: hasJSearch
        ? 'Connected via RAPIDAPI_KEY (fetches LinkedIn, Indeed, Naukri, Glassdoor listings).'
        : 'Add RAPIDAPI_KEY in backend/.env to sync live LinkedIn, Indeed, Naukri & Glassdoor jobs.',
    },
    {
      id: 'serpapi',
      name: 'SerpAPI Google Jobs',
      platformsCovered: ['LinkedIn', 'Indeed', 'Naukri', 'Unstop', 'Internshala'],
      configured: hasSerpApi,
      requiresApiKey: true,
      envKeys: ['SERPAPI_KEY'],
      description: hasSerpApi
        ? 'Connected via SERPAPI_KEY (fetches LinkedIn, Indeed, Naukri & Unstop jobs via Google Jobs).'
        : 'Add SERPAPI_KEY in backend/.env to pull LinkedIn, Indeed, Naukri & Unstop listings.',
    },
    {
      id: 'adzuna',
      name: 'Adzuna Jobs API',
      platformsCovered: ['Adzuna'],
      configured: hasAdzuna,
      requiresApiKey: true,
      envKeys: ['ADZUNA_APP_ID', 'ADZUNA_APP_KEY'],
      description: hasAdzuna
        ? 'Connected via ADZUNA_APP_ID & ADZUNA_APP_KEY.'
        : 'Add ADZUNA_APP_ID & ADZUNA_APP_KEY in backend/.env for regional job feeds.',
    },
  ];
};

/**
 * Fetch jobs across configured external providers and upsert them into MongoDB Job collection.
 */
const syncExternalJobs = async ({ query = 'developer', location = '', limitPerSource = 10, providers = [] } = {}) => {
  const dictionary = await getSkillDictionary();
  const providerList = [
    { id: 'arbeitnow', fn: fetchFromArbeitnow },
    { id: 'jobicy', fn: fetchFromJobicy },
    { id: 'remoteok', fn: fetchFromRemoteOK },
    { id: 'workingnomads', fn: fetchFromWorkingNomads },
    { id: 'weworkremotely', fn: fetchFromWeWorkRemotely },
    { id: 'hackernews', fn: fetchFromHackerNews },
    { id: 'remotive', fn: fetchFromRemotive },
    { id: 'jsearch', fn: fetchFromJSearch },
    { id: 'serpapi', fn: fetchFromSerpApi },
    { id: 'adzuna', fn: fetchFromAdzuna },
  ];

  const selectedProviders =
    Array.isArray(providers) && providers.length > 0
      ? providerList.filter((p) => providers.includes(p.id))
      : providerList;

  const providerReports = [];
  const rawCollected = [];

  await Promise.all(
    selectedProviders.map(async ({ id, fn }) => {
      try {
        const items = await fn({ query, location, limit: limitPerSource });
        if (items === null) {
          providerReports.push({
            provider: id,
            status: 'skipped',
            fetchedCount: 0,
            message: 'API key not configured in backend/.env',
          });
          return;
        }

        rawCollected.push(...items);
        providerReports.push({
          provider: id,
          status: 'synced',
          fetchedCount: items.length,
          message: `Fetched ${items.length} job(s)`,
        });
      } catch (err) {
        providerReports.push({
          provider: id,
          status: 'error',
          fetchedCount: 0,
          message: err.message || 'Feed request failed',
        });
      }
    })
  );

  const normalizedDocs = [];
  for (const raw of rawCollected) {
    if (!raw.externalId || !raw.title) continue;
    normalizedDocs.push(await buildNormalizedExternalJob(raw, dictionary));
  }

  let upsertedCount = 0;
  let modifiedCount = 0;

  if (normalizedDocs.length > 0) {
    const bulkOps = normalizedDocs.map((doc) => ({
      updateOne: {
        filter: {
          isExternal: true,
          sourcePlatform: doc.sourcePlatform,
          externalId: doc.externalId,
        },
        update: { $set: doc },
        upsert: true,
      },
    }));

    const writeRes = await Job.bulkWrite(bulkOps, { ordered: false });
    upsertedCount = writeRes.upsertedCount || 0;
    modifiedCount = writeRes.modifiedCount || 0;
  }

  const syncedJobs =
    normalizedDocs.length > 0
      ? await Job.find({
          isExternal: true,
          externalId: { $in: normalizedDocs.map((d) => d.externalId) },
        })
          .sort({ syncedAt: -1 })
          .limit(30)
          .lean()
      : [];

  return {
    totalFetched: normalizedDocs.length,
    upsertedCount,
    modifiedCount,
    providerReports,
    jobs: syncedJobs,
  };
};

module.exports = {
  stripHtml,
  detectPlatformName,
  mapEmploymentType,
  getExternalSourcesStatus,
  syncExternalJobs,
};
