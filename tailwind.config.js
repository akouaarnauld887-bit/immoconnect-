/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f8',
          100: '#dce6f0',
          200: '#bccfe4',
          300: '#8eafc9',
          400: '#5c8aab',
          500: '#3a6d8e',
          600: '#2c5673',
          700: '#24465c',
          800: '#1c3648',
          900: '#142734',
          950: '#0b1a24',
        },
        gold: {
          50: '#fbf9eb',
          100: '#f6f0cb',
          200: '#eee09b',
          300: '#e4c963',
          400: '#dcb43c',
          500: '#c99a2e',
          600: '#ab7824',
          700: '#8a5920',
          800: '#72471f',
          900: '#613c1e',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 16px rgba(11, 26, 36, 0.08)',
        'card-hover': '0 8px 30px rgba(11, 26, 36, 0.14)',
      },
    },
  },
  plugins: [],
};
