const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');

dotenv.config();

const seedAdmin = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
            connectTimeoutMS: 10000,
        });
        console.log('MongoDB Connected for Seeding');

        // Check if admin exists
        const adminExists = await User.findOne({ username: 'admin' });

        if (adminExists) {
            console.log('Admin user already exists. Deleting and re-creating...');
            await User.deleteOne({ username: 'admin' });
        }

        await User.create({
            username: 'admin',
            password: 'password123',
            name: 'System Administrator',
            role: 'admin',
            isActive: true
        });

        console.log('');
        console.log('=== Default Admin user created! ===');
        console.log('Username: admin');
        console.log('Password: password123');
        console.log('===================================');

        process.exit(0);
    } catch (error) {
        console.error('Seed Error:', error.message);
        process.exit(1);
    }
};

seedAdmin();
