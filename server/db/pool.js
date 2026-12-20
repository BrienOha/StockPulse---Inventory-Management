import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

export function createPoolConfig(env = process.env) {
  if (env.DATABASE_URL) {
    return { connectionString: env.DATABASE_URL };
  }

  return {
    host: env.PGHOST,
    port: env.PGPORT ? Number(env.PGPORT) : 5432,
    user: env.PGUSER || env.POSTGRES_USER,
    password: env.PGPASSWORD || env.POSTGRES_PASSWORD,
    database: env.PGDATABASE || env.POSTGRES_DB,
  };
}

export const pool = new Pool(createPoolConfig());

export async function checkDatabaseConnection(targetPool = pool) {
  await targetPool.query('SELECT 1');
  return true;
}
