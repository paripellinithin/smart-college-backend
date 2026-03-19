const Job = require('../models/jobModel');
const User = require('../models/userModel');

const getEligibleJobs = async (req, res) => {
    const student = await User.findById(req.user._id);
    if (!student) return res.status(404).json({ message: 'Student profile not found.' });
    
    const jobs = await Job.find({
        'eligibility.cgpa': { $lte: student.cgpa },
        'eligibility.branches': student.branch,
        'deadline': { $gte: new Date() }
    }).populate('postedBy', 'name email').sort({ createdAt: -1 });
    res.json(jobs);
};

const getJobById = async (req, res) => {
    const job = await Job.findById(req.params.id);
    if (job) res.json(job);
    else res.status(404).json({ message: 'Job not found' });
};

module.exports = { getEligibleJobs, getJobById };







