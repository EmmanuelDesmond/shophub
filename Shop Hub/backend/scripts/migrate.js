require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { closeDatabase, migrateDatabase } = require('../src/db/postgres');

migrateDatabase()
    .then(() => console.log('Supabase Postgres schema is up to date'))
    .catch((error) => {
        console.error('Database migration failed:', error.message);
        process.exitCode = 1;
    })
    .finally(() => closeDatabase());
