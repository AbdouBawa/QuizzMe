"use client";

import { Paper } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useConnected } from "@/convex/duel-client";

/** Short drops repair themselves; only a longer one is worth a message. */
const GRACE_MS = 1_500;

/** Says that the connection is lost. Floats above the page, so nothing below it moves. */
export function ConnectionNotice() {
  return useConnected() ? null : <LostConnection />;
}

function LostConnection() {
  const t = useTranslations("Online");
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(true);
    }, GRACE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  if (!visible) return null;
  return (
    <Paper
      role="alert"
      elevation={4}
      sx={{
        position: "fixed",
        top: 8,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: "snackbar",
        width: "max-content",
        maxWidth: "calc(100vw - 16px)",
        px: 2,
        py: 1,
        fontWeight: 700,
        textAlign: "center",
        pointerEvents: "none",
      }}
    >
      {t("reconnecting")}
    </Paper>
  );
}
