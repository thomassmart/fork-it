import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans:    ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        bg:              'var(--bg)',
        surface:         'var(--surface)',
        'surface-hover': 'var(--surface-hover)',
        'surface-raised':'var(--surface-raised)',
        accent:          'var(--accent)',
        'accent-light':  'var(--accent-light)',
        border:          'var(--border)',
        text:            'var(--text)',
        'text-muted':    'var(--text-muted)',
        'text-faint':    'var(--text-faint)',
      },
      borderRadius: {
        DEFAULT: 'var(--radius)',
        sm:  'var(--radius-sm)',
        lg:  'var(--radius-lg)',
        xl:  'var(--radius-xl)',
      },
    },
  },
  plugins: [],
}

export default config
