import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { HomeScreen } from "@/features/home/home-screen";
import { routing } from "@/i18n/routing";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return <HomeScreen />;
}
