/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sidebar: 'var(--sidebar-bg)',
        primary: 'var(--primary)',
        banner: 'var(--banner)',
        accent: 'var(--accent)',
        'page-bg': 'var(--page-bg)',
        'text-primary': 'var(--text-primary)',
        border: 'var(--border)',
        'card-green': 'var(--card-green)',
        'card-blue': 'var(--card-blue)',
        'card-yellow': 'var(--card-yellow)',
        'card-purple': 'var(--card-purple)',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '8px',
        lg: '12px',
      },
    },
  },
  plugins: [],
};
