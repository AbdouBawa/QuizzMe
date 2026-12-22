"use client";

import { DUEL_CONFIG } from "@quizzme/quiz-core";
import { Button, Container, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { DuelSettings } from "@/features/duel/types";
import { Link } from "@/i18n/navigation";
import { InviteButton } from "./invite-button";
import { SettingsFields } from "./settings-fields";

export interface SetupScreenProps {
  readonly initial: DuelSettings;
  readonly onStart: (settings: DuelSettings) => void;
}

/** Pick a quiz and a difficulty, then play. Length and round time are fixed (DUEL_CONFIG). */
export function SetupScreen({ initial, onStart }: SetupScreenProps) {
  const t = useTranslations("Setup");
  const [settings, setSettings] = useState(initial);

  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Typography variant="h2" component="h1" color="primary" sx={{ fontSize: "2rem" }}>
            {t("title")}
          </Typography>
          <Button component={Link} href="/" variant="text">
            {t("back")}
          </Button>
        </Stack>
        <SettingsFields value={settings} onChange={setSettings} />
        <Typography color="text.secondary" sx={{ textAlign: "center" }}>
          {t("rules", { count: DUEL_CONFIG.roundCount, seconds: DUEL_CONFIG.roundMs / 1000 })}
        </Typography>
        {/* Stays in view on small phones, where the page is taller than the screen. */}
        <Stack
          spacing={1.5}
          sx={{ position: "sticky", bottom: 0, zIndex: 1, py: 1.5, bgcolor: "background.default" }}
        >
          <Button
            variant="contained"
            size="large"
            onClick={() => {
              onStart(settings);
            }}
            sx={{ minHeight: 60, fontWeight: 850, fontSize: "1.15rem" }}
          >
            {t("playBot")}
          </Button>
          <InviteButton settings={settings} />
        </Stack>
      </Stack>
    </Container>
  );
}
