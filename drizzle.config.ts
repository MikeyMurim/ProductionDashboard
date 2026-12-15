import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	dialect: 'postgresql',
	schema: './src/lib/server/schema.ts',
	out: './drizzle',
	// Session pooler: migrations need a session, not the transaction pooler.
	dbCredentials: { url: process.env.DATABASE_MIGRATION_URL! }
});
