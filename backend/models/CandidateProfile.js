const mongoose = require('mongoose');

const educationItemSchema = new mongoose.Schema(
  {
    degree: { type: String, trim: true, default: '' },
    institution: { type: String, trim: true, default: '' },
    graduationYear: { type: String, trim: true, default: '' },
    grade: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const experienceItemSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    company: { type: String, trim: true, default: '' },
    duration: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    isInternship: { type: Boolean, default: false },
  },
  { _id: false }
);

const projectItemSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    techStack: { type: [String], default: [] },
    link: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const certificationItemSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    issuer: { type: String, trim: true, default: '' },
    year: { type: String, trim: true, default: '' },
    credentialUrl: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const candidateProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    phone: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    headline: { type: String, trim: true, maxlength: 160, default: '' },
    profilePicture: { type: String, trim: true, default: '' },
    skills: { type: [String], default: [] },
    education: { type: [educationItemSchema], default: [] },
    experience: { type: [experienceItemSchema], default: [] },
    projects: { type: [projectItemSchema], default: [] },
    certifications: { type: [certificationItemSchema], default: [] },
    linkedin: { type: String, trim: true, default: '' },
    github: { type: String, trim: true, default: '' },
    portfolio: { type: String, trim: true, default: '' },
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Job' }],
  },
  {
    timestamps: true,
  }
);

/**
 * Compute transparent profile completion percentage (0 - 100)
 * based on core candidate sections.
 */
candidateProfileSchema.statics.calculateCompletion = function (user, profile, hasResume = false) {
  const checks = [
    Boolean(user?.name?.trim()),
    Boolean(user?.email?.trim()),
    Boolean(profile?.phone?.trim()),
    Boolean(profile?.location?.trim()),
    Boolean(profile?.skills?.length > 0),
    Boolean(profile?.education?.length > 0),
    Boolean(profile?.projects?.length > 0 || profile?.experience?.length > 0),
    Boolean(profile?.linkedin?.trim() || profile?.github?.trim() || profile?.portfolio?.trim()),
    Boolean(hasResume),
    Boolean(profile?.certifications?.length > 0 || profile?.headline?.trim()),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

const CandidateProfile = mongoose.model('CandidateProfile', candidateProfileSchema);

module.exports = CandidateProfile;
