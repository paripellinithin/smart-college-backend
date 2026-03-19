const User = require('../models/userModel');
const Application = require('../models/applicationModel');
const { analyzeResume } = require('../utils/aiResumeAnalyzer');

const applyToJob = async (req, res) => {
    const { jobId } = req.body;
    const studentId = req.user._id;

    try {
        const student = await User.findById(studentId);
        if (!student.resumeUrl) {
            return res.status(400).json({ message: 'Please upload your resume before applying.' });
        }
        
        const existingApplication = await Application.findOne({ jobId, studentId });
        if (existingApplication) {
            return res.status(400).json({ message: 'You have already applied to this job.' });
        }

       
         
        const application = await Application.create({ 
            jobId, 
            studentId,
            resumeUrl: student.resumeUrl,      
            resumeScore: student.resumeScore,  
        });
        
        res.status(201).json(application);

    } catch (error) {
        res.status(500).json({ message: 'Server error while applying for job.' });
    }
};

const getApplicationStatus = async (req, res) => {
    const applications = await Application.find({ studentId: req.user._id })
        .populate('jobId', 'title company')
        .sort({ createdAt: -1 });
    res.json(applications);
};

const uploadResume = async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'Please upload a file.' });

    try {
        const student = await User.findById(req.user._id);
        const analysis = await analyzeResume(req.file.buffer, student);
        
        student.resumeScore = analysis.score;
        student.resumeFeedback = analysis.summary;
        await student.save();

        res.json({ message: 'Resume analysis passed!', score: analysis.score });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const saveResumeUrl = async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ message: 'URL is required.' });
    
    await User.findByIdAndUpdate(req.user._id, { resumeUrl: url });
    res.json({ message: 'Resume URL saved successfully.' });
};

module.exports = { applyToJob, getApplicationStatus, uploadResume, saveResumeUrl };
