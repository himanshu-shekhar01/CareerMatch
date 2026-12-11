const fs = require('fs');
const pdfParse = require('pdf-parse');
const { extractSkillsFromText } = require('./skillExtractor');

const EMPTY_STRUCTURED_DATA = () => ({
  fullName: '',
  email: '',
  phone: '',
  skills: [],
  education: [],
  experience: [],
  projects: [],
  certifications: [],
});

/**
 * Extract first valid email address from text.
 */
const extractEmail = (text) => {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0].trim() : '';
};

/**
 * Extract phone number using realistic international/domestic patterns,
 * avoiding false matches on year ranges like 2022-2026.
 */
const extractPhone = (text) => {
  const candidates = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/g) || [];
  for (const raw of candidates) {
    const digitsOnly = raw.replace(/\D/g, '');
    if (digitsOnly.length >= 10 && digitsOnly.length <= 13) {
      return raw.trim();
    }
  }
  return '';
};

/**
 * Attempt to identify candidate full name from the top lines of the resume.
 * Leaves empty if uncertain rather than guessing.
 */
const extractFullName = (lines) => {
  const skipPattern =
    /(@|http|www\.|linkedin|github|portfolio|resume|curriculum\s*vitae|\bcv\b|phone|mobile|email|address|summary|objective|skills|education|experience|projects)/i;

  for (const line of lines.slice(0, 8)) {
    const cleaned = line.replace(/[|•·]/g, ' ').trim();
    if (!cleaned || cleaned.length < 3 || cleaned.length > 50) continue;
    if (skipPattern.test(cleaned)) continue;
    if (/\d/.test(cleaned)) continue;

    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-z.'-]+$/.test(w))) {
      return cleaned;
    }
  }

  return '';
};

/**
 * Split resume lines into named sections based on common section headings.
 */
const splitSections = (lines) => {
  const headings = {
    education: /^(education|academic(\s+background|\s+qualifications)?|qualifications)$/i,
    experience: /^(experience|work\s+experience|employment(\s+history)?|internships?)$/i,
    projects: /^(projects|personal\s+projects|academic\s+projects|key\s+projects)$/i,
    certifications: /^(certifications?|certificates?|licenses?\s*(&|and)?\s*certifications?)$/i,
    other: /^(skills|technical\s+skills|summary|objective|profile|achievements|awards|languages|hobbies|interests|references)$/i,
  };

  const sections = {
    education: [],
    experience: [],
    projects: [],
    certifications: [],
  };

  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const normalizedHeader = line.replace(/[:\-–—_]+$/g, '').trim();
    let matchedSection = null;

    for (const [key, regex] of Object.entries(headings)) {
      if (regex.test(normalizedHeader)) {
        matchedSection = key;
        break;
      }
    }

    if (matchedSection) {
      current = matchedSection === 'other' ? null : matchedSection;
      continue;
    }

    if (current && sections[current]) {
      sections[current].push(line);
    }
  }

  return sections;
};

/**
 * Parse education lines into structured degree/institution/year items.
 */
const parseEducationSection = (lines) => {
  if (!lines.length) return [];

  const degreeKeywords = /(b\.?\s?tech|b\.?\s?e|m\.?\s?tech|m\.?\s?s|b\.?\s?sc|m\.?\s?sc|b\.?\s?c\.?\s?a|m\.?\s?c\.?\s?a|bachelor|master|diploma|high\s+school|secondary|ph\.?d)/i;
  const yearPattern = /\b(19\d{2}|20\d{2})\b/g;

  const items = [];
  let buffer = [];

  for (const line of lines) {
    const years = line.match(yearPattern);
    const hasDegree = degreeKeywords.test(line);

    if ((hasDegree || years) && buffer.length > 0) {
      items.push(buffer.join(' — '));
      buffer = [line];
    } else {
      buffer.push(line);
    }
  }
  if (buffer.length > 0) {
    items.push(buffer.join(' — '));
  }

  return items.slice(0, 5).map((entry) => {
    const years = entry.match(yearPattern);
    const graduationYear = years ? years[years.length - 1] : '';
    const parts = entry.split(/\s*[—|–-]\s*/).filter(Boolean);

    let degree = '';
    let institution = '';

    for (const part of parts) {
      if (!degree && degreeKeywords.test(part)) {
        degree = part;
      } else if (!institution && !/^(19\d{2}|20\d{2})$/.test(part.trim())) {
        institution = part;
      }
    }

    if (!degree && !institution) {
      degree = entry;
    }

    return {
      degree: degree.slice(0, 120),
      institution: institution.slice(0, 120),
      graduationYear,
      grade: '',
    };
  });
};

/**
 * Parse experience / internship section lines into structured records.
 */
const parseExperienceSection = (lines) => {
  if (!lines.length) return [];

  const durationRegex = /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{4})\s*(?:-|–|to)\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{4}|present|current)/i;
  const entries = [];
  let current = null;

  for (const line of lines) {
    const isBullet = /^[•\-*▪]/.test(line);
    const durationMatch = line.match(durationRegex);

    if (!isBullet && (durationMatch || !current)) {
      if (current) entries.push(current);
      const cleaned = line.replace(durationRegex, '').replace(/[|,]+$/g, '').trim();
      const parts = cleaned.split(/\s*(?:@|at|\||—|–|-)\s*/).filter(Boolean);

      current = {
        title: (parts[0] || cleaned).slice(0, 100),
        company: (parts[1] || '').slice(0, 100),
        duration: durationMatch ? durationMatch[0] : '',
        description: '',
        isInternship: /intern/i.test(line),
      };
    } else if (current) {
      const cleanBullet = line.replace(/^[•\-*▪]\s*/, '');
      current.description = current.description
        ? `${current.description} ${cleanBullet}`.trim()
        : cleanBullet;
    }
  }

  if (current) entries.push(current);
  return entries.slice(0, 6);
};

/**
 * Parse project section lines into structured project entries.
 */
const parseProjectsSection = (lines) => {
  if (!lines.length) return [];

  const projects = [];
  let current = null;

  for (const line of lines) {
    const isBullet = /^[•\-*▪]/.test(line);
    if (!isBullet && line.length <= 90) {
      if (current) projects.push(current);
      const parts = line.split(/\s*[|—–:-]\s*/);
      current = {
        title: (parts[0] || line).trim().slice(0, 100),
        description: parts.slice(1).join(' ').trim(),
        techStack: [],
        link: '',
      };
    } else if (current) {
      const cleanLine = line.replace(/^[•\-*▪]\s*/, '').trim();
      current.description = current.description
        ? `${current.description} ${cleanLine}`.trim()
        : cleanLine;
    } else {
      current = {
        title: line.slice(0, 60),
        description: line,
        techStack: [],
        link: '',
      };
    }
  }

  if (current) projects.push(current);
  return projects.slice(0, 6);
};

/**
 * Parse certification lines into structured certification entries.
 */
const parseCertificationsSection = (lines) => {
  if (!lines.length) return [];

  return lines.slice(0, 8).map((line) => {
    const cleaned = line.replace(/^[•\-*▪]\s*/, '').trim();
    const yearMatch = cleaned.match(/\b(19\d{2}|20\d{2})\b/);
    const parts = cleaned.split(/\s*[|—–-]\s*/).filter(Boolean);

    return {
      name: (parts[0] || cleaned).slice(0, 120),
      issuer: (parts[1] && !/^(19\d{2}|20\d{2})$/.test(parts[1]) ? parts[1] : '').slice(0, 100),
      year: yearMatch ? yearMatch[1] : '',
      credentialUrl: '',
    };
  });
};

/**
 * Parse an uploaded PDF resume file on disk and extract structured information.
 * Detects scanned/image-only PDFs clearly instead of fabricating results.
 */
const parseResumePdf = async (filePath) => {
  const dataBuffer = await fs.promises.readFile(filePath);
  // Copy into a standalone Uint8Array so byteOffset is always 0
  // (avoids pdf-parse/pdf.js reading from Node's shared Buffer slab pool on small PDFs).
  const pdfBytes = new Uint8Array(dataBuffer);

  let parsed;
  try {
    parsed = await pdfParse(pdfBytes);
  } catch (err) {
    return {
      analysisStatus: 'failed',
      analysisMessage:
        'Unable to extract text from this PDF (it may be corrupted or password-protected). Please upload another PDF or fill in your details manually below.',
      extractedText: '',
      extractedData: EMPTY_STRUCTURED_DATA(),
    };
  }

  const rawText = (parsed?.text || '').trim();

  // Detect scanned / image-based PDFs with little or no selectable text
  const alphaWords = rawText.match(/[A-Za-z]{2,}/g) || [];
  if (rawText.replace(/\s+/g, '').length < 40 || alphaWords.length < 8) {
    return {
      analysisStatus: 'scanned_pdf',
      analysisMessage:
        'No selectable text could be extracted from this PDF. It appears to be a scanned or image-based PDF. OCR is not enabled yet—please enter your details manually below or upload a text-based PDF.',
      extractedText: rawText,
      extractedData: EMPTY_STRUCTURED_DATA(),
    };
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const sections = splitSections(lines);
  const skills = await extractSkillsFromText(rawText);

  const extractedData = {
    fullName: extractFullName(lines),
    email: extractEmail(rawText),
    phone: extractPhone(rawText),
    skills,
    education: parseEducationSection(sections.education),
    experience: parseExperienceSection(sections.experience),
    projects: parseProjectsSection(sections.projects),
    certifications: parseCertificationsSection(sections.certifications),
  };

  return {
    analysisStatus: 'completed',
    analysisMessage: `Resume parsed successfully (${skills.length} technical skill${skills.length === 1 ? '' : 's'} detected). Please review and edit any details below.`,
    extractedText: rawText,
    extractedData,
  };
};

module.exports = {
  parseResumePdf,
  EMPTY_STRUCTURED_DATA,
};
