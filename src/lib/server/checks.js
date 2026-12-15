// Synthetic checks (FR-14): load each page like a visitor would.
// A check passes only if the page returns 2xx within 10 s AND contains its expected text.
//
// Storage (OCEL store): every check writes two metrics points for its check object
// (response_ms, check_ok = 1/0). An event (check_failing / check_passing) is recorded
// only when a check's result changes, so the event log stays small and readable.
//
// Shared by the Cloud Run endpoint (/collect/minute, called by Cloud Scheduler)
// and the laptop runner (npm run checks). Plain JS so both can import it.

export const TARGETS = [
	{ service: 'website', url: 'https://flowstate.software/', expect: 'Flowstate' },
	{ service: 'app', url: 'https://flowstate-frontend-vh0s.onrender.com/', expect: 'Welcome to Flowstate' },
	// Interim: the real sign-up page URL is still to be confirmed.
	{ service: 'accounts', url: 'https://flowstate.software/get-started', expect: 'Get Started' }
];

const TIMEOUT_MS = 10_000;

/** @param {{ service: string, url: string, expect: string }} target */
async function checkOne({ service, url, expect }) {
	const started = performance.now();
	try {
		const res = await fetch(url, {
			signal: AbortSignal.timeout(TIMEOUT_MS),
			headers: { 'user-agent': 'FlowstateDashboard-SyntheticCheck/0.1' },
			redirect: 'follow'
		});
		const body = await res.text();
		const response_ms = Math.round(performance.now() - started);
		let error = null;
		if (!res.ok) error = `HTTP ${res.status}`;
		else if (!body.includes(expect)) error = `Missing expected text "${expect}"`;
		return { service, url, ok: !error, status_code: res.status, response_ms, error };
	} catch (/** @type {any} */ err) {
		const timedOut = err.name === 'TimeoutError';
		return {
			service,
			url,
			ok: false,
			status_code: null,
			response_ms: timedOut ? TIMEOUT_MS : Math.round(performance.now() - started),
			error: timedOut ? 'No response within 10 s' : String(err.cause?.code ?? err.message)
		};
	}
}

/**
 * Run every check once and record the results.
 * @param {import('postgres').Sql} sql
 */
export async function checkAll(sql) {
	const time = new Date();
	const rows = await Promise.all(TARGETS.map(checkOne));

	await sql.begin(async (/** @type {any} */ tx) => {
		await tx`
			insert into objects ${tx(
				rows.map((r) => ({ id: `check:${r.service}`, type: 'check', attributes: { service: r.service, url: r.url } })),
				'id',
				'type',
				'attributes'
			)}
			on conflict (id) do update set attributes = excluded.attributes`;

		// Previous result per check, to spot changes.
		const prev = await tx`
			select distinct on (object_id) object_id, value
			from metrics
			where name = 'check_ok' and object_id in ${tx(rows.map((r) => `check:${r.service}`))}
			order by object_id, time desc`;
		const prevOk = new Map(prev.map((/** @type {any} */ p) => [p.object_id, p.value === 1]));

		await tx`
			insert into metrics ${tx(
				rows.flatMap((r) => [
					{ time, source: 'checker', name: 'response_ms', object_id: `check:${r.service}`, value: r.response_ms },
					{ time, source: 'checker', name: 'check_ok', object_id: `check:${r.service}`, value: r.ok ? 1 : 0 }
				]),
				'time',
				'source',
				'name',
				'object_id',
				'value'
			)}
			on conflict do nothing`;

		for (const r of rows) {
			const objectId = `check:${r.service}`;
			if (prevOk.get(objectId) === r.ok) continue;
			const id = `checker:${r.service}:${time.toISOString()}`;
			await tx`
				insert into events (id, type, time, source, attributes)
				values (${id}, ${r.ok ? 'check_passing' : 'check_failing'}, ${time}, 'checker',
				        ${tx.json({ status_code: r.status_code, response_ms: r.response_ms, error: r.error })})
				on conflict (id) do nothing`;
			await tx`insert into event_objects (event_id, object_id, qualifier) values (${id}, ${objectId}, 'check') on conflict do nothing`;
		}
	});
	return rows;
}
