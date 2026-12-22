"use client";

import dynamic from "next/dynamic";

// The guest lives in localStorage, which only exists in the browser: render client-only.
export const InviteLoader = dynamic(
  () => import("./invite-page").then((module) => module.InvitePage),
  { ssr: false },
);

export const OnlineDuelLoader = dynamic(
  () => import("./online-duel-page").then((module) => module.OnlineDuelPage),
  { ssr: false },
);
