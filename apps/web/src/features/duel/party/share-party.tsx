"use client";

import { Button, Paper, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { CopyLink } from "@/features/duel/online/copy-link";

/** The link to share. Without a language, so friends get the page in their own. */
const partyLink = (code: string): string => `${globalThis.location.origin}/p/${code}`;

/** The code to call out across the room, and the link for everybody else. */
export function ShareParty({ inviteCode }: { inviteCode: string }) {
  const t = useTranslations("Party");
  const code = inviteCode.toUpperCase();
  const link = partyLink(code);
  return (
    <Paper elevation={0} sx={{ p: 2, display: "grid", gap: 1.5 }}>
      <Typography sx={{ textAlign: "center" }}>{t("shareText")}</Typography>
      <Typography
        dir="ltr"
        data-party-code
        sx={{
          textAlign: "center",
          fontSize: "2.5rem",
          fontWeight: 850,
          lineHeight: 1.1,
          letterSpacing: "0.12em",
        }}
      >
        {code}
      </Typography>
      {"share" in navigator ? (
        <Button
          variant="contained"
          color="secondary"
          onClick={() => {
            navigator.share({ title: t("previewTitle"), url: link }).catch(() => {
              // Closed without sharing; the link stays below.
            });
          }}
          sx={{ minHeight: 56, fontWeight: 800 }}
        >
          {t("share")}
        </Button>
      ) : null}
      <CopyLink link={link} />
    </Paper>
  );
}
