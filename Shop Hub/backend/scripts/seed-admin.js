const bcrypt = require('bcryptjs');
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { checkDatabase, closeDatabase, migrateDatabase } = require('../src/db/postgres');
const User = require('../src/models/User');

const seedAdmin = async () => {
    const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FIRST_NAME = 'Platform', ADMIN_LAST_NAME = 'Admin' } = process.env;
    if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
        throw new Error('DATABASE_URL, ADMIN_EMAIL, and ADMIN_PASSWORD are required');
    }
    if (ADMIN_PASSWORD.length < 12) {
        throw new Error('ADMIN_PASSWORD must be at least 12 characters long');
    }

    await migrateDatabase();
    await checkDatabase();
    const email = ADMIN_EMAIL.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    const existingUser = await User.findOne({ email });

    if (existingUser) {
        existingUser.role = 'ADMIN';
        existingUser.status = 'ACTIVE';
        existingUser.isActive = true;
        existingUser.passwordHash = passwordHash;
        existingUser.password = passwordHash;
        await existingUser.save();
        console.log(`Admin account updated for ${email}`);
    } else {
        await User.create({
            firstName: ADMIN_FIRST_NAME,
            lastName: ADMIN_LAST_NAME,
            name: `${ADMIN_FIRST_NAME} ${ADMIN_LAST_NAME}`,
            email,
            passwordHash,
            password: passwordHash,
            role: 'ADMIN',
            status: 'ACTIVE'
        });
        console.log(`Admin account created for ${email}`);
    }
};

seedAdmin()
    .then(() => closeDatabase())
    .catch(async (error) => {
        console.error(error.message);
        await closeDatabase();
        process.exitCode = 1;
    });
