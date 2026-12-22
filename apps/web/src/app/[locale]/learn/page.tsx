import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { LearnLoader } from "@/features/learn/learn-loader";
import { routing } from "@/i18n/routing";

interface LearnRouteProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ quiz?: string | string[] }>;
}

export default async function LearnRoute({ params, searchParams }: LearnRouteProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const { quiz } = await searchParams;
  return <LearnLoader quiz={typeof quiz === "string" ? quiz : undefined} />;
}
