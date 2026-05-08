/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Manrope", "sans-serif"],
        display: ["Fraunces", "serif"],
      },
      boxShadow: {
        soft: "0 10px 35px rgba(11, 47, 53, 0.12)",
      },
    },
  },
  plugins: [],
}
