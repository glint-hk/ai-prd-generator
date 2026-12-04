/** @type {import('tailwindcss').Config} */
// "Obsidian & Champagne" design system.
// `zinc` is remapped to a warm obsidian→ivory ramp and `indigo` to champagne gold,
// so every existing utility class picks up the premium palette.
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        zinc: {
          50: '#F6F3EC',
          100: '#ECE8DE',
          200: '#D9D4C8',
          300: '#BDB8AC',
          400: '#94918A',
          500: '#6F6D68',
          600: '#52514D',
          650: '#45443F',
          700: '#36363A',
          800: '#232429',
          900: '#14151A',
          950: '#0A0B0E',
        },
        indigo: {
          50: '#FBF6EA',
          100: '#F5EBD0',
          200: '#EBD9A8',
          300: '#E3C98B',
          400: '#D6B670',
          500: '#C29B50',
          600: '#A07D37',
          700: '#7D6025',
          800: '#5A4419',
          900: '#3A2C10',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
