/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // `ferrari-*` is the site's one accent color — the name is a holdover
        // from an earlier red palette, kept so no component class needed to
        // change; it now resolves to the theme-aware --accent-* tokens in
        // index.css (black in light mode, white in dark mode).
        ferrari: {
          400: 'rgb(var(--accent-400) / <alpha-value>)',
          500: 'rgb(var(--accent-500) / <alpha-value>)',
          600: 'rgb(var(--accent-600) / <alpha-value>)',
          900: 'rgb(var(--accent-900) / <alpha-value>)',
        },
        carbon: {
          50: '#F5F5F5',
          100: '#E0E0E0',
          200: '#B0B0B0',
          300: '#808080',
          400: '#4D4D4D',
          500: '#2B2B2B',
          600: '#1E1E1E',
          700: '#141414',
          800: '#0C0C0C',
          900: '#000000',
        },
        // Theme-aware semantic tokens — flip between :root (dark) and :root.light
        // via the CSS custom properties defined in index.css. `<alpha-value>` lets
        // these take Tailwind's normal opacity modifiers, e.g. `bg-panel/5`.
        page: 'rgb(var(--page) / <alpha-value>)',
        panel: 'rgb(var(--panel) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        'ink-soft': 'rgb(var(--ink-soft) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        'muted-2': 'rgb(var(--muted-2) / <alpha-value>)',
        'invert-bg': 'rgb(var(--invert-bg) / <alpha-value>)',
        'invert-ink': 'rgb(var(--invert-ink) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Oswald', 'sans-serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
