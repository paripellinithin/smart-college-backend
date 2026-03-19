const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['student', 'tpo'], required: true },
    name: { type: String },
    cgpa: {
        type: Number,
        
        min: [1, 'CGPA must be at least 1'],
        max: [10, 'CGPA cannot be more than 10'],
    },
    branch: { type: String },
    skills: [{ type: String }], 
    resumeUrl: { type: String, default: '' },
    resumeScore: { type: Number, default: 0 },
    resumeFeedback: { type: String, default: '' },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

userSchema.methods.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
