/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        inter: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        graphite: {
          bg: '#111315',
          elevated: '#191C1F',
          surface: '#252A2E',
          hover: '#2D3338',
          border: '#343A40',
          text: '#E8EEF2',
          muted: '#9AA5B1',
        },
        primary: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10A37F',
          600: '#0E8F6F',
          700: '#0C7A5F',
          800: '#095C48',
          900: '#063E31',
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.35s ease-in-out',
        'slide-up': 'slideUp 0.25s ease-out',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      }
    }
  },
  plugins: []
}
