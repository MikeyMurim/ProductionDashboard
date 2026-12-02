import flowstatePreset from './src/lib/styles/flowstate.preset.mjs';

/*
 * Same setup as flowstate-website: the Flowstate Design System v2.3 preset
 * (fs-* colours, radii, shadows, motion) plus the website's font keys.
 */
/** @type {import('tailwindcss').Config} */
export default {
	presets: [flowstatePreset],
	content: ['./src/**/*.{html,js,svelte,ts}'],
	theme: {
		extend: {
			fontFamily: {
				'fs-title': ['Gabarito', 'system-ui', '-apple-system', 'sans-serif'],
				'fs-body': ['Hanken Grotesk', 'system-ui', '-apple-system', 'sans-serif'],
				'fs-mono': ['JetBrains Mono', 'ui-monospace', 'monospace']
			},
			spacing: { '18': '4.5rem' }
		}
	}
};
