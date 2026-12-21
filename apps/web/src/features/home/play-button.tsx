"use client";

import { Button } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function PlayButton() {
  const t = useTranslations("Home");
  return (
    <Button
      component={Link}
      href="/play"
      variant="contained"
      color="info"
      size="large"
      sx={{ minHeight: 56, px: 4, fontWeight: 800, fontSize: "1.1rem", alignSelf: "flex-start" }}
    >
      {t("playBot")}
    </Button>
  );
}
