<script lang="ts">
	import '../app.css';
	import TopBar from '$lib/components/TopBar.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<title>Flowstate · Production Dashboard</title>
</svelte:head>

<div class="voice-reading flex min-h-screen flex-col">
	<TopBar />
	<main class="flex-1">
		{@render children()}
	</main>
	<footer class="border-t border-fs-line bg-white">
		<div class="container-wide flex h-14 items-center justify-between">
			<span class="font-fs-mono text-[11px] uppercase tracking-[.16em] text-fs-muted">Production dashboard · read-only</span>
			<span class="ph h-2.5 w-28"></span>
		</div>
	</footer>
</div>
