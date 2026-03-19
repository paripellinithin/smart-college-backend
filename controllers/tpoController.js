const User = require('../models/userModel');
const Job = require('../models/jobModel');
const Application = require('../models/applicationModel');
const sendEmail = require('../utils/sendEmail');
const { evaluateResumeForJob } = require('../utils/aiResumeAnalyzer');
const axios = require('axios');
const pdf = require('pdf-parse');
const { Parser } = require('json2csv');

const postJob = async (req, res) => {
    const { title, company, description, eligibility, skillsRequired, deadline } = req.body;
    try {
        const createdJob = await Job.create({ title, company, description, eligibility, skillsRequired, deadline, postedBy: req.user._id });

        (async () => {
            try {
                const eligibleStudents = await User.find({
                    role: 'student',
                    'cgpa': { $gte: eligibility.cgpa },
                    'branch': { $in: eligibility.branches }
                });
                if (eligibleStudents.length > 0) {
                    const recipients = eligibleStudents.map(s => s.email);
                    await sendEmail({
                        to: process.env.EMAIL_USER,
                        bcc: recipients.join(','),
                        subject: `New Job Opportunity: ${title} at ${company}`,
                        html: `<h1>A New Job Has Been Posted!</h1><p>A new job opportunity, <strong>${title}</strong> at <strong>${company}</strong>, has been posted on the portal, and you are eligible to apply!</p><p><strong>Application Deadline:</strong> ${new Date(deadline).toLocaleDateString()}</p><p>Please log in to the portal to apply.</p>`
                    });
                }
            } catch (emailError) { console.error("Failed to send new job emails:", emailError); }
        })();
        res.status(201).json(createdJob);
    } catch (error) { res.status(400).json({ message: 'Failed to post job.', error: error.message }); }
};

const getPostedJobs = async (req, res) => {
    const jobs = await Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
    res.json(jobs);
};

const getApplicantsForJob = async (req, res) => {
    const { jobId } = req.params;
    try {

        const applications = await Application.find({ jobId })
            .populate({ 
                path: 'studentId', 
                select: 'name email cgpa branch' 
            });
            
        res.json(applications);
    } catch (error) {
        console.error('Error fetching applicants:', error);
        res.status(500).json({ message: 'Server error while fetching applicants.' });
    }
};

const updateApplicationStatus = async (req, res) => {
    const { appId } = req.params;
    const { status } = req.body;
    try {
        const application = await Application.findByIdAndUpdate(appId, { status }, { new: true }).populate('studentId').populate('jobId');
        if (!application) return res.status(404).json({ message: 'Application not found' });

        if (status === 'Shortlisted' || status === 'Rejected') {
            await sendEmail({
                to: application.studentId.email,
                subject: `Application Status Update for ${application.jobId.company}`,
                html: `<h1>Application Status Update</h1><p>Hi ${application.studentId.name},</p><p>The status of your application for the role of <strong>${application.jobId.title}</strong> has been updated to: <strong>${status}</strong>.</p>`
            });
        }
        res.json(application);
    } catch (error) { res.status(500).json({ message: 'Server error while updating status.' }); }
};

const aiFilterApplicants = async (req, res) => {
    const { jobId } = req.params;
    const MINIMUM_RESUME_SCORE = 50;

    try {
        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }

        const applications = await Application.find({ jobId, status: 'Applied' }).populate('studentId');

        for (const app of applications) {
            const student = app.studentId;
            let newStatus = app.status;

           
            if (app.resumeScore < MINIMUM_RESUME_SCORE) {
                newStatus = 'Rejected';
            } else {
              
                try {
                    const response = await axios.get(app.resumeUrl, { responseType: 'arraybuffer' });
                    const pdfBuffer = Buffer.from(response.data, 'binary');
                    const data = await pdf(pdfBuffer);
                    const resumeText = data.text;

                    const evaluation = await evaluateResumeForJob(resumeText, job);
                    
                    
                    if (evaluation.isMatch) {
                        newStatus = 'Shortlisted';
                    } else {
                        newStatus = 'Rejected';
                    }
                } catch (aiError) {
                  
                    console.error(`AI analysis failed for student ${student.email}, defaulting to Rejected:`, aiError);
                    newStatus = 'Rejected'; 
                }
            }
            
          
            app.status = newStatus;
            await app.save();
        }

    
        const updatedApplications = await Application.find({ jobId }).populate({
            path: 'studentId',
            select: 'name email cgpa branch'
        });

        res.json(updatedApplications);

    } catch (error) {
        console.error('Error during AI filtering:', error);
        res.status(500).json({ message: 'Server error during AI filtering process.' });
    }
};




const downloadShortlistedCSV = async (req, res) => {
    const { jobId } = req.params;
    try {
        const applications = await Application.find({ jobId, status: 'Shortlisted' }).populate('studentId', 'name email cgpa branch skills');
        if (applications.length === 0) return res.status(404).json({ message: 'No shortlisted candidates found.' });

        const fields = [
            { label: 'Name', value: 'studentId.name' },
            { label: 'Email', value: 'studentId.email' },
            { label: 'CGPA', value: 'studentId.cgpa' },
            { label: 'Branch', value: 'studentId.branch' },
            { label: 'Skills', value: (row) => row.studentId.skills.join(', ') },
        ];
        const parser = new Parser({ fields });
        const csv = parser.parse(applications);
        res.header('Content-Type', 'text/csv');
        res.attachment(`shortlisted-${jobId}.csv`);
        res.status(200).send(csv);
    } catch (error) { res.status(500).json({ message: 'Error generating CSV.' }); }
};

const sendDeadlineReminder = async (req, res) => {
    const { jobId } = req.params;
    try {
        const job = await Job.findById(jobId);
        if (!job) return res.status(404).json({ message: 'Job not found.' });

        const eligibleStudents = await User.find({ role: 'student', cgpa: { $gte: job.eligibility.cgpa }, branch: { $in: job.eligibility.branches } });
        const appliedApplications = await Application.find({ jobId });
        const appliedStudentIds = appliedApplications.map(app => app.studentId.toString());
        const studentsToRemind = eligibleStudents.filter(s => !appliedStudentIds.includes(s._id.toString()));

        if (studentsToRemind.length === 0) return res.status(200).json({ message: 'All eligible students have already applied.' });

        const recipients = studentsToRemind.map(s => s.email);
        await sendEmail({
            to: process.env.EMAIL_USER,
            bcc: recipients.join(','),
            subject: `Reminder: Application Deadline for ${job.title}`,
            html: `<h1>Application Deadline Approaching!</h1><p>This is a reminder that the application deadline for the <strong>${job.title}</strong> role at <strong>${job.company}</strong> is approaching.</p><p>Please log in to the portal to apply before the deadline: ${new Date(job.deadline).toLocaleDateString()}.</p>`
        });
        res.status(200).json({ message: `Reminder emails sent to ${studentsToRemind.length} students.` });
    } catch (error) { res.status(500).json({ message: 'Server error while sending reminders.' }); }
};

const getDashboardStats = async (req, res) => {
    const totalJobs = await Job.countDocuments({ postedBy: req.user._id });
    const jobsPostedByUser = await Job.find({ postedBy: req.user._id }).select('_id');
    const jobIds = jobsPostedByUser.map(job => job._id);
    const totalApplications = await Application.countDocuments({ jobId: { $in: jobIds } });
    const totalStudents = await User.countDocuments({ role: 'student' });
    res.json({ totalJobs, totalApplications, totalStudents });
};

module.exports = { postJob, getPostedJobs, getApplicantsForJob, updateApplicationStatus, aiFilterApplicants, downloadShortlistedCSV, sendDeadlineReminder, getDashboardStats };

