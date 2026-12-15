// Laptop runner for the synthetic checks: runs them every 60 s until stopped.
// In the cloud, Cloud Scheduler calls /collect/minute instead, which runs the same checkAll().
// Run: npm run checks
import 'dotenv/config';
import postgres from 'postgres';
import { checkAll } from '../src/lib/server/checks.js';

const INTERVAL_MS = 60_000;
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
