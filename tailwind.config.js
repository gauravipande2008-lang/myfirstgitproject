/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#020617',
        panel: '#0f172a',
        line: '#1e293b',
        accent: '#38bdf8',
        glow: '#2563eb',
      },
      boxShadow: {
        glow: '0 24px 80px rgba(37, 99, 235, 0.25)',
      },
    },
  },
  plugins: [],
};
