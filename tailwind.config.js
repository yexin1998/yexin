/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        // 夜空墨蓝底色
        ink: {
          950: "#060912",
          900: "#0a0e1a",
          800: "#111726",
          700: "#1a2236",
          600: "#252f47",
        },
        // 玉青灵气色
        jade: {
          50: "#e6f5f1",
          100: "#c7ebe3",
          200: "#9fd9cd",
          300: "#7cc9b9",
          400: "#5fb8a8",
          500: "#3f9e8c",
          600: "#2f7d70",
          700: "#266459",
          800: "#1f5048",
          900: "#173a35",
        },
        // 朱砂危险色
        cinnabar: {
          50: "#fbe9e6",
          100: "#f4cfc9",
          200: "#e9a59b",
          300: "#dc7c6d",
          400: "#c8392c",
          500: "#a82e22",
          600: "#86241a",
          700: "#651b13",
          800: "#47130d",
          900: "#2b0c08",
        },
        // 鎏金珍贵色
        gold: {
          50: "#fbf3da",
          100: "#f5e3a8",
          200: "#ecd06a",
          300: "#d4a744",
          400: "#b88f2e",
          500: "#977320",
          600: "#765a18",
          700: "#564211",
          800: "#372b0b",
          900: "#1c1605",
        },
        // 月白文字色
        moon: {
          50: "#f7f4ea",
          100: "#e8e4d4",
          200: "#cfc8b0",
          300: "#b0a78c",
          400: "#8c8470",
          500: "#6b6453",
        },
      },
      fontFamily: {
        brush: ['"Ma Shan Zheng"', "cursive"],
        serif: ['"Noto Serif SC"', "serif"],
        num: ['"ZCOOL XiaoWei"', "serif"],
      },
      backgroundImage: {
        "ink-splash": "radial-gradient(circle at 20% 30%, rgba(95,184,168,0.08), transparent 40%), radial-gradient(circle at 80% 70%, rgba(200,57,44,0.06), transparent 40%)",
        "star-field":
          "radial-gradient(2px 2px at 20px 30px, rgba(232,228,212,0.4), transparent), radial-gradient(1px 1px at 60px 90px, rgba(232,228,212,0.3), transparent), radial-gradient(1px 1px at 130px 40px, rgba(232,228,212,0.5), transparent), radial-gradient(2px 2px at 200px 120px, rgba(232,228,212,0.2), transparent)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.6", filter: "brightness(1)" },
          "50%": { opacity: "1", filter: "brightness(1.3)" },
        },
        inkSpread: {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        shimmer: "shimmer 2.5s linear infinite",
        float: "float 4s ease-in-out infinite",
        pulseGlow: "pulseGlow 2s ease-in-out infinite",
        inkSpread: "inkSpread 0.6s ease-out",
      },
    },
  },
  plugins: [],
};
