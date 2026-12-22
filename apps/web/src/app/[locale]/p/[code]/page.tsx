import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PartyLoader } from "@/features/duel/party/party-loader";
import { routing } from "@/i18n/routing";

interface PartyRouteProps {
  params: Promise<{ locale: string; code: string }>;
}

/** Link preview for messengers. Generic on purpose: only players may read a party. */
export async function generateMetadata({ params }: PartyRouteProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Party" });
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

export default async function PartyRoute({ params }: PartyRouteProps) {
  const { locale, code } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  // Another code is another party: nothing of the old one may stay on screen.
  return <PartyLoader key={code} inviteCode={code} />;
}
