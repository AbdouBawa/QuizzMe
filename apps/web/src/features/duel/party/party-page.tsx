"use client";

import { Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { usePartyActions, usePartyMe, type PartyVisitor } from "@/convex/party-client";
import { OnlineProvider } from "@/convex/online-provider";
import { ConnectionNotice } from "@/features/duel/online/connection-notice";
import { DuelInfo } from "@/features/duel/online/duel-info";
import { NameForm } from "@/features/duel/online/name-form";
import { Loading, Unavailable } from "@/features/duel/online/online-message";
import { useGuest } from "@/features/duel/online/use-guest";
import { useRouter } from "@/i18n/navigation";
import { PartyError, partyErrorKey, usePartyErrorText } from "./party-error";
import { PartyGame } from "./party-game";

/** The page behind a party's link or code: join, play, or come back after a reload. */
export function PartyPage({ inviteCode }: { inviteCode: string }) {
  return (
    <OnlineProvider unavailable={<Unavailable />}>
      <PartyGate inviteCode={inviteCode} />
    </OnlineProvider>
  );
}

/** The server must know the guest before they can take part. New guests give a name first. */
function PartyGate({ inviteCode }: { inviteCode: string }) {
  const { join } = usePartyActions();
  const { token, name, known, failure, enter } = useGuest();
  if (failure !== null) return <PartyError error={partyErrorKey(failure.reason)} />;
  if (name !== null && !known) return <Loading />;
  return (
    <LiveParty
      token={token}
      name={name ?? ""}
      inviteCode={inviteCode}
      onJoin={(newName) => enter(newName, (guestToken) => join({ token: guestToken, inviteCode }))}
    />
  );
}

interface LivePartyProps {
  readonly token: string;
  readonly name: string;
  readonly inviteCode: string;
  readonly onJoin: (name: string) => Promise<void>;
}

function LiveParty({ token, name, inviteCode, onJoin }: LivePartyProps) {
  const router = useRouter();
  const { leave } = usePartyActions();
  const query = usePartyMe(token, inviteCode);
  // Without it the join form would flash up on the way to the start page.
  const [leaving, setLeaving] = useState(false);
  if (leaving || query.status === "loading") return <Loading />;
  if (query.status === "error") return <PartyError error={partyErrorKey(query.error)} />;
  const { party } = query;
  if (party === null) return <PartyError error="party-not-found" />;
  if (party.role === "visitor") {
    return <JoinParty party={party} initialName={name} onJoin={onJoin} />;
  }
  const leaveParty = () => {
    setLeaving(true);
    leave({ token, inviteCode }).then(
      () => {
        router.push("/");
      },
      () => {
        setLeaving(false);
      },
    );
  };
  return (
    <>
      <ConnectionNotice />
      <PartyGame token={token} inviteCode={inviteCode} me={party} onLeave={leaveParty} />
    </>
  );
}

interface JoinPartyProps {
  readonly party: PartyVisitor;
  readonly initialName: string;
  readonly onJoin: (name: string) => Promise<void>;
}

/** Who invites to what, and the name to play with. */
function JoinParty({ party, initialName, onJoin }: JoinPartyProps) {
  const t = useTranslations("Party");
  const online = useTranslations("Online");
  const errorText = usePartyErrorText();
  const { canJoin, hostName, playerCount, phase } = party;
  if (canJoin !== "yes") return <PartyError error={canJoin === "full" ? "party-full" : canJoin} />;
  const running = phase !== "lobby" && phase !== "finished";
  return (
    <NameForm
      title={t("joinTitle")}
      text={hostName === "" ? online("joinText") : t("joinHost", { name: hostName })}
      submitLabel={online("join")}
      initialName={initialName}
      errorText={errorText}
      onSubmit={onJoin}
    >
      <DuelInfo quizId={party.quizId} difficulty={party.difficulty} />
      <Typography>
        {running ? t("joinRunning") : t("playersHere", { count: playerCount })}
      </Typography>
    </NameForm>
  );
}
