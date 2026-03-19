const User = require('../models/userModel');
const generateToken = require('../utils/generateToken');


  const registerUser = async (req, res) => {
   
    const { email, password, name, branch, cgpa, skills } = req.body;

    
    const role = 'student';

    
    if (!email.endsWith('@vnrvjiet.in')) {
        return res.status(400).json({ message: 'Student registration requires a @vnrvjiet.in email.' });
    }

    
    const userExists = await User.findOne({ email });
    if (userExists) {
        return res.status(400).json({ message: 'User with this email already exists.' });
    }

    try {
        
        const user = await User.create({
            email,
            password,
            role,
            name,
            branch,
            cgpa,
            skills: skills ? skills.split(',').map(skill => skill.trim()) : []
        });

        
        const token = generateToken(user._id);

      
        res.cookie('jwt', token, {
            httpOnly: true, 
            secure: process.env.NODE_ENV !== 'development', 
            sameSite: 'strict', 
            maxAge: 30 * 24 * 60 * 60 * 1000, 
        });

       
        res.status(201).json({
            _id: user._id,
            email: user.email,
            role: user.role,
            name: user.name,
        });

    } catch (error) {
     
        res.status(400).json({ message: error.message });
    }
};

const loginUser = async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
        const token = generateToken(user._id);

        res.cookie('jwt', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV !== 'development', 
            sameSite: 'strict', 
            maxAge: 30 * 24 * 60 * 60 * 1000, 
        });

        res.json({
            _id: user._id,
            email: user.email,
            name: user.name,
            role: user.role,
        });
    } else {
        res.status(401).json({ message: 'Invalid email or password' });
    }
};


const getUserProfile = async (req, res) => {
    const user = await User.findById(req.user._id).select('-password');
    if (user) res.json(user);
    else res.status(404).json({ message: 'User not found' });
};



const logoutUser = (req, res) => {
   
    res.cookie('jwt', '', {
        httpOnly: true,
        expires: new Date(0),
    });
    res.status(200).json({ message: 'Logged out successfully' });
};


module.exports = { registerUser, loginUser, logoutUser,getUserProfile };

