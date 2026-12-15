// One-off: copy rows from the interim uptime_checks table into the OCEL store
// (metrics + a check object per service + an event whenever pass/fail changed).
// Safe to re-run: existing points are skipped. uptime_checks itself is left untouched.
import 'dotenv/config';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_MIGRATION_URL, { max: 1 });

const tables = await sql`
	select c.relname as name, c.relrowsecurity as rls
	from pg_class c
	where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
	order by 1`;
console.log('Tables:', tables.map((t) => `${t.name}${t.rls ? ' (rls)' : ''}`).join(', '));

await sql.begin(async (tx) => {
	await tx`
		insert into objects (id, type, attributes)
		select distinct 'check:' || service, 'check', jsonb_build_object('service', service, 'url', url)
		from uptime_checks
		on conflict (id) do nothing`;

	const m = await tx`
		insert into metrics (time, source, name, object_id, value)
		select checked_at, 'checker', 'response_ms', 'check:' || service, coalesce(response_ms, 0) from uptime_checks
		union all
		select checked_at, 'checker', 'check_ok', 'check:' || service, case when ok then 1 else 0 end from uptime_checks
		on conflict do nothing`;

	// Events only where the result changed (and the first check of each service).
	const e = await tx`
		with ordered as (
			select *, lag(ok) over (partition by service order by checked_at) as prev_ok
			from uptime_checks
		), changes as (
			select * from ordered where prev_ok is null or prev_ok <> ok
		), ins as (
			insert into events (id, type, time, source, attributes)
			select 'checker:' || service || ':' || to_char(checked_at at time zone 'UTC', 'YYYYMMDD"T"HH24MISS.MS'),
			       case when ok then 'check_passing' else 'check_failing' end,
			       checked_at, 'checker',
			       jsonb_build_object('status_code', status_code, 'response_ms', response_ms, 'error', error)
			from changes
			on conflict (id) do nothing
			returning id
		)
		insert into event_objects (event_id, object_id, qualifier)
		select ins.id, 'check:' || split_part(ins.id, ':', 2), 'check' from ins
		on conflict do nothing
		returning event_id`;

	console.log(`Copied ${m.count} metric points and ${e.count} change events.`);
});

await sql.end();
