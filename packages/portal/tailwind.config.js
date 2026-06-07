/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#faf5f0',
          100: '#f3e8dc',
          200: '#e6cfba',
          300: '#d6b190',
          400: '#c58d63',
          500: '#b67447',
          600: '#a55f3b',
          700: '#884a32',
          800: '#6e3d2e',
          900: '#5a3328',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
