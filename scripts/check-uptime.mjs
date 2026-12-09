// Synthetic checks (FR-14): every 60 s, load each page like a visitor would and
// record pass/fail + response time in uptime_checks.
// A check passes only if the page returns 2xx within 10 s AND contains its expected text.
//
// Interim runner: a loop on a laptop. On Cloud Run the same checkAll() will be
// called by Cloud Scheduler instead. Run: npm run checks
import 'dotenv/config';
import postgres from 'postgres';

export const TARGETS = [
	{ service: 'website', url: 'https://flowstate.software/', expect: 'Flowstate' },
	{ service: 'app', url: 'https://flowstate-frontend-vh0s.onrender.com/', expect: 'Welcome to Flowstate' },
	// Interim: the real sign-up page URL is still to be confirmed.
	{ service: 'accounts', url: 'https://flowstate.software/get-started', expect: 'Get Started' }
];

const TIMEOUT_MS = 10_000;
const INTERVAL_MS = 60_000;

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
	} catch (err) {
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

export async function checkAll(sql) {
	const rows = await Promise.all(TARGETS.map(checkOne));
	await sql`insert into public.uptime_checks ${sql(rows, 'service', 'url', 'ok', 'status_code', 'response_ms', 'error')}`;
	return rows;
}

const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 2 });

async function tick() {
	try {
		const rows = await checkAll(sql);
		const time = new Date().toLocaleTimeString();
		console.log(
			time,
			rows.map((r) => `${r.service} ${r.ok ? 'OK' : 'FAIL'} ${r.response_ms}ms${r.error ? ` (${r.error})` : ''}`).join(' | ')
		);
	} catch (err) {
		console.error(new Date().toLocaleTimeString(), 'Could not record checks:', err.message);
	}
}

await tick();
setInterval(tick, INTERVAL_MS);
