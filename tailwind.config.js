/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        sidebar: {
          light: '#f8f8f8',
          dark: '#1c1c1e',
        },
      },
    },
  },
  plugins: [],
}
