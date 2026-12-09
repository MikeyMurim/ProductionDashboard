// Creates the interim uptime_checks table (until the OCEL 2.0 schema replaces it).
// Safe to run more than once. Run: npm run db:setup-uptime
import 'dotenv/config';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_MIGRATION_URL, { max: 1 });

await sql`
	create table if not exists public.uptime_checks (
		id          bigserial primary key,
		checked_at  timestamptz not null default now(),
		service     text not null check (service in ('website', 'app', 'accounts')),
		url         text not null,
		ok          boolean not null,
		status_code integer,
		response_ms integer,
		error       text
	)`;
await sql`create index if not exists uptime_checks_service_time on public.uptime_checks (service, checked_at desc)`;
// RLS on with no policies: Supabase's public API keys can't read or write this table.
// The dashboard connects as the database owner, which RLS doesn't apply to.
await sql`alter table public.uptime_checks enable row level security`;

const [{ n }] = await sql`select count(*)::int as n from public.uptime_checks`;
console.log(`uptime_checks ready (${n} rows)`);
await sql.end();
