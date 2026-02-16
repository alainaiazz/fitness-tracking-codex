/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0a0e27',
          card: '#1a1d3a',
          accent: '#2a1a2e',
        },
        neon: {
          green: '#00ff87',
          cyan: '#60efff',
        },
      },
      backgroundImage: {
        'gradient-dark': 'linear-gradient(135deg, #0a0e27 0%, #1a1d3a 50%, #2a1a2e 100%)',
      },
      boxShadow: {
        glow: '0 0 20px rgba(96,239,255,0.25)',
      },
    },
  },
  plugins: [],
};
