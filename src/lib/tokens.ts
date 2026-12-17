/**
 * Design tokens exposed to TypeScript so component code and documentation
 * share one source of truth. CSS custom properties in globals.css remain the
 * runtime source; these values mirror them for reference and tooling.
 */
export const brand = {
  name: "PixelMart",
  colors: {
    canvas: "#F7F7F5",
    surface: "#FFFFFF",
    ink: "#12131A",
    muted: "#6B6F7D",
    line: "#E4E4E8",
    primary: "#5B4BEF",
    primarySoft: "#EEECFF",
    accent: "#1FB98A",
    warning: "#E8A33D",
    danger: "#D64550",
  },
} as const;

export const breakpoints = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const;

export const typeScale = {
  display: "clamp(2.5rem, 5vw, 4rem)",
  title: "clamp(1.75rem, 3vw, 2.5rem)",
  heading: "1.5rem",
  body: "1rem",
  small: "0.875rem",
} as const;
