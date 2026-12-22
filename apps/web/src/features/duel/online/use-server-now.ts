"use client";

import { useEffect, useState } from "react";
import { useDuelActions } from "@/convex/duel-client";
import { measureOffset } from "./server-clock";

const TICK_MS = 200;

/** Offset between device and server clock, measured again when the player returns to the tab. */
export function useClockOffset(token: string): number {
  const { serverNow } = useDuelActions();
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    let active = true;
    const measure = () => {
      if (document.visibilityState !== "visible") return;
      measureOffset(() => serverNow({ token })).then(
        (measured) => {
          if (active) setOffset(measured);
        },
        () => {
          // Offline for a moment: keep the last known offset.
        },
      );
    };
    measure();
    document.addEventListener("visibilitychange", measure);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", measure);
    };
  }, [serverNow, token]);
  return offset;
}

/** The current server time, updated a few times per second. */
export function useServerNow(offset: number): number {
  const [deviceNow, setDeviceNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setDeviceNow(Date.now());
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return deviceNow + offset;
}
