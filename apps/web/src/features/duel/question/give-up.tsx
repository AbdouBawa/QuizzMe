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

/** "Give up" button with a confirmation dialog. The game keeps running while the dialog is open. */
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
        color="error"
        onClick={() => {
          setConfirming(true);
        }}
        sx={{ alignSelf: "center" }}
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
