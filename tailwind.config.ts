import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        vnpt: {
          50: "#eef8ff",
          100: "#d9efff",
          500: "#0b87d8",
          600: "#0572bc",
          700: "#055f9c",
          900: "#073a5f"
        }
      }
    },
  },
  plugins: [],
};

export default config;
