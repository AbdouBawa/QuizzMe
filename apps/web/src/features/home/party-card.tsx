"use client";

import { Box, Button, Stack, TextField, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { Icon } from "./icons";

const CODE_LENGTH = 6;
/** The code in what was typed or pasted; of a whole invite link only the part behind "/p/". */
const cleaned = (text: string): string =>
  text
    .replace(/^.*\/p\//i, "")
    .toUpperCase()
    .replaceAll(/[^A-Z0-9]/g, "")
    .slice(0, CODE_LENGTH);

/** For the code somebody calls out: leads to the party with it. */
function CodeForm() {
  const t = useTranslations("Party");
  const router = useRouter();
  const [code, setCode] = useState("");
  const complete = code.length === CODE_LENGTH;
  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (complete) router.push(`/p/${code}`);
      }}
      sx={{ display: "flex", gap: 1 }}
    >
      <TextField
        label={t("code")}
        value={code}
        onChange={(event) => {
          setCode(cleaned(event.target.value));
        }}
        slotProps={{
          htmlInput: { dir: "ltr", autoComplete: "off", autoCapitalize: "characters", size: 8 },
        }}
        sx={{ flex: 1, minWidth: 0 }}
      />
      <Button type="submit" variant="outlined" disabled={!complete} sx={{ minHeight: 56 }}>
        {t("enter")}
      </Button>
    </Box>
  );
}

/** Playing with several friends: open a party or join one with its code. */
export function PartyCard() {
  const t = useTranslations("Party");
  return (
    <Box
      component="section"
      sx={{
        display: "grid",
        gap: 1.5,
        gridTemplateColumns: { md: "1fr 1fr" },
        alignItems: "center",
        p: { xs: 2, md: 3 },
        bgcolor: "warning.main",
        color: "text.primary",
        borderRadius: "28px 28px 28px 10px",
      }}
    >
      <Box>
        <Typography
          component="h2"
          sx={{ fontWeight: 850, fontSize: "1.25rem", fontVariationSettings: '"wdth" 115' }}
        >
          {t("homeTitle")}
        </Typography>
        <Typography>{t("homeText")}</Typography>
      </Box>
      <Stack spacing={1.25} sx={{ bgcolor: "background.paper", p: 1.5, borderRadius: "20px" }}>
        <Button
          component={Link}
          href="/party"
          variant="contained"
          startIcon={<Icon name="party" />}
          sx={{ minHeight: 56, fontWeight: 800 }}
        >
          {t("create")}
        </Button>
        <CodeForm />
      </Stack>
    </Box>
  );
}
