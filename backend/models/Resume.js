const mongoose = require('mongoose');

const resumeEducationSchema = new mongoose.Schema(
  {
    degree: { type: String, trim: true, default: '' },
    institution: { type: String, trim: true, default: '' },
    graduationYear: { type: String, trim: true, default: '' },
    grade: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const resumeExperienceSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    company: { type: String, trim: true, default: '' },
    duration: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    isInternship: { type: Boolean, default: false },
  },
  { _id: false }
);

const resumeProjectSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    techStack: { type: [String], default: [] },
    link: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const resumeCertificationSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    issuer: { type: String, trim: true, default: '' },
    year: { type: String, trim: true, default: '' },
    credentialUrl: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const structuredResumeDataSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    skills: { type: [String], default: [] },
    education: { type: [resumeEducationSchema], default: [] },
    experience: { type: [resumeExperienceSchema], default: [] },
    projects: { type: [resumeProjectSchema], default: [] },
    certifications: { type: [resumeCertificationSchema], default: [] },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // One active resume per candidate
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true,
    },
    storedFileName: {
      type: String,
      required: true,
      trim: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    extractedText: {
      type: String,
      default: '',
    },
    // Original automated extraction snapshot (never overwritten by manual edits)
    extractedData: {
      type: structuredResumeDataSchema,
      default: () => ({}),
    },
    // Candidate-verified data (never overwritten automatically without permission)
    correctedData: {
      type: structuredResumeDataSchema,
      default: () => ({}),
    },
    hasManualCorrections: {
      type: Boolean,
      default: false,
    },
    analysisStatus: {
      type: String,
      enum: ['pending', 'completed', 'scanned_pdf', 'failed'],
      default: 'pending',
    },
    analysisMessage: {
      type: String,
      default: '',
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Resume = mongoose.model('Resume', resumeSchema);

module.exports = Resume;
