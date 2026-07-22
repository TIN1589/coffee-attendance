/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      colors: {
        brand: {
          navy:  '#1E3A5F',
          blue:  '#2E86AB',
          light: '#D6EAF8',
        },
      },
    },
  },
  plugins: [],
};
