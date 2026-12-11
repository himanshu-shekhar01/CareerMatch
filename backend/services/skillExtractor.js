const Skill = require('../models/Skill');

/**
 * Default extensible skill dictionary used both for seeding MongoDB
 * and as a fallback if no custom skills exist yet.
 */
const DEFAULT_SKILLS = [
  // Programming Languages
  { name: 'C', category: 'Programming Languages', aliases: ['c language', 'c programming'] },
  { name: 'C++', category: 'Programming Languages', aliases: ['cpp', 'c plus plus'] },
  { name: 'C#', category: 'Programming Languages', aliases: ['csharp', 'c sharp'] },
  { name: 'Java', category: 'Programming Languages', aliases: ['core java', 'java se'] },
  { name: 'Python', category: 'Programming Languages', aliases: ['python3', 'py'] },
  { name: 'JavaScript', category: 'Programming Languages', aliases: ['js', 'es6', 'ecmascript'] },
  { name: 'TypeScript', category: 'Programming Languages', aliases: ['ts'] },
  { name: 'Go', category: 'Programming Languages', aliases: ['golang'] },
  { name: 'Rust', category: 'Programming Languages', aliases: [] },
  { name: 'PHP', category: 'Programming Languages', aliases: [] },
  { name: 'SQL', category: 'Programming Languages', aliases: [] },

  // Frontend
  { name: 'HTML', category: 'Frontend', aliases: ['html5'] },
  { name: 'CSS', category: 'Frontend', aliases: ['css3'] },
  { name: 'React', category: 'Frontend', aliases: ['reactjs', 'react.js', 'react js'] },
  { name: 'Angular', category: 'Frontend', aliases: ['angularjs'] },
  { name: 'Vue.js', category: 'Frontend', aliases: ['vue', 'vuejs'] },
  { name: 'Tailwind CSS', category: 'Frontend', aliases: ['tailwind', 'tailwindcss'] },
  { name: 'Next.js', category: 'Frontend', aliases: ['nextjs', 'next js'] },
  { name: 'Redux', category: 'Frontend', aliases: ['redux toolkit'] },
  { name: 'Bootstrap', category: 'Frontend', aliases: [] },

  // Backend
  { name: 'Node.js', category: 'Backend', aliases: ['nodejs', 'node js', 'node'] },
  { name: 'Express.js', category: 'Backend', aliases: ['express', 'expressjs'] },
  { name: 'Django', category: 'Backend', aliases: [] },
  { name: 'Flask', category: 'Backend', aliases: [] },
  { name: 'Spring Boot', category: 'Backend', aliases: ['springboot'] },
  { name: 'REST APIs', category: 'Backend', aliases: ['rest api', 'restful apis', 'restful api', 'rest'] },
  { name: 'GraphQL', category: 'Backend', aliases: [] },
  { name: 'JWT', category: 'Backend', aliases: ['json web token', 'json web tokens'] },

  // Databases
  { name: 'MongoDB', category: 'Database', aliases: ['mongo', 'mongoose'] },
  { name: 'MySQL', category: 'Database', aliases: [] },
  { name: 'PostgreSQL', category: 'Database', aliases: ['postgres', 'psql'] },
  { name: 'Redis', category: 'Database', aliases: [] },
  { name: 'Firebase', category: 'Database', aliases: ['firestore'] },
  { name: 'SQLite', category: 'Database', aliases: [] },

  // Cloud & DevOps
  { name: 'AWS', category: 'Cloud & DevOps', aliases: ['amazon web services', 'ec2', 's3'] },
  { name: 'Docker', category: 'Cloud & DevOps', aliases: [] },
  { name: 'Kubernetes', category: 'Cloud & DevOps', aliases: ['k8s'] },
  { name: 'Git', category: 'Cloud & DevOps', aliases: [] },
  { name: 'GitHub', category: 'Cloud & DevOps', aliases: ['github actions'] },
  { name: 'Jenkins', category: 'Cloud & DevOps', aliases: [] },
  { name: 'CI/CD', category: 'Cloud & DevOps', aliases: ['cicd', 'ci cd'] },
  { name: 'Linux', category: 'Cloud & DevOps', aliases: ['ubuntu'] },
  { name: 'Nginx', category: 'Cloud & DevOps', aliases: [] },

  // Core CS, AI & Security
  { name: 'Data Structures and Algorithms', category: 'Core CS & AI', aliases: ['dsa', 'data structures', 'algorithms'] },
  { name: 'Object-Oriented Programming', category: 'Core CS & AI', aliases: ['oop', 'oops'] },
  { name: 'DBMS', category: 'Core CS & AI', aliases: ['database management system', 'database management systems'] },
  { name: 'Operating Systems', category: 'Core CS & AI', aliases: ['os'] },
  { name: 'Computer Networks', category: 'Core CS & AI', aliases: [] },
  { name: 'Machine Learning', category: 'Core CS & AI', aliases: ['ml', 'scikit-learn', 'sklearn'] },
  { name: 'Artificial Intelligence', category: 'Core CS & AI', aliases: ['ai', 'generative ai'] },
  { name: 'Deep Learning', category: 'Core CS & AI', aliases: ['tensorflow', 'pytorch'] },
  { name: 'Cybersecurity', category: 'Core CS & AI', aliases: ['cyber security', 'network security'] },

  // Testing & Tools
  { name: 'Jest', category: 'Tools & Testing', aliases: [] },
  { name: 'Postman', category: 'Tools & Testing', aliases: [] },
  { name: 'Vite', category: 'Tools & Testing', aliases: [] },
  { name: 'Figma', category: 'Tools & Testing', aliases: [] },
];

let seededInSession = false;

/**
 * Seed default skills into MongoDB Skill collection if empty.
 */
const ensureDefaultSkillsSeeded = async () => {
  if (seededInSession) return;

  try {
    const count = await Skill.countDocuments();
    if (count === 0) {
      const docs = DEFAULT_SKILLS.map((skill) => ({
        name: skill.name,
        normalizedName: skill.name.toLowerCase(),
        category: skill.category,
        aliases: skill.aliases.map((a) => a.toLowerCase()),
      }));
      await Skill.insertMany(docs, { ordered: false });
    }
    seededInSession = true;
  } catch {
    // Ignore duplicate key races across concurrent requests
    seededInSession = true;
  }
};

/**
 * Load active skill dictionary from MongoDB (with fallback to defaults).
 */
const getSkillDictionary = async () => {
  try {
    await ensureDefaultSkillsSeeded();
    const dbSkills = await Skill.find({}).lean();
    if (dbSkills.length > 0) {
      return dbSkills;
    }
  } catch {
    // Fallback gracefully to in-memory defaults if DB is unavailable
  }

  return DEFAULT_SKILLS.map((skill) => ({
    name: skill.name,
    normalizedName: skill.name.toLowerCase(),
    category: skill.category,
    aliases: skill.aliases.map((a) => a.toLowerCase()),
  }));
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Check if a skill term or alias exists in text with boundary safety
 * so short tokens like "C" or "Go" are never matched inside unrelated words.
 */
const matchesTermInText = (text, term) => {
  const trimmed = term.trim();
  if (!trimmed) return false;

  const escaped = escapeRegex(trimmed);
  // Boundary guards: prevent alphanumeric, +, #, ., _, or - right next to the token
  const pattern = `(?<![a-zA-Z0-9+#._-])${escaped}(?![a-zA-Z0-9+#._-])`;

  // Require exact uppercase for single-letter terms like "C" to prevent false positives
  const flags = trimmed.length === 1 ? 'g' : 'gi';
  const regex = new RegExp(pattern, flags);
  return regex.test(text);
};

/**
 * Extract canonical, deduplicated technical skills from raw resume text.
 */
const extractSkillsFromText = async (text, providedDictionary = null) => {
  if (!text || typeof text !== 'string') {
    return [];
  }

  const dictionary = providedDictionary || (await getSkillDictionary());
  const detected = new Set();

  for (const entry of dictionary) {
    const candidates = [entry.name, ...(entry.aliases || [])];
    const matched = candidates.some((term) => matchesTermInText(text, term));
    if (matched) {
      detected.add(entry.name);
    }
  }

  return Array.from(detected);
};

/**
 * Build a lookup map from normalized names and aliases -> canonical skill display name.
 */
const buildAliasLookup = (dictionary) => {
  const lookup = new Map();
  for (const entry of dictionary) {
    lookup.set(entry.name.toLowerCase(), entry.name);
    if (entry.normalizedName) {
      lookup.set(entry.normalizedName.toLowerCase(), entry.name);
    }
    for (const alias of entry.aliases || []) {
      lookup.set(alias.toLowerCase(), entry.name);
    }
  }
  return lookup;
};

/**
 * Normalize and deduplicate a list of skill strings using the skill dictionary.
 * Unknown custom skills are preserved cleanly with trimmed casing.
 */
const normalizeSkillList = async (skills = [], providedDictionary = null) => {
  if (!Array.isArray(skills)) return [];

  const dictionary = providedDictionary || (await getSkillDictionary());
  const lookup = buildAliasLookup(dictionary);
  const seenLower = new Set();
  const normalized = [];

  for (const raw of skills) {
    if (typeof raw !== 'string') continue;
    const cleaned = raw.trim();
    if (!cleaned) continue;

    const canonical = lookup.get(cleaned.toLowerCase()) || cleaned;
    const key = canonical.toLowerCase();

    if (!seenLower.has(key)) {
      seenLower.add(key);
      normalized.push(canonical);
    }
  }

  return normalized;
};

module.exports = {
  DEFAULT_SKILLS,
  ensureDefaultSkillsSeeded,
  getSkillDictionary,
  extractSkillsFromText,
  normalizeSkillList,
};
