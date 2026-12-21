import type { Theme } from "@quizzme/ui";

/** Shared look of selectable tiles and cards: springy scale on select, visible keyboard focus. */
export function tileSx(selected: boolean) {
  return (theme: Theme) => ({
    appearance: "none",
    font: "inherit",
    color: "inherit",
    cursor: "pointer",
    border: "3px solid",
    borderColor: selected ? theme.palette.primary.main : "transparent",
    transform: selected ? "scale(1.04)" : "scale(1)",
    boxShadow: selected ? theme.shadows[4] : theme.shadows[0],
    transition: theme.transitions.create(["transform", "box-shadow", "border-color"], {
      duration: 380,
      easing: theme.transitions.easing.easeOut,
    }),
    "&:active": { transform: "scale(0.97)" },
    "&:focus-visible": {
      outline: `3px solid ${theme.palette.secondary.main}`,
      outlineOffset: 3,
    },
    "@media (prefers-reduced-motion: reduce)": {
      transition: "none",
      transform: "none",
      "&:active": { transform: "none" },
    },
  });
}
