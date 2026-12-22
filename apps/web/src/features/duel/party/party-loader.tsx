"use client";

import dynamic from "next/dynamic";

// The guest lives in localStorage, which only exists in the browser: render client-only.
export const CreatePartyLoader = dynamic(
  () => import("./create-party-page").then((module) => module.CreatePartyPage),
  { ssr: false },
);

export const PartyLoader = dynamic(
  () => import("./party-page").then((module) => module.PartyPage),
  {
    ssr: false,
  },
);
