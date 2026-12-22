import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { LocalDuelLoader } from "@/features/duel/local/local-duel-loader";
import { routing } from "@/i18n/routing";

interface PlayRouteProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ quiz?: string | string[] }>;
}

export default async function PlayPage({ params, searchParams }: PlayRouteProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const { quiz } = await searchParams;
  return <LocalDuelLoader quiz={typeof quiz === "string" ? quiz : undefined} />;
}
