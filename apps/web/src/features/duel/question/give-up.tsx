"use client";

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";

export interface GiveUpProps {
  /** Called after the player confirmed. */
  readonly onForfeit: () => void;
}

/** Small "give up" button (it is not a game action, so it stays in the header) with a confirmation dialog. The game keeps running while the dialog is open. */
export function GiveUp({ onForfeit }: GiveUpProps) {
  const t = useTranslations("Question");
  const [confirming, setConfirming] = useState(false);
  const close = () => {
    setConfirming(false);
  };
  return (
    <>
      <Button
        variant="text"
        size="small"
        onClick={() => {
          setConfirming(true);
        }}
        sx={{ minHeight: 36, color: "text.secondary" }}
      >
        {t("giveUp")}
      </Button>
      <Dialog open={confirming} onClose={close}>
        <DialogTitle>{t("giveUpTitle")}</DialogTitle>
        <DialogContent>
          <DialogContentText>{t("giveUpText")}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>{t("giveUpCancel")}</Button>
          <Button color="error" onClick={onForfeit}>
            {t("giveUpConfirm")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
