/* Flowstate — Tailwind preset. v2.3. GENERATED — do not edit by hand.
 * ESM: a project with "type": "module" cannot require() a .cjs preset.
 *   import flowstate from './flowstate.preset.mjs';
 *   export default { presets: [flowstate], content: [...] };
 * Does NOT set colors.slate (that replaces Tailwind's ramp silently), does NOT
 * touch spacing, and emits var() references rather than hex, per D4.
 */
export default {
  theme: {
    extend: {
      colors: {
        fs: {
          "white": "var(--fs-white)",
          "offwhite": "var(--fs-offwhite)",
          "mist": "var(--fs-mist)",
          "line": "var(--fs-line)",
          "muted": "var(--fs-muted)",
          "slate": "var(--fs-slate)",
          "graphite": "var(--fs-graphite)",
          "ink": "var(--fs-ink)",
          "blue": "var(--fs-blue)",
          "blue-d": "var(--fs-blue-d)",
          "blue-soft": "var(--fs-blue-soft)",
          "blue-line": "var(--fs-blue-line)",
          "teal": "var(--fs-teal)",
          "teal-d": "var(--fs-teal-d)",
          "teal-soft": "var(--fs-teal-soft)",
          "teal-line": "var(--fs-teal-line)",
          "teal-duo": "var(--fs-teal-duo)",
          "ok": "var(--fs-ok)",
          "warn": "var(--fs-warn)",
          "bad": "var(--fs-bad)",
          "info": "var(--fs-info)",
          "ok-soft": "var(--fs-ok-soft)",
          "warn-soft": "var(--fs-warn-soft)",
          "bad-soft": "var(--fs-bad-soft)",
          "info-soft": "var(--fs-info-soft)",
          "ok-line": "var(--fs-ok-line)",
          "warn-line": "var(--fs-warn-line)",
          "bad-line": "var(--fs-bad-line)",
          "info-line": "var(--fs-info-line)",
          "ok-text": "var(--fs-ok-text)",
          "warn-text": "var(--fs-warn-text)",
          "bad-text": "var(--fs-bad-text)",
          "info-text": "var(--fs-info-text)",
          "border": "var(--fs-border)",
          "accent": "var(--fs-accent)",
          "accent-tint": "var(--fs-accent-tint)"
        },
        id: {
          "red": {
            "ink": "var(--id-red-ink)",
            "tint": "var(--id-red-tint)",
            "line": "var(--id-red-line)",
            "header": "var(--id-red-header)"
          },
          "orange": {
            "ink": "var(--id-orange-ink)",
            "tint": "var(--id-orange-tint)",
            "line": "var(--id-orange-line)",
            "header": "var(--id-orange-header)"
          },
          "gold": {
            "ink": "var(--id-gold-ink)",
            "tint": "var(--id-gold-tint)",
            "line": "var(--id-gold-line)",
            "header": "var(--id-gold-header)"
          },
          "olive": {
            "ink": "var(--id-olive-ink)",
            "tint": "var(--id-olive-tint)",
            "line": "var(--id-olive-line)",
            "header": "var(--id-olive-header)"
          },
          "green": {
            "ink": "var(--id-green-ink)",
            "tint": "var(--id-green-tint)",
            "line": "var(--id-green-line)",
            "header": "var(--id-green-header)"
          },
          "sky": {
            "ink": "var(--id-sky-ink)",
            "tint": "var(--id-sky-tint)",
            "line": "var(--id-sky-line)",
            "header": "var(--id-sky-header)"
          },
          "blue": {
            "ink": "var(--id-blue-ink)",
            "tint": "var(--id-blue-tint)",
            "line": "var(--id-blue-line)",
            "header": "var(--id-blue-header)"
          },
          "indigo": {
            "ink": "var(--id-indigo-ink)",
            "tint": "var(--id-indigo-tint)",
            "line": "var(--id-indigo-line)",
            "header": "var(--id-indigo-header)"
          },
          "violet": {
            "ink": "var(--id-violet-ink)",
            "tint": "var(--id-violet-tint)",
            "line": "var(--id-violet-line)",
            "header": "var(--id-violet-header)"
          },
          "plum": {
            "ink": "var(--id-plum-ink)",
            "tint": "var(--id-plum-tint)",
            "line": "var(--id-plum-line)",
            "header": "var(--id-plum-header)"
          },
          "slate": {
            "ink": "var(--id-slate-ink)",
            "tint": "var(--id-slate-tint)",
            "line": "var(--id-slate-line)",
            "header": "var(--id-slate-header)"
          },
          "none": {
            "line": "var(--id-none-line)",
            "tint": "var(--id-none-tint)",
            "header": "var(--id-none-header)"
          }
        },
        text: {
          "strong": "var(--text-strong)",
          "body": "var(--text-body)",
          "secondary": "var(--text-secondary)",
          "muted": "var(--text-muted)",
          "label": "var(--text-label)",
          "onfill": "var(--text-onfill)"
        },
        surface: {
          "page": "var(--surface-page)",
          "card": "var(--surface-card)",
          "sunken": "var(--surface-sunken)"
        }
      },
      borderRadius: {
        ctrl: 'var(--radius-ctrl)', card: 'var(--radius-card)', surface: 'var(--radius-lg)',
        pill: 'var(--radius-pill)', 'swatch-sm': 'var(--radius-swatch-sm)',
        'swatch-md': 'var(--radius-swatch-md)', wash: 'var(--radius-wash)'
      },
      fontFamily: {
        title: ['var(--font-title)'], 'title-reading': ['var(--font-title-reading)'],
        'title-ui': ['var(--font-title-ui)'], sans: ['var(--font-sans)'], mono: ['var(--font-mono)']
      },
      fontSize: {
        row: 'var(--type-row)', chip: 'var(--type-chip)', menu: 'var(--type-menu)',
        'lane-header': 'var(--type-lane-header)', 'dock-title': 'var(--type-dock-title)',
        'dock-name': 'var(--type-dock-name)', mono: 'var(--type-mono)', 'mono-fig': 'var(--type-mono-fig)'
      },
      boxShadow: {
        card: 'var(--elev-card)', raised: 'var(--elev-raised)', overlay: 'var(--elev-overlay)',
        toast: 'var(--elev-toast)', 'swatch-edge': 'inset 0 0 0 1px var(--wash-edge)'
      },
      backgroundColor: { 'wash-hover': 'var(--wash-hover)', 'wash-active': 'var(--wash-active)' },
      transitionTimingFunction: { standard: 'var(--ease-standard)', expressive: 'var(--ease-expressive)' },
      transitionDuration: { micro: 'var(--dur-micro)', surface: 'var(--dur-surface)', page: 'var(--dur-page)' },
      minHeight: { 'row-dense': 'var(--row-dense)' },
      minWidth: { 'hit-dense': 'var(--hit-dense)', 'dock-min': 'var(--dock-min)' },
      width: { menu: 'var(--menu-w)' },
      maxWidth: { measure: 'var(--maxw)' }
    }
  }
};
