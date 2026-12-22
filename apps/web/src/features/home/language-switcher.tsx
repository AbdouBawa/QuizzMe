"use client";

import { Button } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { Icon } from "./icons";

export function LanguageSwitcher() {
  const t = useTranslations("LanguageSwitcher");
  const locale = useLocale();
  const pathname = usePathname();
  const otherLocale =
    routing.locales.find((candidate) => candidate !== locale) ?? routing.defaultLocale;

  return (
    <Button
      component={Link}
      href={pathname}
      locale={otherLocale}
      variant="text"
      startIcon={<Icon name="globe" />}
      sx={{ px: 2 }}
    >
      {t("switchTo")}
    </Button>
  );
}
