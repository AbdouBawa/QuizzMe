import { useEffect } from "react";
import { usePartyActions } from "@/convex/party-client";

/**
 * Whoever missed two questions counts as away. The next touch or key shows that they are here, so
 * the others wait for them again.
 */
export function useWake(away: boolean, token: string, inviteCode: string): void {
  const { wake } = usePartyActions();
  useEffect(() => {
    if (!away) return;
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    const onInput = () => {
      controller.abort();
      wake({ token, inviteCode }).catch(() => {
        // Not important: an answer has the same effect.
      });
    };
    globalThis.addEventListener("pointerdown", onInput, options);
    globalThis.addEventListener("keydown", onInput, options);
    return () => {
      controller.abort();
    };
  }, [away, wake, token, inviteCode]);
}
