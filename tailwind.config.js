/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // These map to app_settings.theme in the database at runtime via CSS variables —
        // changing the color in Settings updates every heading site-wide without a redeploy.
        heading: 'var(--heading-color, #3F7D4C)',
        headingLight: 'var(--heading-color-light, #E8F5E9)',
        dueYellow: '#FFF176',
        chinaDarkYellow: '#F9A825',
        ink: '#1F2937',
        surface: '#FFFFFF',
        surfaceMuted: '#F7F9F7',
      },
      fontFamily: {
        display: ['"Manrope"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
      },
    },
  },
  plugins: [],
};
