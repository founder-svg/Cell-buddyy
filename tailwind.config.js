/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './index.vite.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#081833',
          blue: '#0066FF',
          teal: '#00C8B8',
          coral: '#FF6B4A'
        }
      }
    }
  },
  plugins: []
};
