/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        pixel: ['"Silkscreen"', '"Press Start 2P"', '"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        voxel: '0 4px 0 0 rgba(0,0,0,0.45)',
        'voxel-sm': '0 2px 0 0 rgba(0,0,0,0.45)',
        'voxel-red': '0 4px 0 0 #7f1d1d, 0 0 20px rgba(239,68,68,0.35)',
        'voxel-emerald': '0 4px 0 0 #065f46, 0 0 18px rgba(16,185,129,0.28)',
      },
    },
  },
  plugins: [],
};
