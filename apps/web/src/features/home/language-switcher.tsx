"use client";

import { Button, Menu, MenuItem } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { directionOf, LOCALE_NAMES, routing } from "@/i18n/routing";
import { Icon } from "./icons";

/** Shows the current language and opens a menu with all of them. */
export function LanguageSwitcher() {
  const t = useTranslations("LanguageSwitcher");
  const current = useLocale();
  const pathname = usePathname();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => {
    setAnchor(null);
  };

  return (
    <>
      <Button
        variant="text"
        startIcon={<Icon name="globe" />}
        aria-label={`${t("label")}: ${LOCALE_NAMES[current]}`}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(event) => {
          setAnchor(event.currentTarget);
        }}
        sx={{ px: 2 }}
      >
        {LOCALE_NAMES[current]}
      </Button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={close}>
        {routing.locales.map((locale) => (
          <MenuItem
            key={locale}
            component={Link}
            href={pathname}
            locale={locale}
            lang={locale}
            dir={directionOf(locale)}
            selected={locale === current}
            onClick={close}
            sx={{ minHeight: 48 }}
          >
            {LOCALE_NAMES[locale]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
