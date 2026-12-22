"use client";

import { Box, Button } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SettingsFields } from "@/features/duel/setup/settings-fields";
import type { DuelSettings } from "@/features/duel/types";

export interface ChangeGameProps {
  readonly value: DuelSettings;
  /** While a choice is being saved: a second one would be based on the old value. */
  readonly saving: boolean;
  /** Runs with every tap, so the others see the choice at once. */
  readonly onChange: (settings: DuelSettings) => void;
}

/** Another quiz or difficulty for the next game, for the host. */
export function ChangeGame({ value, saving, onChange }: ChangeGameProps) {
  const t = useTranslations("Party");
  const online = useTranslations("Online");
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outlined"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
        sx={{ minHeight: 48 }}
      >
        {open ? t("chooseDone") : online("rematchChoose")}
      </Button>
      {open ? (
        <Box
          component="fieldset"
          disabled={saving}
          aria-label={online("rematchChoose")}
          sx={{ display: "grid", gap: 2, border: 0, m: 0, p: 0, minWidth: 0 }}
        >
          <SettingsFields value={value} onChange={onChange} />
        </Box>
      ) : null}
    </>
  );
}
