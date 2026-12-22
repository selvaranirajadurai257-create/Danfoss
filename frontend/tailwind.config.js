/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        industrial: {
          background: "#0b1220",
          panel: "#111b2e",
          border: "#263550",
          accent: "#38bdf8"
        }
      }
    }
  },
  plugins: []
};
