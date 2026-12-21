import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { LocalDuelLoader } from "@/features/duel/local/local-duel-loader";
import { routing } from "@/i18n/routing";

export default async function PlayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return <LocalDuelLoader />;
}
