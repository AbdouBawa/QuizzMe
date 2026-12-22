"use client";

import { useTranslations } from "next-intl";
import { ConfirmButton } from "./confirm-button";

export interface GiveUpProps {
  /** Called after the player confirmed. */
  readonly onForfeit: () => void;
}

/** Small "give up" button (it is not a game action, so it stays in the header). */
export function GiveUp({ onForfeit }: GiveUpProps) {
  const t = useTranslations("Question");
  return (
    <ConfirmButton
      label={t("giveUp")}
      title={t("giveUpTitle")}
      text={t("giveUpText")}
      cancelLabel={t("giveUpCancel")}
      confirmLabel={t("giveUpConfirm")}
      onConfirm={onForfeit}
    />
  );
}
