const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
        type: String,
        enum: ['Applied', 'Reviewed', 'Shortlisted', 'Rejected'],
        default: 'Applied',
    },
   
    resumeUrl: { type: String, required: true },
    resumeScore: { type: Number, required: true },
}, { timestamps: true });

applicationSchema.index({ jobId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);