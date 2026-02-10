/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        felt: {
          DEFAULT: '#1a5c2e',
          dark: '#0d3018',
          light: '#2d8b4e',
        },
        wood: {
          DEFAULT: '#5c3a1e',
          dark: '#3a2412',
          light: '#8b5e3c',
        },
        chip: {
          white: '#f0ead6',
          red: '#cc3333',
          blue: '#3366cc',
          green: '#339933',
          black: '#1a1a1a',
        },
        gold: '#d4a843',
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
