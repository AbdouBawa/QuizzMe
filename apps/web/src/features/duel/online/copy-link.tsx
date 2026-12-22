"use client";

import { Button, TextField, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";

/** A link to share, with a button that copies it. */
export function CopyLink({ link }: { link: string }) {
  const t = useTranslations("Online");
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("yes");
    } catch {
      // No clipboard (blocked, or no https): the link is selectable in the field.
      setCopied("failed");
    }
  };
  return (
    <>
      <TextField
        label={t("link")}
        value={link}
        slotProps={{ htmlInput: { readOnly: true } }}
        onFocus={(event) => {
          event.target.select();
        }}
      />
      <Button
        variant="contained"
        onClick={() => {
          void copy();
        }}
        sx={{ minHeight: 56, fontWeight: 800 }}
      >
        {t(copied === "yes" ? "copied" : "copy")}
      </Button>
      {copied === "failed" ? <Typography role="alert">{t("copyFailed")}</Typography> : null}
    </>
  );
}
