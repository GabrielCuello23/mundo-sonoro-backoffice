/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f1f6dc',
          100: '#e6f0bd',
          200: '#d8fa6d',
          300: '#d8fa6d',
          400: '#c4ea58',
          500: '#9dbf31',
          600: '#728b26',
          700: '#5d701f',
          800: '#46591f',
          900: '#26361c',
          950: '#161b14',
        },
        coral: {
          50: '#fff1ed',
          100: '#ffe0d8',
          500: '#ff846c',
          600: '#d96854',
          700: '#b34f3e',
        },
        mint: {
          50: '#effcf9',
          100: '#d5f7f0',
          500: '#9eece0',
          600: '#5bb8ac',
          700: '#3f8f86',
        },
        slate: {
          50: '#f4f3ec',
          100: '#eceee7',
          200: '#dfe4d6',
          300: '#c5ccc0',
          400: '#a7ada2',
          500: '#8d928a',
          600: '#687269',
          700: '#465248',
          800: '#263329',
          900: '#131713',
          950: '#0b0d0b',
        },
      },
    },
  },
  plugins: [],
};
