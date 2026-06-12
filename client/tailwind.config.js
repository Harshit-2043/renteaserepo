/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#0A0A0A',
          card: '#121212',
          input: '#181818',
          hover: '#1F1F1F',
        },
        slate: {
          950: '#0F0F0F',
          900: '#1A1A1A',
          800: '#262626',
          700: '#404040',
          300: '#D4D4D4',
          100: '#F5F5F5',
        },
        accent: {
          DEFAULT: '#FFFFFF',
          dim: '#A3A3A3',
          border: '#2C2C2C',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        outfit: ['Outfit', 'sans-serif'],
      },
      animation: {
        'shimmer': 'shimmer 1.6s infinite linear',
        'fade-in': 'fadeIn 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      },
      transitionTimingFunction: {
        'kinetic': 'cubic-bezier(0.4, 0, 0.2, 1)',
      }
    },
  },
  plugins: [],
}
