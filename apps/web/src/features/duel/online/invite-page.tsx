"use client";

import type { DuelDifficulty } from "@quizzme/quiz-core";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useDuelActions } from "@/convex/duel-client";
import { OnlineProvider } from "@/convex/online-provider";
import { useRouter } from "@/i18n/navigation";
import { guestStorage, loadGuest, saveName } from "./guest-storage";
import { NameForm } from "./name-form";
import { Unavailable } from "./online-message";

/** "Invite a friend": enter a name, create the duel, go to its lobby. */
export function InvitePage({ difficulty }: { difficulty: DuelDifficulty }) {
  return (
    <OnlineProvider unavailable={<Unavailable />}>
      <CreateDuel difficulty={difficulty} />
    </OnlineProvider>
  );
}

function CreateDuel({ difficulty }: { difficulty: DuelDifficulty }) {
  const t = useTranslations("Online");
  const levels = useTranslations("Levels");
  const router = useRouter();
  const actions = useDuelActions();
  const [guest] = useState(() => loadGuest(guestStorage()));
  const { token } = guest;
  const create = async (name: string) => {
    await actions.ensurePlayer({ token, name });
    const { inviteCode } = await actions.create({ token, quizId: "flags", difficulty });
    saveName(guestStorage(), name);
    router.replace(`/d/${inviteCode}`);
  };
  return (
    <NameForm
      title={t("inviteTitle")}
      text={t("inviteText", { level: levels(difficulty) })}
      submitLabel={t("create")}
      initialName={guest.name ?? ""}
      onSubmit={create}
    />
  );
}
