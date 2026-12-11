const CandidateProfile = require('../models/CandidateProfile');
const Resume = require('../models/Resume');
const {
  getSkillDictionary,
  extractSkillsFromText,
  normalizeSkillList,
} = require('./skillExtractor');

const SKILL_LEARNING_GUIDE = {
  react: {
    focusTopics: ['Hooks (useState, useEffect, useMemo)', 'Component state & Context', 'React Router & API integration'],
    practiceTask: 'Build a responsive dashboard or job filter app consuming a REST API with loading/error states.',
  },
  'node.js': {
    focusTopics: ['Event loop & async/await', 'Express REST routing & middleware', 'Auth, error handling & streams'],
    practiceTask: 'Build a JWT-authenticated REST API with pagination, validation, and rate limiting.',
  },
  'express.js': {
    focusTopics: ['Middleware chains & error handlers', 'Validation & security headers', 'Modular controllers/services'],
    practiceTask: 'Refactor an API into routes, controllers, and services with centralized error middleware.',
  },
  mongodb: {
    focusTopics: ['Schema design & indexing', 'Aggregation pipelines', 'Mongoose populate & lean queries'],
    practiceTask: 'Implement text search, compound unique indexes, and an analytics aggregation endpoint.',
  },
  typescript: {
    focusTopics: ['Interfaces, union types & generics', 'Strict null checks', 'Typing React props & Express handlers'],
    practiceTask: 'Convert a JavaScript React/Node module to strict TypeScript with typed API responses.',
  },
  docker: {
    focusTopics: ['Dockerfiles & multi-stage builds', 'Docker Compose for app + DB', 'Container networking & env vars'],
    practiceTask: 'Containerize your MERN app with a Dockerfile and docker-compose.yml for API + MongoDB.',
  },
  kubernetes: {
    focusTopics: ['Pods, Deployments & Services', 'ConfigMaps & Secrets', 'Liveness/readiness probes'],
    practiceTask: 'Write Deployment and Service YAML manifests to run a containerized backend locally on minikube/kind.',
  },
  aws: {
    focusTopics: ['EC2, S3 & IAM least-privilege roles', 'RDS / cloud databases', 'Deploying & monitoring web apps'],
    practiceTask: 'Host static assets on S3 and deploy a Node API on EC2/ECS behind HTTPS.',
  },
  postgresql: {
    focusTopics: ['Relational normalization & foreign keys', 'JOINs, CTEs & window functions', 'Query indexing & EXPLAIN'],
    practiceTask: 'Design a relational schema with migrations and write indexed analytical SQL queries.',
  },
  sql: {
    focusTopics: ['INNER/LEFT JOINs & GROUP BY', 'Subqueries & window functions', 'Indexes & query optimization'],
    practiceTask: 'Solve 15 medium SQL aggregation & window-function problems on real schema tables.',
  },
  python: {
    focusTopics: ['Data structures, comprehensions & OOP', 'Virtualenvs & FastAPI/Django', 'Async I/O & testing with pytest'],
    practiceTask: 'Build a FastAPI service with Pydantic validation and unit tests.',
  },
  java: {
    focusTopics: ['OOP, Collections & Streams API', 'Multithreading & exception handling', 'Spring Boot REST & JPA'],
    practiceTask: 'Create a Spring Boot CRUD API with validation and PostgreSQL/MySQL persistence.',
  },
  'spring boot': {
    focusTopics: ['Dependency Injection & Controllers', 'Spring Data JPA', 'Spring Security & JWT'],
    practiceTask: 'Build a multi-entity REST service with Spring Boot, JPA, and unit tests.',
  },
  'next.js': {
    focusTopics: ['App Router & Server vs Client Components', 'SSR/SSG & caching', 'API routes & metadata SEO'],
    practiceTask: 'Build an SSR job listing page with dynamic routes and server-side filtering.',
  },
  'tailwind css': {
    focusTopics: ['Responsive breakpoints & flex/grid', 'Design tokens & reusable utility patterns', 'Accessible states'],
    practiceTask: 'Build a responsive multi-column dashboard layout with mobile drawer navigation.',
  },
  'data structures and algorithms': {
    focusTopics: ['Arrays, HashMaps, Two Pointers & Sliding Window', 'Trees, Graphs, BFS/DFS', 'Dynamic Programming & complexity analysis'],
    practiceTask: 'Solve 20–30 curated LeetCode medium problems explaining time and space complexity.',
  },
  git: {
    focusTopics: ['Branching, rebasing & resolving merge conflicts', 'Clean commit history & PR workflows'],
    practiceTask: 'Practice feature-branch PR workflow, interactive rebase, and conflict resolution.',
  },
  'ci/cd': {
    focusTopics: ['GitHub Actions workflows', 'Automated lint, test & build gates', 'Environment secrets & deploy pipelines'],
    practiceTask: 'Add a GitHub Actions workflow that runs tests and production build on every pull request.',
  },
  graphql: {
    focusTopics: ['Schemas, queries, mutations & resolvers', 'N+1 problem & DataLoader'],
    practiceTask: 'Expose a GraphQL endpoint with typed queries and mutations alongside REST.',
  },
  redis: {
    focusTopics: ['Caching patterns (TTL, invalidation)', 'Pub/Sub & rate limiting'],
    practiceTask: 'Add Redis caching to a search endpoint and measure response time improvement.',
  },
  'machine learning': {
    focusTopics: ['Train/test split, cross-validation & overfitting', 'Classification/regression metrics', 'scikit-learn pipelines'],
    practiceTask: 'Train and evaluate a scikit-learn classification pipeline and document precision/recall.',
  },
};

const getLearningRecommendation = (skill, priority) => {
  const guide = SKILL_LEARNING_GUIDE[skill.toLowerCase()];
  if (guide) {
    return {
      skill,
      priority,
      focusTopics: guide.focusTopics,
      practiceTask: guide.practiceTask,
    };
  }
  return {
    skill,
    priority,
    focusTopics: [
      `Core fundamentals and official documentation for ${skill}`,
      `Common real-world patterns and interview questions in ${skill}`,
    ],
    practiceTask: `Build and document a small portfolio project or feature demonstrating ${skill} and list it on your resume.`,
  };
};

const parseRequiredYears = (experienceText = '') => {
  const text = String(experienceText || '').toLowerCase();
  if (!text || /fresher|entry|intern|0\s*-\s*\d|0\+/i.test(text)) {
    const rangeMatch = text.match(/(\d+)\s*-\s*(\d+)/);
    if (rangeMatch) return Number(rangeMatch[1]);
    return 0;
  }
  const match = text.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
};

const estimateCandidateExperienceYears = (experienceList = []) => {
  if (!Array.isArray(experienceList) || experienceList.length === 0) return 0;

  let totalMonths = 0;
  for (const exp of experienceList) {
    const dur = String(exp.duration || '');
    const yearMatches = dur.match(/\b(19\d{2}|20\d{2})\b/g);
    const monthsMatch = dur.match(/(\d+)\s*month/i);
    const yearsMatch = dur.match(/(\d+(?:\.\d+)?)\s*year/i);

    if (yearsMatch) {
      totalMonths += Number(yearsMatch[1]) * 12;
    } else if (monthsMatch) {
      totalMonths += Number(monthsMatch[1]);
    } else if (yearMatches && yearMatches.length >= 2) {
      totalMonths += Math.max(6, (Number(yearMatches[1]) - Number(yearMatches[0])) * 12);
    } else if (/present|current/i.test(dur) && yearMatches && yearMatches.length === 1) {
      const startYear = Number(yearMatches[0]);
      const diffYears = Math.max(0.5, new Date().getFullYear() - startYear);
      totalMonths += diffYears * 12;
    } else {
      totalMonths += exp.isInternship ? 3 : 12;
    }
  }

  return Number((totalMonths / 12).toFixed(1));
};

const ACTION_VERB_REGEX =
  /\b(built|developed|designed|implemented|created|optimized|deployed|engineered|led|architected|automated|reduced|improved|launched|integrated)\b/i;
const METRIC_REGEX = /(\d+\s*%|\d+x|\b\d{2,}\+?\s*(users|requests|ms|hours|records|apis|clients|students))/i;

const fetchOptionalAiCoaching = async ({ job, candidateName, resumeSummary, deterministic }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const prompt = [
    'You are an experienced technical recruiter and career coach.',
    'Evaluate this candidate against the target job and return STRICT JSON only with keys:',
    '{"coachSummary": string, "bulletImprovements": string[], "interviewQuestions": string[]}',
    `Target Job: ${job.title} at ${job.companyName} (${job.sourcePlatform || 'CareerMatch'})`,
    `Required Skills: ${(deterministic.requiredSkills || []).join(', ') || 'Not specified'}`,
    `Job Description: ${String(job.description || '').slice(0, 1400)}`,
    `Candidate: ${candidateName}`,
    `Candidate Skills: ${(deterministic.candidateSkills || []).join(', ') || 'None listed'}`,
    `Matched Skills: ${(deterministic.matchedSkills || []).join(', ') || 'None'}`,
    `Missing Skills: ${(deterministic.missingSkills || []).join(', ') || 'None'}`,
    `Experience entries: ${resumeSummary.experienceCount}, Projects: ${resumeSummary.projectCount}`,
    `Deterministic Score: ${deterministic.overallScore}% (${deterministic.verdict})`,
    'Keep bulletImprovements (3 items) and interviewQuestions (3 items) concise, practical, and specific to this role.',
  ].join('\n');

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      signal: AbortSignal.timeout(9000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText);
    return {
      coachSummary: String(parsed.coachSummary || '').trim(),
      bulletImprovements: Array.isArray(parsed.bulletImprovements)
        ? parsed.bulletImprovements.slice(0, 4).map(String)
        : [],
      interviewQuestions: Array.isArray(parsed.interviewQuestions)
        ? parsed.interviewQuestions.slice(0, 4).map(String)
        : [],
    };
  } catch {
    return null;
  }
};

/**
 * Evaluate a candidate's resume and profile against a target job (stored or pasted),
 * returning a transparent selection verdict, score breakdown, skill gaps,
 * resume improvement feedback, and a preparation learning roadmap.
 */
const evaluateResumeForJob = async (candidateId, jobInput, userInfo = {}) => {
  const [dictionary, profile, resume] = await Promise.all([
    getSkillDictionary(),
    CandidateProfile.findOne({ userId: candidateId }).lean(),
    Resume.findOne({ candidateId }).lean(),
  ]);

  const corrected = resume?.correctedData || {};
  const resumeText = resume?.extractedText || '';

  const textSkills = resumeText ? await extractSkillsFromText(resumeText, dictionary) : [];
  const rawCandidateSkills = [
    ...(profile?.skills || []),
    ...(corrected.skills || []),
    ...(corrected.skills?.length || profile?.skills?.length ? [] : textSkills),
  ];
  const candidateSkills = await normalizeSkillList(rawCandidateSkills, dictionary);

  const experienceList =
    corrected.experience?.length > 0 ? corrected.experience : profile?.experience || [];
  const projectsList =
    corrected.projects?.length > 0 ? corrected.projects : profile?.projects || [];
  const educationList =
    corrected.education?.length > 0 ? corrected.education : profile?.education || [];
  const certificationsList =
    corrected.certifications?.length > 0
      ? corrected.certifications
      : profile?.certifications || [];

  // Extract required skills from both explicit tags and the job description text
  const jdSkills = await extractSkillsFromText(
    `${jobInput.title || ''}\n${jobInput.description || ''}`,
    dictionary
  );
  const explicitJobSkills = Array.isArray(jobInput.requiredSkills)
    ? jobInput.requiredSkills
    : String(jobInput.requiredSkills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const requiredSkills = await normalizeSkillList(
    [...explicitJobSkills, ...jdSkills],
    dictionary
  );

  const candidateSet = new Set(candidateSkills.map((s) => s.toLowerCase()));
  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of requiredSkills) {
    if (candidateSet.has(skill.toLowerCase())) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  // 1. Technical Skills Score (55%)
  let skillMatchPercentage = 0;
  if (requiredSkills.length > 0) {
    skillMatchPercentage = Math.round((matchedSkills.length / requiredSkills.length) * 100);
  } else if (candidateSkills.length > 0) {
    skillMatchPercentage = 60;
  }

  // 2. Experience Alignment Score (20%)
  const requiredYears = parseRequiredYears(jobInput.experience);
  const candidateYears = estimateCandidateExperienceYears(experienceList);
  let experienceScore = 0;
  if (requiredYears === 0) {
    experienceScore = experienceList.length > 0 ? 90 : projectsList.length > 0 ? 65 : 35;
  } else if (candidateYears >= requiredYears) {
    experienceScore = 95;
  } else if (candidateYears > 0) {
    experienceScore = Math.max(40, Math.round((candidateYears / requiredYears) * 85));
  } else {
    experienceScore = projectsList.length >= 2 ? 35 : 15;
  }

  // Bonus check: do experience bullets reference required skills?
  const expCorpus = experienceList
    .map((e) => `${e.title || ''} ${e.description || ''}`)
    .join(' ')
    .toLowerCase();
  const expSkillHits = matchedSkills.filter((s) => expCorpus.includes(s.toLowerCase())).length;
  if (experienceList.length > 0 && expSkillHits > 0) {
    experienceScore = Math.min(100, experienceScore + 10);
  }

  // 3. Projects & Practical Proof Score (15%)
  const projectCorpus = projectsList
    .map((p) => `${p.title || ''} ${p.description || ''} ${(p.techStack || []).join(' ')}`)
    .join(' ')
    .toLowerCase();
  const projectSkillHits = matchedSkills.filter((s) =>
    projectCorpus.includes(s.toLowerCase())
  ).length;
  let projectsScore = 20;
  if (projectsList.length === 1) projectsScore = 55;
  if (projectsList.length >= 2) projectsScore = 75;
  if (projectSkillHits > 0) projectsScore = Math.min(100, projectsScore + 15);
  if (projectsList.some((p) => p.link)) projectsScore = Math.min(100, projectsScore + 10);

  // 4. Resume Completeness & Impact Quality Score (10%)
  const fullCorpus = `${resumeText}\n${expCorpus}\n${projectCorpus}`;
  const hasResumeDoc = Boolean(resume && resume.analysisStatus !== 'failed');
  const hasContact = Boolean(
    (corrected.email || userInfo.email) && (corrected.phone || profile?.phone)
  );
  const hasEducation = educationList.length > 0;
  const hasMetrics = METRIC_REGEX.test(fullCorpus);
  const hasActionVerbs = ACTION_VERB_REGEX.test(fullCorpus);

  let resumeQualityScore = 0;
  if (hasResumeDoc) resumeQualityScore += 25;
  if (hasContact) resumeQualityScore += 20;
  if (hasEducation) resumeQualityScore += 15;
  if (hasMetrics) resumeQualityScore += 20;
  if (hasActionVerbs) resumeQualityScore += 20;

  const overallScore = Math.round(
    skillMatchPercentage * 0.55 +
      experienceScore * 0.2 +
      projectsScore * 0.15 +
      resumeQualityScore * 0.1
  );

  // Selection verdict
  let verdict = 'Not Selected Yet — Key Gaps to Fix';
  let verdictCode = 'not_selected';
  let selected = false;
  let verdictSummary = '';

  if (candidateSkills.length === 0 && !hasResumeDoc) {
    verdict = 'Resume / Skills Incomplete';
    verdictCode = 'incomplete';
    selected = false;
    verdictSummary =
      'Upload your PDF resume in Resume Analyzer or add your technical skills in My Profile to receive an accurate selection evaluation.';
  } else if (overallScore >= 72 && (requiredSkills.length === 0 || skillMatchPercentage >= 60)) {
    verdict = 'Likely Selected / Shortlisted';
    verdictCode = 'likely_selected';
    selected = true;
    verdictSummary = `Strong fit for ${jobInput.title || 'this role'} (${overallScore}% readiness score). Your resume covers ${matchedSkills.length} of ${requiredSkills.length} detected technical requirements.`;
  } else if (overallScore >= 50) {
    verdict = 'Borderline — Needs Targeted Prep';
    verdictCode = 'borderline';
    selected = false;
    verdictSummary = `You are close (${overallScore}% readiness), but ${missingSkills.length > 0 ? `missing key skills (${missingSkills.slice(0, 4).join(', ')})` : 'limited practical proof or experience alignment'} could cause an ATS or recruiter rejection.`;
  } else {
    verdict = 'Not Selected Yet — Key Gaps to Fix';
    verdictCode = 'not_selected';
    selected = false;
    verdictSummary = `Currently at ${overallScore}% readiness for ${jobInput.title || 'this role'}. Closing the missing technical skills and strengthening your resume bullets will significantly improve your shortlisting chances.`;
  }

  // Skills to learn roadmap
  const skillsToLearn = missingSkills.map((skill, index) =>
    getLearningRecommendation(skill, index < 3 ? 'High' : 'Medium')
  );

  // Resume improvement feedback
  const resumeImprovements = [];
  if (!hasResumeDoc) {
    resumeImprovements.push('Upload a text-based PDF resume in Resume Analyzer so ATS scanners can parse your background.');
  } else if (resume?.analysisStatus === 'scanned_pdf') {
    resumeImprovements.push('Your uploaded PDF appears to be scanned/image-based. Export a clean text-selectable PDF so ATS systems can read your skills.');
  }
  if (!hasContact) {
    resumeImprovements.push('Ensure both a professional email address and phone number are saved in your resume/profile.');
  }
  if (!hasEducation) {
    resumeImprovements.push('Add your degree, institution, and graduation year to your resume education section.');
  }
  if (projectsList.length < 2) {
    resumeImprovements.push(
      `Add at least 2 detailed technical projects${missingSkills.length ? ` (ideally applying ${missingSkills.slice(0, 2).join(' & ')})` : ''} with live/GitHub links.`
    );
  } else if (projectSkillHits === 0 && matchedSkills.length > 0) {
    resumeImprovements.push(
      `Explicitly mention the technologies you used (${matchedSkills.slice(0, 4).join(', ')}) inside your project descriptions, not just in a skill list.`
    );
  }
  if (!hasMetrics) {
    resumeImprovements.push(
      'Quantify your impact in experience/project bullets (e.g., "Reduced API response time by 35%", "Handled 1,000+ records").'
    );
  }
  if (!hasActionVerbs) {
    resumeImprovements.push(
      'Start resume bullets with strong action verbs such as Built, Designed, Implemented, Optimized, or Deployed.'
    );
  }
  if (requiredYears > candidateYears && requiredYears > 0) {
    resumeImprovements.push(
      `This role asks for ${jobInput.experience} while your resume shows ~${candidateYears} years. Highlight internships, freelance work, or production-grade projects to bridge the experience gap.`
    );
  }
  if (resumeImprovements.length === 0) {
    resumeImprovements.push('Your resume structure is strong—tailor your top summary and bullet order to mirror this specific job description.');
  }

  // Step-by-step preparation roadmap
  const preparationRoadmap = selected
    ? [
        `Review and rehearse architecture/trade-offs for your projects using ${matchedSkills.slice(0, 4).join(', ') || 'your core stack'}.`,
        missingSkills.length > 0
          ? `Brush up on secondary missing requirements (${missingSkills.slice(0, 3).join(', ')}) before technical interviews.`
          : 'Practice system design, debugging, and role-specific coding questions.',
        'Prepare concise STAR-method stories explaining measurable outcomes from your experience and projects.',
      ]
    : [
        missingSkills.length > 0
          ? `Priority 1 — Learn High-Impact Gaps: Focus first on ${missingSkills.slice(0, 3).join(', ')}.`
          : 'Priority 1 — Strengthen practical proof in your core technical stack.',
        missingSkills.length > 0
          ? `Priority 2 — Build Proof: Create a small end-to-end project using ${missingSkills.slice(0, 2).join(' + ')} and push it to GitHub.`
          : 'Priority 2 — Add 1–2 quantified production/portfolio projects with measurable results.',
        'Priority 3 — Upgrade Resume Bullets: Rewrite experience/project bullets with action verbs + metrics matching the JD keywords.',
        'Priority 4 — Re-upload & Re-evaluate: Update your verified skills/resume in CareerMatch and re-check your readiness score before applying.',
      ];

  const deterministic = {
    overallScore,
    selected,
    verdict,
    verdictCode,
    verdictSummary,
    disclaimer:
      'Evaluation combines transparent ATS skill-overlap, experience, project proof, and resume quality checks. It estimates shortlisting readiness and is not a hiring guarantee.',
    jobSummary: {
      title: jobInput.title || 'Target Role',
      companyName: jobInput.companyName || 'Company',
      sourcePlatform: jobInput.sourcePlatform || 'CareerMatch',
      location: jobInput.location || '',
      experience: jobInput.experience || 'Not specified',
      externalUrl: jobInput.externalUrl || '',
    },
    breakdown: {
      skills: { score: skillMatchPercentage, weight: 55, label: 'Technical Skills Match' },
      experience: { score: experienceScore, weight: 20, label: 'Experience Alignment' },
      projects: { score: projectsScore, weight: 15, label: 'Projects & Practical Proof' },
      resumeQuality: { score: resumeQualityScore, weight: 10, label: 'Resume & ATS Quality' },
    },
    candidateSkills,
    requiredSkills,
    matchedSkills,
    missingSkills,
    skillsToLearn,
    resumeImprovements,
    preparationRoadmap,
  };

  const aiCoaching = await fetchOptionalAiCoaching({
    job: jobInput,
    candidateName: corrected.fullName || userInfo.name || 'Candidate',
    resumeSummary: {
      experienceCount: experienceList.length,
      projectCount: projectsList.length,
    },
    deterministic,
  });

  return {
    ...deterministic,
    aiEnhanced: Boolean(aiCoaching),
    aiCoaching,
  };
};

module.exports = {
  evaluateResumeForJob,
  parseRequiredYears,
  estimateCandidateExperienceYears,
};
