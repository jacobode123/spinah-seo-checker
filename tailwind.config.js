/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        spinah: {
          50: '#eefbf3',
          100: '#d6f5e1',
          200: '#b0eac8',
          300: '#7cd9a8',
          400: '#46c184',
          500: '#24a66a',
          600: '#168654',
          700: '#126b45',
          800: '#115539',
          900: '#0f4630',
          950: '#07271b',
        },
        navy: {
          800: '#1a2332',
          900: '#0f1720',
          950: '#0a1018',
        },
      },
      fontFamily: {
        display: ['Cal Sans', 'system-ui', 'sans-serif'],
        body: ['DM Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
