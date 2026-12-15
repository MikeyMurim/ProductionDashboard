// Called by Cloud Scheduler (job collect-minute) once a minute.
// Runs the synthetic checks once and stores the results.
//
// Who can call it: while the Cloud Run service is private, Cloud Run itself only lets
// in callers with the Invoker role (dashboard-scheduler and the dashboard-devs team).
// Before the service is made public, this route must verify the Scheduler's
// Google-signed token itself (see README, "Who can reach what").
import { json } from '@sveltejs/kit';
import { sql } from '$lib/server/db';
import { checkAll } from '$lib/server/checks.js';

export const POST = async () => {
	try {
		const rows = await checkAll(sql);
		console.log(
			'checks',
			rows.map((r) => `${r.service} ${r.ok ? 'OK' : 'FAIL'} ${r.response_ms}ms${r.error ? ` (${r.error})` : ''}`).join(' | ')
		);
		return json({ ok: true, checks: rows.map(({ service, ok, response_ms, error }) => ({ service, ok, response_ms, error })) });
	} catch (err) {
		console.error('Could not record checks:', err);
		// 500 tells Cloud Scheduler the run failed, so it shows in the job's history.
		return json({ ok: false, error: 'Could not record checks' }, { status: 500 });
	}
};
