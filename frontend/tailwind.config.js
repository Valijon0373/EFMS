/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef7f8",
          100: "#d6ecef",
          200: "#b0d9e0",
          300: "#7abec9",
          400: "#3f9bad",
          500: "#227f93",
          600: "#1e677a",
          700: "#1e5565",
          800: "#1f4754",
          900: "#1d3c47",
        },
        clinical: {
          50: "#f0fdf9",
          100: "#ccfbee",
          500: "#10b981",
          600: "#059669",
          700: "#047857",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
