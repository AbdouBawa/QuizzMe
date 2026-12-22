"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { usePartyActions } from "@/convex/party-client";
import { OnlineProvider } from "@/convex/online-provider";
import { NameForm } from "@/features/duel/online/name-form";
import { Unavailable } from "@/features/duel/online/online-message";
import { useGuest } from "@/features/duel/online/use-guest";
import { SettingsFields } from "@/features/duel/setup/settings-fields";
import { DEFAULT_SETTINGS } from "@/features/duel/types";
import { useRouter } from "@/i18n/navigation";
import { usePartyErrorText } from "./party-error";

/** Choose a quiz, give a name, open a party and go to its waiting room. */
export function CreatePartyPage() {
  return (
    <OnlineProvider unavailable={<Unavailable />}>
      <CreateParty />
    </OnlineProvider>
  );
}

function CreateParty() {
  const t = useTranslations("Party");
  const router = useRouter();
  const actions = usePartyActions();
  const { name, enter } = useGuest();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const create = (newName: string) =>
    enter(newName, async (token) => {
      const { inviteCode } = await actions.create({ token, ...settings });
      router.replace(`/p/${inviteCode}`);
    });
  return (
    <NameForm
      title={t("createTitle")}
      text={t("createText")}
      submitLabel={t("create")}
      initialName={name ?? ""}
      errorText={usePartyErrorText()}
      onSubmit={create}
    >
      <SettingsFields value={settings} onChange={setSettings} />
    </NameForm>
  );
}
