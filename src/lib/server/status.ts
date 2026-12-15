// Status lights (FR-1) and uptime, computed from uptime_checks.
import { sql } from './db';

export type Light = 'green' | 'amber' | 'red' | 'grey';

export interface ServiceStatus {
	key: string;
	name: string;
	light: Light;
	label: string;
	sentence: string;
	lastMs: number | null;
	lastCheckedAt: string | null;
	uptimePct: number | null;
	checks: number;
}

const SERVICES = [
	{ key: 'website', name: 'Website' },
	{ key: 'app', name: 'App' },
	{ key: 'accounts', name: 'Accounts' }
];

const STALE_MS = 2 * 60_000; // FR-1.6
const SLOW_P95_MS = 2_000; // FR-1.3
const P95_WINDOW_MS = 5 * 60_000;

interface Row {
	service: string;
	checked_at: Date;
	ok: boolean;
	response_ms: number | null;
	error: string | null;
}

function p95(values: number[]): number {
	if (!values.length) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.min(sorted.length - 1, Math.ceil(0.95 * sorted.length) - 1)];
}

function hhmm(d: Date) {
	return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function decide(recent: Row[], now: number): Pick<ServiceStatus, 'light' | 'label' | 'sentence'> {
	const latest = recent[0];
	if (!latest || now - latest.checked_at.getTime() > STALE_MS) {
		return {
			light: 'grey',
			label: "Couldn't check",
			sentence: latest
				? `No check result since ${hhmm(latest.checked_at)}.`
				: 'No check results yet.'
		};
	}
	// FR-1.4: 3 consecutive failures (one region for now).
	if (recent.length >= 3 && recent.slice(0, 3).every((r) => !r.ok)) {
		let start = recent[0];
		for (const r of recent) {
			if (r.ok) break;
			start = r;
		}
		return {
			light: 'red',
			label: 'Down',
			sentence: `Failing since ${hhmm(start.checked_at)}: ${latest.error ?? 'check failed'}.`
		};
	}
	const windowed = recent.filter((r) => now - r.checked_at.getTime() <= P95_WINDOW_MS && r.response_ms != null);
	const slow = p95(windowed.map((r) => r.response_ms!));
	if (!latest.ok) {
		return { light: 'amber', label: 'Slower than usual', sentence: `Last check failed: ${latest.error ?? 'unknown error'}.` };
	}
	if (slow > SLOW_P95_MS) {
		return {
			light: 'amber',
			label: 'Slower than usual',
			sentence: `Responding, but slow: ${(slow / 1000).toFixed(1)} s for the slowest checks in the last 5 minutes.`
		};
	}
	return { light: 'green', label: 'All good', sentence: 'Loading normally for visitors.' };
}

export async function loadStatus() {
	const now = Date.now();

	// One row per check: pivot the check_ok and response_ms metrics points.
	// The error text comes from the latest check_failing event for that check.
	const recent = await sql<Row[]>`
		with pts as (
			select object_id, time,
			       max(value) filter (where name = 'check_ok') as ok,
			       max(value) filter (where name = 'response_ms') as response_ms
			from metrics
			where object_id like 'check:%' and time > now() - interval '30 minutes'
			group by object_id, time
		), last_error as (
			select distinct on (eo.object_id) eo.object_id, e.attributes->>'error' as error
			from events e join event_objects eo on eo.event_id = e.id
			where e.type = 'check_failing'
			order by eo.object_id, e.time desc
		)
		select split_part(p.object_id, ':', 2) as service,
		       p.time as checked_at,
		       p.ok = 1 as ok,
		       p.response_ms::int as response_ms,
		       case when p.ok = 1 then null else le.error end as error
		from pts p left join last_error le on le.object_id = p.object_id
		order by p.time desc`;

	const totals = await sql<{ service: string; checks: number; passed: number; since: Date }[]>`
		select split_part(object_id, ':', 2) as service,
		       count(*)::int as checks,
		       count(*) filter (where value = 1)::int as passed,
		       min(time) as since
		from metrics
		where name = 'check_ok' and object_id like 'check:%'
		group by object_id`;

	const services: ServiceStatus[] = SERVICES.map(({ key, name }) => {
		const rows = recent.filter((r) => r.service === key);
		const t = totals.find((x) => x.service === key);
		return {
			key,
			name,
			...decide(rows, now),
			lastMs: rows[0]?.response_ms ?? null,
			lastCheckedAt: rows[0]?.checked_at.toISOString() ?? null,
			uptimePct: t && t.checks ? (100 * t.passed) / t.checks : null,
			checks: t?.checks ?? 0
		};
	});

	const allChecks = totals.reduce((n, t) => n + t.checks, 0);
	const allPassed = totals.reduce((n, t) => n + t.passed, 0);
	const since = totals.length ? new Date(Math.min(...totals.map((t) => t.since.getTime()))) : null;
	const lastUpdated = services
		.map((s) => s.lastCheckedAt)
		.filter(Boolean)
		.sort()
		.at(-1) ?? null;

	const lights = services.map((s) => s.light);
	const headline = lights.includes('red')
		? `${services.filter((s) => s.light === 'red').map((s) => s.name).join(' and ')} ${services.filter((s) => s.light === 'red').length > 1 ? 'are' : 'is'} down`
		: lights.includes('amber')
			? 'Flowstate is working, with a problem to watch'
			: lights.every((l) => l === 'grey')
				? "We couldn't check Flowstate just now"
				: 'Flowstate is working';

	return {
		services,
		headline,
		lastUpdated,
		uptime: {
			pct: allChecks ? (100 * allPassed) / allChecks : null,
			checks: allChecks,
			since: since?.toISOString() ?? null
		}
	};
}
