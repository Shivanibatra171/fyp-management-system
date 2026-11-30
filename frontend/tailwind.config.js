/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fypGreen: {
          dark: '#0B3F32',
          DEFAULT: '#176B55',
          light: '#228c70',
          hover: '#093328',
          subtle: '#e6f4f0',
          border: '#b8ded4',
        },
        forest: {
          950: '#041d15',
          900: '#0B3F32', // User exact background
          850: '#0d4739',
          800: '#176B55', // User exact highlight/button
          700: '#1c7d64',
          600: '#228c70',
          500: '#10b981', // Vibrant emerald
          400: '#34d399',
          300: '#6ee7b7',
          200: '#a7f3d0',
          100: '#d1fae5',
          50: '#f0fdf4',
        },
        // Remap legacy coffee/caramel/cream directly to green/white to guarantee 0 brown/skin anywhere
        coffee: {
          950: '#0B3F32',
          900: '#0B3F32',
          850: '#0B3F32',
          800: '#0B3F32',
          700: '#176B55',
          600: '#176B55',
          500: '#228c70',
        },
        caramel: {
          700: '#0B3F32',
          600: '#176B55',
          500: '#176B55',
          400: '#228c70',
          300: '#6ee7b7',
          200: '#a7f3d0',
          100: '#d1fae5',
        },
        cream: {
          50: '#ffffff',
          100: '#f8fafc',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}