

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/userModel'); 
require('dotenv').config();


const adminCredentials = {
  name: 'Nithin',
  email: 'admin@vnrvjiet.in', 
  password: 'Nithin@232004', 
  role: 'tpo',
};


const createAdmin = async () => {

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected...');

    
    const adminExists = await User.findOne({ email: adminCredentials.email });
    if (adminExists) {
      console.log('Admin user with this email already exists.');
      mongoose.connection.close();
      return;
    }

    
    const admin = new User(adminCredentials);
    await admin.save();
    
    console.log('T&P Officer (Admin) user created successfully!');
    console.log(`Email: ${admin.email}`);
    
  } catch (error) {
    console.error('Error creating admin user:', error);
  } finally {
  
    mongoose.connection.close();
  }
};


createAdmin();
