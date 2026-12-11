const mongoose = require('mongoose');

const jobMatchSchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    matchingPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    explanation: {
      type: String,
      default: '',
    },
    calculatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

jobMatchSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });

const JobMatch = mongoose.model('JobMatch', jobMatchSchema);

module.exports = JobMatch;
