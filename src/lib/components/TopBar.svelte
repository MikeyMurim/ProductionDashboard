<script lang="ts">
	/*
	 * Fixed white bar, same construction as the website Nav: mark + Gabarito
	 * wordmark on the left, then the dashboard's own controls.
	 * Below it, the provider tabs (main page + one detail page per provider).
	 */
	const periods = ['Today', '7 days', '30 days'];
	let period = $state('Today');

	const tabs = ['Overview', 'Cloudflare', 'Render', 'GitHub', 'Clerk', 'Analytics'];
	let tab = $state('Overview');
</script>

<header class="sticky top-0 z-40 border-b border-fs-line bg-white">
	<div class="container-wide flex h-16 items-center gap-6">
		<a href="/" class="flex flex-none items-center gap-[10px]">
			<img src="/assets/flowstate-mark.png" alt="" class="block h-7 w-auto" />
			<span class="font-fs-title text-[23px] font-semibold tracking-[.01em] text-fs-ink">Flowstate</span>
		</a>
		<span class="hidden h-6 w-px bg-fs-line sm:block"></span>
		<span class="hidden font-fs-mono text-[11px] font-bold uppercase tracking-[.18em] text-fs-slate sm:block">
			Operations
		</span>

		<div class="ml-auto flex items-center gap-3">
			<!-- Period picker: segmented, outline on white, ink when selected -->
			<div class="flex rounded-ctrl border-[1.5px] border-fs-line p-[3px]" role="radiogroup" aria-label="Period">
				{#each periods as p}
					<button
						type="button"
						role="radio"
						aria-checked={period === p}
						onclick={() => (period = p)}
						class="rounded-[6px] px-3 py-[5px] font-fs-body text-[12px] font-semibold transition-colors duration-micro ease-standard
							{period === p ? 'bg-fs-ink text-white' : 'text-fs-slate hover:bg-wash-hover hover:text-fs-ink'}"
					>
						{p}
					</button>
				{/each}
			</div>
			<span
				class="hidden h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-fs-line bg-fs-offwhite md:flex"
				aria-hidden="true"
			>
				<span class="h-3 w-3 rounded-full bg-fs-line"></span>
			</span>
		</div>
	</div>

	<nav class="container-wide -mb-px flex gap-7 overflow-x-auto" aria-label="Sections">
		{#each tabs as t}
			<button
				type="button"
				onclick={() => (tab = t)}
				class="whitespace-nowrap border-b-2 pb-3 pt-1 font-fs-body text-[14px] font-medium transition-colors duration-micro
					{tab === t ? 'border-fs-ink text-fs-ink' : 'border-transparent text-fs-slate hover:text-fs-ink'}"
			>
				{t}
			</button>
		{/each}
	</nav>
</header>
