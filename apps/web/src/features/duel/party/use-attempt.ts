import { useState } from "react";
import { usePartyErrorText } from "./party-error";

/** Runs one call to the server at a time and keeps the message if it fails. */
export function useAttempt() {
  const errorText = usePartyErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attempt = (call: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    call().then(
      () => {
        setBusy(false);
      },
      (failure: unknown) => {
        setBusy(false);
        setError(errorText(failure));
      },
    );
  };
  return { busy, error, attempt };
}
