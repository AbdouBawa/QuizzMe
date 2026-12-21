import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { LocalDuelPage } from "@/features/duel/local/local-duel-page";
import { routing } from "@/i18n/routing";

export default async function PlayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return <LocalDuelPage />;
}
