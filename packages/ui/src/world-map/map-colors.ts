// Map colors: only theme CSS variables (the theme sets cssVariables: true), no hex values here.
export const mapColors = {
  sea: "var(--mui-palette-secondary-light)",
  land: "var(--mui-palette-background-paper)",
  border: "color-mix(in srgb, var(--mui-palette-primary-main) 45%, transparent)",
  target: "var(--mui-palette-error-main)",
  ring: "var(--mui-palette-primary-main)",
} as const;
