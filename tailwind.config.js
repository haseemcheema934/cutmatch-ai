/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,mdx}',
    './components/**/*.{js,jsx,mdx}',
    './lib/**/*.{js,jsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0E14',
        surface: {
          DEFAULT: '#10131A',
          low: '#141821',
          card: '#191E28',
          high: '#222834',
        },
        emeraldGlow: '#10B981',
        emeraldLight: '#4EDEA3',
        cyanGlow: '#06B6D4',
        cyanLight: '#4CD7F6',
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        sans: ['var(--font-sans)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        'glow-emerald': '0 0 24px -4px rgba(16, 185, 129, 0.45)',
        'glow-cyan': '0 0 24px -4px rgba(6, 182, 212, 0.4)',
        'glow-crimson': '0 0 20px -4px rgba(239, 68, 68, 0.35)',
      },
    },
  },
  plugins: [],
};
