import { loadStatus } from '$lib/server/status';

export const load = async () => ({ status: await loadStatus() });
