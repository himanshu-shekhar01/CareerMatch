const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function () {
        return !this.isExternal;
      },
      default: null,
      index: true,
    },
    isExternal: {
      type: Boolean,
      default: false,
      index: true,
    },
    sourcePlatform: {
      type: String,
      trim: true,
      default: 'CareerMatch',
      index: true,
    },
    externalId: {
      type: String,
      trim: true,
      default: '',
    },
    externalUrl: {
      type: String,
      trim: true,
      default: '',
    },
    syncedAt: {
      type: Date,
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [2, 'Job title must be at least 2 characters'],
      maxlength: [120, 'Job title cannot exceed 120 characters'],
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    companyLogo: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [20, 'Job description must be at least 20 characters'],
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    experience: {
      type: String,
      trim: true,
      default: '0-2 years',
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
    },
    employmentType: {
      type: String,
      enum: {
        values: ['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'],
        message: 'Invalid employment type',
      },
      default: 'Full-time',
    },
    salaryRange: {
      min: { type: Number, default: 0, min: 0 },
      max: { type: Number, default: 0, min: 0 },
      currency: { type: String, trim: true, default: 'INR' },
    },
    applicationDeadline: {
      type: Date,
      required: function () {
        return !this.isExternal;
      },
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    status: {
      type: String,
      enum: {
        values: ['Active', 'Closed'],
        message: 'Status must be Active or Closed',
      },
      default: 'Active',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ title: 'text', companyName: 'text', description: 'text', location: 'text' });
jobSchema.index(
  { sourcePlatform: 1, externalId: 1 },
  {
    unique: true,
    partialFilterExpression: { isExternal: true, externalId: { $gt: '' } },
  }
);

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;




