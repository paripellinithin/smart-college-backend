const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

const protect = async (req, res, next) => {
    let token;

    
    if (req.cookies.jwt) {
        try {
            token = req.cookies.jwt;
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
            next();
        } catch (error) {
            res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        res.status(401).json({ message: 'Not authorized, no token' });
    }
};

const tpoOnly = (req, res, next) => {
    if (req.user && req.user.role === 'tpo') next();
    else res.status(403).json({ message: 'Not authorized as a T&P Officer' });
};

const studentOnly = (req, res, next) => {
    if (req.user && req.user.role === 'student') next();
    else res.status(403).json({ message: 'Not authorized as a Student' });
};

module.exports = { protect, tpoOnly, studentOnly };
