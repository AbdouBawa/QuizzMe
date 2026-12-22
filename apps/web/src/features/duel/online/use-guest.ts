import { useEffect, useState } from "react";
import { useDuelActions } from "@/convex/duel-client";
import { guestStorage, loadGuest, saveName, type Guest } from "./guest-storage";

export interface KnownGuest extends Guest {
  /** The server knows the guest, so their games can be read. */
  readonly known: boolean;
  /** Why the server refused the saved name. */
  readonly failure: { readonly reason: unknown } | null;
  /** Introduces the guest under this name, then joins. A rejection changes nothing. */
  readonly enter: (name: string, join: (token: string) => Promise<unknown>) => Promise<void>;
}

/** The guest of this browser. One with a saved name is introduced to the server right away. */
export function useGuest(): KnownGuest {
  const { ensurePlayer } = useDuelActions();
  const [guest, setGuest] = useState<Guest>(() => loadGuest(guestStorage()));
  const [known, setKnown] = useState(false);
  const [failure, setFailure] = useState<KnownGuest["failure"]>(null);
  const { token, name } = guest;

  useEffect(() => {
    if (name === null || known) return;
    ensurePlayer({ token, name }).then(
      () => {
        setKnown(true);
      },
      (reason: unknown) => {
        setFailure({ reason });
      },
    );
  }, [ensurePlayer, token, name, known]);

  const enter: KnownGuest["enter"] = async (newName, join) => {
    await ensurePlayer({ token, name: newName });
    await join(token);
    saveName(guestStorage(), newName);
    setKnown(true);
    setGuest({ token, name: newName });
  };
  return { token, name, known, failure, enter };
}
