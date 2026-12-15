// Liveness check for Cloud Run deploys. Doesn't touch the database.
// (Not /healthz: Cloud Run reserves paths ending in /healthz.)
export const GET = () => new Response('ok', { headers: { 'content-type': 'text/plain' } });
