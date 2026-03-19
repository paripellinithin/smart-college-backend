const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const cookieParser = require('cookie-parser');
 


const authRoutes = require('./routes/authRoutes');
const jobRoutes = require('./routes/jobRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const tpoRoutes = require('./routes/tpoRoutes');
const chatRoutes = require('./routes/chatRoutes'); 

const app = express();
app.use(cors({
    origin: 'http://localhost:3000',  
    credentials: true,
}));
app.use(cookieParser());  
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/tpo', tpoRoutes);
app.use('/api/chat', chatRoutes); 

app.get('/', (req, res) => res.send('AI Job Portal API is running successfully.'));

const PORT = process.env.PORT || 5001;
mongoose.connect(process.env.MONGO_URI)
    .then(() => app.listen(PORT, () => console.log(`Server running on port: ${PORT}`)))
    .catch((error) => console.error(`${error} did not connect`));
