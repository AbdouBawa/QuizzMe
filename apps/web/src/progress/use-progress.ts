"use client";

import { useSyncExternalStore } from "react";
import { NO_PROGRESS, type LearningProgress } from "./progress-storage";
import { readProgress, subscribeProgress } from "./progress-store";

const onServer = () => NO_PROGRESS;

/** The learning progress of this browser; empty while the server renders. */
export function useProgress(): LearningProgress {
  return useSyncExternalStore(subscribeProgress, readProgress, onServer);
}
