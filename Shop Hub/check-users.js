// Script to check existing users in the database
import mongoose from 'mongoose';

// Connect to MongoDB
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/shop-hub');
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error('Database connection error:', error);
        process.exit(1);
    }
};

// User schema (simplified)
const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String,
    role: String,
    resetPasswordToken: String,
    resetPasswordExpiry: Date,
});

const User = mongoose.model('User', userSchema);

async function checkUsers() {
    try {
        await connectDB();

        const users = await User.find({}, 'name email role');
        console.log('Existing users:');
        users.forEach(user => {
            console.log(`- ${user.name}: ${user.email} (${user.role})`);
        });

        if (users.length === 0) {
            console.log('No users found in database');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error checking users:', error);
        process.exit(1);
    }
}

checkUsers();