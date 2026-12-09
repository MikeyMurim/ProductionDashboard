import postgres from 'postgres';
import { env } from '$env/dynamic/private';

// One pooled client per server process. prepare: false is required by
// Supabase's transaction pooler (port 6543).
export const sql = postgres(env.DATABASE_URL, { prepare: false, max: 5 });
