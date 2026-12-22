import { QuizzMeThemeProvider } from "@quizzme/ui";
import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Cairo, Roboto_Flex } from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { directionOf, routing } from "@/i18n/routing";

const robotoFlex = Roboto_Flex({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-roboto-flex",
  display: "swap",
  // The generated fallback is Arial. It has Arabic letters and would win over the Arabic font.
  adjustFontFallback: false,
});

// Roboto Flex has no Arabic letters. The browser loads this font only when a text needs it.
const arabicFont = Cairo({
  subsets: ["arabic"],
  variable: "--font-arabic",
  display: "swap",
  preload: false,
});

interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: Omit<LocaleLayoutProps, "children">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("title"), description: t("description") };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const direction = directionOf(locale);
  return (
    <html lang={locale} dir={direction} className={`${robotoFlex.variable} ${arabicFont.variable}`}>
      <body>
        <QuizzMeThemeProvider direction={direction}>
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </QuizzMeThemeProvider>
      </body>
    </html>
  );
}
