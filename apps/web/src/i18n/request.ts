import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import { routing } from "./routing";

const messages = { de, en } as const;

// The locale comes from the [locale] root segment (next/root-params) unless a caller passes one,
// e.g. getTranslations({ locale }).
export default getRequestConfig(async ({ locale: explicit }) => {
  const requested = explicit ?? (await rootLocale());
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return { locale, messages: messages[locale] };
});
