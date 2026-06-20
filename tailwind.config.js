/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
      boxShadow: {
        game: '0 18px 0 rgba(0,0,0,0.18), 0 28px 40px rgba(0,0,0,0.22)',
      },
    },
  },
  plugins: [],
};
