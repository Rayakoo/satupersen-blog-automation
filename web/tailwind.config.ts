import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sp: {
          50: "#eef7ff",
          100: "#d9ecff",
          500: "#1a75bb",
          600: "#135d96",
          700: "#0f4b7a",
          amber: "#f59e0b",
          mint: "#10b981",
        },
      },
    },
  },
  plugins: [typography],
};

export default config;
