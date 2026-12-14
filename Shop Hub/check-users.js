import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const backendRequire = createRequire(path.join(rootDir, 'backend', 'package.json'));
backendRequire('dotenv').config({ path: path.join(rootDir, 'backend', '.env') });
const { closeDatabase, checkDatabase } = backendRequire('./src/db/postgres');
const User = backendRequire('./src/models/User');

async function checkUsers() {
    try {
        await checkDatabase();
        const users = await User.find().select('name email role');
        console.log('Existing users:');
        users.forEach(user => {
            console.log(`- ${user.name}: ${user.email} (${user.role})`);
        });

        if (users.length === 0) {
            console.log('No users found in database');
        }

    } catch (error) {
        console.error('Error checking users:', error);
        process.exitCode = 1;
    } finally {
        await closeDatabase();
    }
}

checkUsers();