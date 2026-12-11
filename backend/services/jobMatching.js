const CandidateProfile = require('../models/CandidateProfile');
const Resume = require('../models/Resume');
const JobMatch = require('../models/JobMatch');
const { getSkillDictionary, normalizeSkillList } = require('./skillExtractor');

/**
 * Retrieve a candidate's verified technical skills.
 * Uses CandidateProfile skills (which stay synced with Resume.correctedData)
 * and falls back to Resume.correctedData.skills if profile skills are empty.
 */
const getCandidateVerifiedSkills = async (candidateId) => {
  const [profile, resume] = await Promise.all([
    CandidateProfile.findOne({ userId: candidateId }).select('skills').lean(),
    Resume.findOne({ candidateId }).select('correctedData.skills').lean(),
  ]);

  const rawSkills =
    profile?.skills?.length > 0
      ? profile.skills
      : resume?.correctedData?.skills || [];

  return normalizeSkillList(rawSkills);
};

/**
 * Pure rule-based skill overlap matcher.
 * Modular design so semantic/NLP scorers can be layered here in future versions.
 *
 * Formula:
 *   Matching Percentage = (Matched Required Skills / Total Required Skills) * 100
 */
const computeSkillMatch = async (candidateSkills = [], requiredSkills = [], dictionary = null) => {
  const dict = dictionary || (await getSkillDictionary());
  const normalizedCandidate = await normalizeSkillList(candidateSkills, dict);
  const normalizedRequired = await normalizeSkillList(requiredSkills, dict);

  if (normalizedRequired.length === 0) {
    return {
      matchingPercentage: 0,
      matchedSkills: [],
      missingSkills: [],
      requiredSkills: [],
      explanation:
        'This job did not list specific required technical skills, so a skill-overlap percentage is not applicable.',
    };
  }

  const candidateSet = new Set(normalizedCandidate.map((s) => s.toLowerCase()));
  const matchedSkills = [];
  const missingSkills = [];

  for (const reqSkill of normalizedRequired) {
    if (candidateSet.has(reqSkill.toLowerCase())) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  const matchingPercentage = Math.round(
    (matchedSkills.length / normalizedRequired.length) * 100
  );

  const explanation = `Matches ${matchedSkills.length} of ${normalizedRequired.length} required skills (${matchingPercentage}% skill overlap). Note: Matching percentage measures skill overlap only and is NOT the probability of getting hired.`;

  return {
    matchingPercentage,
    matchedSkills,
    missingSkills,
    requiredSkills: normalizedRequired,
    explanation,
  };
};

/**
 * Compute and persist JobMatch scores for a candidate across a list of jobs.
 */
const computeAndSaveMatchesForCandidate = async (candidateId, jobs = []) => {
  const candidateSkills = await getCandidateVerifiedSkills(candidateId);
  if (!jobs.length) {
    return { candidateSkills, recommendations: [] };
  }

  const dictionary = await getSkillDictionary();

  const results = [];
  const bulkOps = [];
  const now = new Date();

  for (const job of jobs) {
    const match = await computeSkillMatch(
      candidateSkills,
      job.requiredSkills || [],
      dictionary
    );

    bulkOps.push({
      updateOne: {
        filter: { candidateId, jobId: job._id },
        update: {
          $set: {
            matchingPercentage: match.matchingPercentage,
            matchedSkills: match.matchedSkills,
            missingSkills: match.missingSkills,
            explanation: match.explanation,
            calculatedAt: now,
          },
        },
        upsert: true,
      },
    });

    results.push({
      job,
      candidateSkillsCount: candidateSkills.length,
      match,
    });
  }

  if (bulkOps.length > 0) {
    await JobMatch.bulkWrite(bulkOps);
  }

  // Sort by highest matching percentage first, then newest jobs
  results.sort((a, b) => {
    if (b.match.matchingPercentage !== a.match.matchingPercentage) {
      return b.match.matchingPercentage - a.match.matchingPercentage;
    }
    return new Date(b.job.createdAt) - new Date(a.job.createdAt);
  });

  return { candidateSkills, recommendations: results };
};

/**
 * Clear cached JobMatch scores when candidate skills or job requirements change.
 */
const invalidateMatchesForCandidate = async (candidateId) => {
  await JobMatch.deleteMany({ candidateId });
};

const invalidateMatchesForJob = async (jobId) => {
  await JobMatch.deleteMany({ jobId });
};

module.exports = {
  getCandidateVerifiedSkills,
  computeSkillMatch,
  computeAndSaveMatchesForCandidate,
  invalidateMatchesForCandidate,
  invalidateMatchesForJob,
};
