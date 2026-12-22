import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["de", "en", "ar"],
  defaultLocale: "de",
});

export type Locale = (typeof routing.locales)[number];

/** Reading direction of a language. */
export const directionOf = (locale: Locale): "ltr" | "rtl" => (locale === "ar" ? "rtl" : "ltr");

/** Every language under its own name, so people find theirs from any other one. */
export const LOCALE_NAMES: Readonly<Record<Locale, string>> = {
  de: "Deutsch",
  en: "English",
  ar: "العربية",
};
