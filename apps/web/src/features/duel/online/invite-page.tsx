"use client";

import type { DuelDifficulty } from "@quizzme/quiz-core";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useDuelActions } from "@/convex/duel-client";
import { OnlineProvider } from "@/convex/online-provider";
import { SettingsFields } from "@/features/duel/setup/settings-fields";
import { DEFAULT_SETTINGS, type DuelSettings } from "@/features/duel/types";
import { useRouter } from "@/i18n/navigation";
import { isQuizId } from "@/quiz/registry";
import { DuelInfo } from "./duel-info";
import { guestStorage, loadGuest, saveName } from "./guest-storage";
import { NameForm } from "./name-form";
import { Unavailable } from "./online-message";

export interface InvitePageProps {
  /** Quiz from the link. Without a known one the player chooses here. */
  readonly quiz?: string | undefined;
  readonly difficulty: DuelDifficulty;
}

/** "Invite a friend": choose the duel if needed, enter a name, create it, go to its lobby. */
export function InvitePage({ quiz, difficulty }: InvitePageProps) {
  const chosen = quiz !== undefined && isQuizId(quiz) ? quiz : null;
  return (
    <OnlineProvider unavailable={<Unavailable />}>
      <CreateDuel
        initial={{ quizId: chosen ?? DEFAULT_SETTINGS.quizId, difficulty }}
        choose={chosen === null}
      />
    </OnlineProvider>
  );
}

function CreateDuel({ initial, choose }: { initial: DuelSettings; choose: boolean }) {
  const t = useTranslations("Online");
  const router = useRouter();
  const actions = useDuelActions();
  const [guest] = useState(() => loadGuest(guestStorage()));
  const [settings, setSettings] = useState(initial);
  const { token } = guest;
  const create = async (name: string) => {
    await actions.ensurePlayer({ token, name });
    const { quizId, difficulty } = settings;
    const { inviteCode } = await actions.create({ token, quizId, difficulty });
    saveName(guestStorage(), name);
    router.replace(`/d/${inviteCode}`);
  };
  return (
    <NameForm
      title={t("inviteTitle")}
      text={t(choose ? "inviteChoose" : "inviteText")}
      submitLabel={t("create")}
      initialName={guest.name ?? ""}
      onSubmit={create}
    >
      {choose ? (
        <SettingsFields value={settings} onChange={setSettings} />
      ) : (
        <DuelInfo {...settings} />
      )}
    </NameForm>
  );
}
