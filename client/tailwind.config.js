/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#0D2B5A',
        royal: '#2563EB',
        'grad-start': '#1D4ED8',
        'grad-end': '#3B82F6',
        'sky-light': '#BFDBFE',
        'sky-soft': '#93C5FD',
        'sky-pale': '#DBEAFE',
        'bg-blue': '#EFF6FF',
        amber: {
          DEFAULT: '#FFC107',
          400: '#FACC15',
          300: '#FDE047',
        },
        cream: '#FEF8EB',
        offwhite: '#F1F5F9',
        'surface-gray': '#F9FAFB',
        heading: '#111827',
        'text-primary': '#374151',
        'text-secondary': '#4B5563',
        'text-muted': '#6B7280',
        success: '#15803D',
        danger: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #1D4ED8, #3B82F6)',
      },
      boxShadow: {
        card: '0 1px 3px rgba(13, 43, 90, 0.06), 0 1px 2px rgba(13, 43, 90, 0.04)',
        'card-hover': '0 10px 25px -5px rgba(13, 43, 90, 0.1), 0 4px 10px -2px rgba(13, 43, 90, 0.04)',
      },
    },
  },
  plugins: [],
};
