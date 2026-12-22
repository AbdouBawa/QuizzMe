"use client";

import { Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useDuelActions, useDuelState } from "@/convex/duel-client";
import { OnlineProvider } from "@/convex/online-provider";
import { ConnectionNotice } from "./connection-notice";
import { DuelInfo } from "./duel-info";
import { guestStorage, loadGuest, saveName, type Guest } from "./guest-storage";
import { NameForm } from "./name-form";
import { OnlineDuel } from "./online-duel";
import { errorKey, Loading, OnlineMessage, Unavailable, type ErrorKey } from "./online-message";

/** The page behind an invite link: join, play, or come back after a reload. */
export function OnlineDuelPage({ inviteCode }: { inviteCode: string }) {
  return (
    <OnlineProvider unavailable={<Unavailable />}>
      <GuestGate inviteCode={inviteCode} />
    </OnlineProvider>
  );
}

function ErrorMessage({ error }: { error: ErrorKey }) {
  const t = useTranslations("Online");
  return <OnlineMessage title={t("errorTitle")} text={t(`errors.${error}`)} />;
}

/** The server must know the guest before the duel can be read. New guests give a name first. */
function GuestGate({ inviteCode }: { inviteCode: string }) {
  const t = useTranslations("Online");
  const actions = useDuelActions();
  const [guest, setGuest] = useState<Guest>(() => loadGuest(guestStorage()));
  const [known, setKnown] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);
  const { token, name } = guest;

  useEffect(() => {
    if (name === null || known) return;
    actions.ensurePlayer({ token, name }).then(
      () => {
        setKnown(true);
      },
      (failure: unknown) => {
        setError(errorKey(failure));
      },
    );
  }, [actions, token, name, known]);

  const enter = async (newName: string) => {
    await actions.ensurePlayer({ token, name: newName });
    await actions.join({ token, inviteCode });
    saveName(guestStorage(), newName);
    setKnown(true);
    setGuest({ token, name: newName });
  };

  if (error !== null) return <ErrorMessage error={error} />;
  if (name === null) {
    return (
      <NameForm
        title={t("joinTitle")}
        text={t("joinText")}
        submitLabel={t("join")}
        initialName=""
        onSubmit={enter}
      >
        <JoinPreview token={token} inviteCode={inviteCode} />
      </NameForm>
    );
  }
  if (!known) return <Loading />;
  return <LiveDuel token={token} name={name} inviteCode={inviteCode} onJoin={enter} />;
}

interface JoinPreviewProps {
  readonly token: string;
  readonly inviteCode: string;
}

/** Tells a new guest who invites them to what, as soon as the server has answered. */
function JoinPreview({ token, inviteCode }: JoinPreviewProps) {
  const t = useTranslations("Online");
  const query = useDuelState(token, inviteCode);
  if (query.status !== "ready" || query.duel?.role !== "visitor") return null;
  const { hostName, quizId, difficulty, joinable } = query.duel;
  if (!joinable) return <Typography color="error">{t("errors.duel-full")}</Typography>;
  return (
    <>
      <Typography>{t("joinHost", { name: hostName })}</Typography>
      <DuelInfo quizId={quizId} difficulty={difficulty} />
    </>
  );
}

interface LiveDuelProps {
  readonly token: string;
  readonly name: string;
  readonly inviteCode: string;
  readonly onJoin: (name: string) => Promise<void>;
}

function LiveDuel({ token, name, inviteCode, onJoin }: LiveDuelProps) {
  const t = useTranslations("Online");
  const query = useDuelState(token, inviteCode);
  if (query.status === "loading") return <Loading />;
  if (query.status === "error") return <ErrorMessage error={errorKey(query.error)} />;
  const { duel } = query;
  if (duel === null) return <ErrorMessage error="duel-not-found" />;
  if (duel.role === "member") {
    return (
      <>
        {duel.phase === "finished" ? null : <ConnectionNotice />}
        <OnlineDuel token={token} inviteCode={inviteCode} duel={duel} />
      </>
    );
  }
  if (!duel.joinable) return <ErrorMessage error="duel-full" />;
  return (
    <NameForm
      title={t("joinTitle")}
      text={t("joinHost", { name: duel.hostName })}
      submitLabel={t("join")}
      initialName={name}
      onSubmit={onJoin}
    >
      <DuelInfo quizId={duel.quizId} difficulty={duel.difficulty} />
    </NameForm>
  );
}
