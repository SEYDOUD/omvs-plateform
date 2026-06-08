import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './contexts/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1A5C34',
          dark: '#0F3D22',
          light: '#EBF5EF',
          50:  '#f0f9f3',
          100: '#d9f0e2',
          600: '#1A5C34',
          700: '#155029',
          800: '#0F3D22',
        },
        accent: {
          DEFAULT: '#1558A8',
          light: '#E8F0FB',
          50:  '#eff6ff',
          100: '#dbeafe',
          600: '#1558A8',
          700: '#1247860',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
