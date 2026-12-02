<script lang="ts">
	/*
	 * Main page, layout and styling only. No data is wired in: every value is a
	 * placeholder block (.ph / .ph-dark), so the page shows its shape and
	 * styling without any real numbers.
	 *
	 * Order follows principle P-1: what the system fixed comes before what needs
	 * a person, and both come before the growth numbers and the feed.
	 */
	const services = ['Website', 'App', 'Accounts'];
	const numbers = ['Visitors', 'Sign-ups', 'Active users', 'Uptime'];
	const providers = ['Checks', 'Cloudflare', 'Render', 'GitHub', 'Clerk', 'Analytics'];

	// Varied widths so the placeholder feed reads like real rows of text.
	const feed = [
		[62, 30],
		[48, 22],
		[71, 0],
		[55, 26],
		[40, 0],
		[66, 30],
		[52, 22],
		[44, 0],
		[58, 26]
	];
	const incidents = [8, 23, 31, 52, 58, 77, 90];
</script>

<!-- Status band: the website's dark two-tone hero, cut down to dashboard height -->
<section class="hero-bg relative overflow-hidden">
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 bg-[radial-gradient(110%_120%_at_80%_0%,rgba(26,163,160,.13),rgba(20,24,29,0)_60%)]"
	></div>

	<div class="container-wide relative pb-10 pt-10 md:pb-12 md:pt-12">
		<div class="flex flex-wrap items-end justify-between gap-6">
			<div class="min-w-0">
				<span class="font-fs-mono text-[13px] font-extrabold uppercase tracking-[.16em] text-fs-blue-line">
					Status
				</span>
				<div class="mt-5 space-y-3" aria-hidden="true">
					<span class="ph-dark h-11 w-[min(520px,80vw)] md:h-14"></span>
					<span class="ph-dark h-11 w-[min(340px,55vw)] md:h-14"></span>
				</div>
			</div>
			<div class="flex items-center gap-2.5">
				<span class="font-fs-mono text-[11px] uppercase tracking-[.16em] text-white/45">Last updated</span>
				<span class="ph-dark h-3 w-14"></span>
			</div>
		</div>

		<!-- Status lights -->
		<div class="mt-10 grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 md:grid-cols-3">
			{#each services as name}
				<div class="flex items-center gap-4 bg-[#1a2027]/95 px-5 py-5">
					<span class="relative flex h-10 w-10 flex-none items-center justify-center rounded-full border border-white/15">
						<span class="h-3 w-3 rounded-full bg-fs-muted"></span>
					</span>
					<div class="min-w-0 flex-1">
						<p class="font-fs-title text-[19px] font-semibold text-white">{name}</p>
						<span class="ph-dark mt-2 h-2.5 w-24"></span>
					</div>
					<span class="ph-dark h-6 w-[72px] rounded-pill"></span>
				</div>
			{/each}
		</div>
	</div>
</section>

<div class="container-wide space-y-6 py-8 md:py-10">
	<!-- Fixed by itself / Needs a person -->
	<div class="grid gap-6 lg:grid-cols-12">
		<section class="panel p-6 lg:col-span-8">
			<div class="flex items-start justify-between gap-4">
				<div>
					<h2 class="eyebrow">Fixed by itself</h2>
					<div class="mt-4 flex items-baseline gap-4">
						<span class="ph h-12 w-20"></span>
						<span class="ph h-3.5 w-48"></span>
					</div>
				</div>
				<span class="ph h-7 w-24 rounded-pill"></span>
			</div>

			<!-- Incident strip across the period -->
			<div class="mt-8">
				<div class="relative h-9 rounded-[6px] bg-fs-offwhite ring-1 ring-inset ring-fs-line">
					{#each incidents as left, i}
						<span
							class="absolute top-1/2 h-4 -translate-y-1/2 rounded-[3px] {i === 4 ? 'bg-fs-slate/30' : 'bg-fs-line'}"
							style="left:{left}%; width:{i % 3 === 0 ? 2.2 : 1.2}%"
						></span>
					{/each}
				</div>
				<div class="mt-2 flex justify-between font-fs-mono text-[11px] uppercase tracking-[.14em] text-fs-muted">
					<span class="ph h-2 w-10"></span>
					<span class="ph h-2 w-10"></span>
					<span class="ph h-2 w-10"></span>
					<span class="ph h-2 w-10"></span>
				</div>
			</div>
		</section>

		<section class="panel flex flex-col p-6 lg:col-span-4">
			<h2 class="eyebrow">Needs a person</h2>
			<div class="mt-5 flex flex-1 flex-col items-start justify-center gap-3 rounded-[10px] border border-dashed border-fs-line px-5 py-6">
				<span class="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-fs-line">
					<svg viewBox="0 0 24 24" class="h-4 w-4 text-fs-muted" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
				</span>
				<span class="ph h-3 w-36"></span>
				<span class="ph h-2.5 w-24"></span>
			</div>
		</section>
	</div>

	<!-- Key numbers: one panel split by hairlines, not four floating tiles -->
	<section class="panel overflow-hidden">
		<div class="flex items-center justify-between border-b border-fs-line px-6 py-4">
			<h2 class="eyebrow">Growth</h2>
			<span class="ph h-2.5 w-28"></span>
		</div>
		<div class="grid grid-cols-2 divide-fs-line md:grid-cols-4 md:divide-x [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-fs-line md:[&>*:nth-child(-n+2)]:border-b-0 [&>*:nth-child(odd)]:border-r [&>*:nth-child(odd)]:border-fs-line md:[&>*:nth-child(odd)]:border-r-0">
			{#each numbers as label}
				<div class="px-6 py-6">
					<p class="font-fs-mono text-[11px] font-bold uppercase tracking-[.16em] text-fs-slate">{label}</p>
					<span class="ph mt-4 h-9 w-24"></span>
					<span class="ph mt-3 h-2.5 w-16"></span>
					<svg viewBox="0 0 120 28" class="mt-5 h-7 w-full" preserveAspectRatio="none" aria-hidden="true">
						<line x1="0" y1="20" x2="120" y2="20" stroke="var(--fs-line)" stroke-width="1.5" stroke-dasharray="3 4" />
					</svg>
				</div>
			{/each}
		</div>
	</section>

	<!-- Feed + charts -->
	<div class="grid gap-6 lg:grid-cols-12">
		<section class="panel lg:col-span-7">
			<div class="flex items-center justify-between border-b border-fs-line px-6 py-4">
				<h2 class="eyebrow">What happened</h2>
				<div class="flex gap-2">
					<span class="ph h-6 w-14 rounded-pill"></span>
					<span class="ph h-6 w-14 rounded-pill"></span>
					<span class="ph h-6 w-14 rounded-pill"></span>
				</div>
			</div>
			<ol class="divide-y divide-fs-line">
				{#each feed as [main, chip], i}
					<li class="grid grid-cols-[56px_14px_1fr_auto] items-center gap-3 px-6 py-[14px]">
						<span class="ph h-2.5 w-11"></span>
						<span class="relative flex h-full items-center justify-center">
							{#if i < feed.length - 1}
								<span class="absolute top-1/2 h-[calc(100%+28px)] w-px bg-fs-line"></span>
							{/if}
							<span class="relative h-2 w-2 rounded-full border-[1.5px] border-fs-muted bg-white"></span>
						</span>
						<span class="ph h-3" style="width:{main}%"></span>
						{#if chip}
							<span class="ph h-5 rounded-pill" style="width:{chip * 2.4}px"></span>
						{:else}
							<span></span>
						{/if}
					</li>
				{/each}
			</ol>
		</section>

		<div class="space-y-6 lg:col-span-5">
			{#each ['Sign-ups per day', 'Traffic'] as title}
				<section class="panel p-6">
					<div class="flex items-center justify-between">
						<h2 class="eyebrow">{title}</h2>
						<span class="ph h-2.5 w-16"></span>
					</div>
					<svg viewBox="0 0 300 120" class="mt-5 h-32 w-full" preserveAspectRatio="none" aria-hidden="true">
						{#each [0, 1, 2, 3] as row}
							<line x1="0" x2="300" y1={10 + row * 33} y2={10 + row * 33} stroke="var(--fs-line)" stroke-width="1" />
						{/each}
						{#each Array(12) as _, i}
							<rect x={6 + i * 24.5} y="104" width="13" height="5" rx="2" fill="var(--fs-mist)" />
						{/each}
					</svg>
					<div class="mt-2 flex justify-between">
						<span class="ph h-2 w-8"></span>
						<span class="ph h-2 w-8"></span>
						<span class="ph h-2 w-8"></span>
					</div>
				</section>
			{/each}
		</div>
	</div>

	<!-- Where the data comes from -->
	<section>
		<h2 class="eyebrow mb-3">Sources</h2>
		<div class="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-fs-line bg-fs-line sm:grid-cols-3 lg:grid-cols-6">
			{#each providers as p}
				<div class="flex items-center justify-between gap-3 bg-white px-4 py-3.5">
					<span class="flex items-center gap-2">
						<span class="h-1.5 w-1.5 rounded-full bg-fs-muted"></span>
						<span class="font-fs-body text-[13.5px] font-semibold text-fs-ink">{p}</span>
					</span>
					<span class="ph h-2 w-9"></span>
				</div>
			{/each}
		</div>
	</section>
</div>
