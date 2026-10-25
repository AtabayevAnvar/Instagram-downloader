import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    screens: {
      xs: "320px",
      sm: "480px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: "#E1306C",
          hover: "#C62D63",
          light: "#FDF2F5",
        },
        surface: "#F8F8FA",
        border: "#E5E7EB",
        textPrimary: "#171717",
        textSecondary: "#737373",
        status: {
          success: "#16A34A",
          error: "#DC2626",
          warning: "#D97706",
        },
      },
      borderRadius: {
        sm: "8px",
        md: "12px",
        lg: "20px",
      },
      maxWidth: {
        container: "1120px",
      },
      backgroundImage: {
        "insta-gradient": "linear-gradient(45deg, #F58529 0%, #FEDA77 25%, #DD2A7B 50%, #8134AF 75%, #515BD4 100%)",
        "insta-btn": "linear-gradient(90deg, #E1306C 0%, #C13584 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
