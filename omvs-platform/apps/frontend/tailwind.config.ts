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
          DEFAULT: '#3d8c14',
          dark: '#2d6a0e',
          light: '#edf7e4',
          50:  '#f2f9ec',
          100: '#dff0c8',
          600: '#3d8c14',
          700: '#2d6a0e',
          800: '#1f4c09',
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
