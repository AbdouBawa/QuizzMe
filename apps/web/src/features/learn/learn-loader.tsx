"use client";

import dynamic from "next/dynamic";

// The progress lives in localStorage, which only exists in the browser: render client-only.
const LearnPage = dynamic(() => import("./learn-page").then((module) => module.LearnPage), {
  ssr: false,
});

export function LearnLoader({ quiz }: { quiz?: string | undefined }) {
  return <LearnPage quiz={quiz} />;
}
