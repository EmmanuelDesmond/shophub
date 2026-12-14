require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

let pool;

const getPool = () => {
    if (!process.env.DATABASE_URL) {
        throw new Error('DATABASE_URL is required to connect to Supabase Postgres');
    }

    if (!pool) {
        pool = new Pool({
            connectionString: process.env.DATABASE_URL,
            ssl: { rejectUnauthorized: true },
            max: 5,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 10000
        });
        pool.on('error', (error) => {
            console.error('Unexpected Supabase Postgres pool error:', error);
        });
    }

    return pool;
};

const query = (text, values) => getPool().query(text, values);

const checkDatabase = async () => {
    await query('SELECT 1');
    return true;
};

const migrateDatabase = async () => {
    const client = await getPool().connect();
    const migrationPath = path.resolve(__dirname, '../../supabase/migrations/0001_app_documents.sql');
    try {
        await client.query('BEGIN');
        await client.query(fs.readFileSync(migrationPath, 'utf8'));
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

const closeDatabase = async () => {
    if (pool) {
        await pool.end();
        pool = undefined;
    }
};

module.exports = {
    query,
    checkDatabase,
    migrateDatabase,
    closeDatabase
};
