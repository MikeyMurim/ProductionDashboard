// Read-only connection check for both Supabase pooler URLs in .env.
// Run: npm run db:check
import 'dotenv/config';
import postgres from 'postgres';

const targets = [
	['DATABASE_URL (transaction pooler)', process.env.DATABASE_URL],
	['DATABASE_MIGRATION_URL (session pooler)', process.env.DATABASE_MIGRATION_URL]
];

let failed = false;

for (const [name, url] of targets) {
	if (!url || url.includes('[YOUR-PASSWORD]')) {
		console.log(`✗ ${name}: not set, or the password is still [YOUR-PASSWORD]`);
		failed = true;
		continue;
	}
	// prepare: false is required by the transaction pooler.
	const sql = postgres(url, { prepare: false, max: 1, connect_timeout: 10 });
	try {
		const [row] = await sql`
			select current_database() as db,
			       current_user as "user",
			       split_part(version(), ' ', 2) as pg,
			       (select count(*)::int from information_schema.tables
			         where table_schema = 'public') as public_tables`;
		console.log(
			`✓ ${name}: connected to "${row.db}" as ${row.user}, Postgres ${row.pg}, ${row.public_tables} tables in public`
		);
	} catch (err) {
		// Never print the URL: it contains the password.
		console.log(`✗ ${name}: ${err.code ?? ''} ${err.message}`);
		failed = true;
	} finally {
		await sql.end({ timeout: 5 });
	}
}

process.exit(failed ? 1 : 0);
