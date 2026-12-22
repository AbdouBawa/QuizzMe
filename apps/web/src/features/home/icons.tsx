const PATHS = {
  flag: ["M5 21V4", "M5 4h11l-2 4 2 4H5"],
  map: ["M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z", "M9 3v15M15 6v15"],
  city: ["M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"],
  pin: [
    "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z",
    "M9.5 10a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0",
  ],
  link: [
    "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1",
    "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  ],
  party: [
    "M6 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 20a6 6 0 0 1 12 0",
    "M15.5 5.3a3 3 0 0 1 0 5.4M18 14.6a6 6 0 0 1 3 5.4",
  ],
  bot: ["M5 9h14v10H5zM12 9V5M2 13v3M22 13v3", "M9.5 13v2M14.5 13v2"],
  learn: ["M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3z", "M21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"],
  globe: [
    "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18",
    "M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  ],
} as const;

export type IconName = keyof typeof PATHS;

/** Line icons from the prototype. Decorative: the text next to them says the same. */
export function Icon({ name, size = 20 }: { name: IconName; size?: number | string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
