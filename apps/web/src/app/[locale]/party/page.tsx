import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { CreatePartyLoader } from "@/features/duel/party/party-loader";
import { routing } from "@/i18n/routing";

export default async function CreatePartyRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return <CreatePartyLoader />;
}
