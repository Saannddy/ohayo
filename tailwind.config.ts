import type { Config } from "tailwindcss";

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  // Hover styles only on devices with a real pointer (no sticky hover on touch).
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        // All colors driven by CSS variables — see index.css for morning/night values
        bg:           v("bg"),
        surface:      v("sur"),
        card:         v("card"),
        "card-hover": v("cardh"),
        border: {
          DEFAULT: v("bdr"),
          subtle:  v("bdrs"),
        },
        accent: {
          DEFAULT: v("acc"),
          hover:   v("acch"),
          soft:    v("accs"),
          ink:     v("acci"),   // text drawn on top of an accent fill
        },
        success: v("suc"),
        danger:  v("dan"),
        warning: v("wrn"),
        "text-primary":   v("tp"),
        "text-secondary": v("ts"),
        "text-muted":     v("tm"),
        input: {
          bg:     v("ibg"),
          border: v("ibd"),
        },
        log:     { bg: v("lbg") },
        sidebar: v("sb"),
        // Brand pastels from the cover art (decorative, not semantic)
        lav:    v("lav"),
        pink:   v("pnk"),
        coral:  v("crl"),
        butter: v("btr"),
        mint:   v("mnt"),
        // HTTP method inks
        m: {
          get:    v("m-get"),
          post:   v("m-post"),
          put:    v("m-put"),
          patch:  v("m-patch"),
          delete: v("m-delete"),
          other:  v("m-other"),
        },
      },
      fontFamily: {
        sans: ["\"Fredoka Variable\"", "Fredoka", "system-ui", "sans-serif"],
        jp:   ["\"M PLUS Rounded 1c\"", "\"Hiragino Maru Gothic ProN\"", "\"Fredoka Variable\"", "system-ui", "sans-serif"],
        mono: ["\"JetBrains Mono Variable\"", "\"JetBrains Mono\"", "\"Fira Code\"", "Consolas", "monospace"],
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.23, 1, 0.32, 1)",
        out:     "cubic-bezier(0.23, 1, 0.32, 1)",
      },
      transitionDuration: {
        DEFAULT: "160ms",
      },
      animation: {
        "twinkle":    "twinkle 3.6s ease-in-out infinite",
        "float-in":   "floatIn 0.22s cubic-bezier(0.23, 1, 0.32, 1)",
      },
      keyframes: {
        twinkle: { "0%,100%": { opacity: "0.35", transform: "scale(0.85)" }, "50%": { opacity: "1", transform: "scale(1)" } },
        floatIn: { "0%": { opacity: "0", transform: "translateY(4px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
      },
      boxShadow: {
        card:    "var(--shadow-card)",
        pop:     "var(--shadow-pop)",
        sticker: "var(--shadow-sticker)",
        "glow-acc":     "0 6px 18px -6px rgb(var(--acc) / 0.55)",
        "glow-success": "0 0 0 3px rgb(var(--suc) / 0.18)",
      },
    },
  },
  plugins: [],
} satisfies Config;
