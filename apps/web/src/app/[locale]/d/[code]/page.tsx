import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { OnlineDuelLoader } from "@/features/duel/online/online-loader";
import { routing } from "@/i18n/routing";

interface DuelRouteProps {
  params: Promise<{ locale: string; code: string }>;
}

/** Link preview for messengers. Generic on purpose: only players may read a duel. */
export async function generateMetadata({ params }: DuelRouteProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Online" });
  const title = t("previewTitle");
  const description = t("previewText");
  return {
    title,
    description,
    openGraph: { title, description, siteName: "QuizzMe", type: "website", locale },
    // Invite links are private; they should not show up in search engines.
    robots: { index: false },
  };
}

export default async function DuelRoute({ params }: DuelRouteProps) {
  const { locale, code } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  // A rematch leads from one duel to the next: nothing of the old one may stay on screen.
  return <OnlineDuelLoader key={code} inviteCode={code} />;
}
