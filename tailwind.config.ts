import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        bg: '#F4F6F8',
        ink: '#102A43',
        sun: '#F6BD60',
        coral: '#F28482',
        aqua: '#84A59D'
      },
      fontFamily: {
        sans: ['var(--font-space-grotesk)'],
        mono: ['var(--font-ibm-plex-mono)']
      },
      boxShadow: {
        soft: '0 10px 30px rgba(16, 42, 67, 0.12)'
      }
    }
  },
  plugins: []
};

export default config;
