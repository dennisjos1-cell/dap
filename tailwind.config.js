/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,mdx}",
    "./components/**/*.{js,jsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ibs: {
          navy: "#0F2942",
          navyLight: "#163A5C",
          navyDark: "#0A1C2E",
          gold: "#C59B27",
          goldDark: "#9E7B1B",
          goldSoft: "#FDF8E9",
          canvas: "#F5F7FA",
        },
      },
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
