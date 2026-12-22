import { DEFAULT_DUEL_DIFFICULTY, DUEL_DIFFICULTIES } from "@quizzme/quiz-core";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { InviteLoader } from "@/features/duel/online/online-loader";
import { routing } from "@/i18n/routing";

interface InviteRouteProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ quiz?: string | string[]; difficulty?: string | string[] }>;
}

export default async function InviteRoute({ params, searchParams }: InviteRouteProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const { quiz, difficulty } = await searchParams;
  const chosen = DUEL_DIFFICULTIES.find((known) => known === difficulty);
  return (
    <InviteLoader
      quiz={typeof quiz === "string" ? quiz : undefined}
      difficulty={chosen ?? DEFAULT_DUEL_DIFFICULTY}
    />
  );
}
