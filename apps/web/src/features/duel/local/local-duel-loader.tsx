"use client";

import dynamic from "next/dynamic";

// The saved game lives in sessionStorage, which only exists in the browser: render client-only.
const LocalDuelPage = dynamic(
  () => import("./local-duel-page").then((module) => module.LocalDuelPage),
  { ssr: false },
);

export function LocalDuelLoader() {
  return <LocalDuelPage />;
}
