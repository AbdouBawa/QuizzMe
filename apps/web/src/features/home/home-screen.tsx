import { FLAGS_VIEW_QUIZ_ID } from "@quizzme/quiz-flags/view";
import { Box, Container, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "./language-switcher";
import { PlayButton } from "./play-button";

export function HomeScreen() {
  const t = useTranslations("Home");

  return (
    <Container component="main" maxWidth="sm" data-quiz={FLAGS_VIEW_QUIZ_ID} sx={{ py: 2 }}>
      <Stack spacing={3} sx={{ minHeight: "100dvh", justifyContent: "center" }}>
        <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
          <LanguageSwitcher />
        </Stack>
        <Box
          sx={{
            bgcolor: "primary.main",
            color: "primary.contrastText",
            borderRadius: "48px 48px 48px 16px",
            p: { xs: 3, sm: 4 },
            display: "grid",
            gap: 2,
          }}
        >
          <Typography variant="h1" sx={{ fontSize: { xs: "3rem", sm: "4rem" } }}>
            {t("title")}
          </Typography>
          <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
            {t("tagline")}
          </Typography>
          <PlayButton />
        </Box>
        <Typography variant="h6" component="p">
          {t("greeting")}
        </Typography>
        <Typography color="text.secondary">{t("botHint")}</Typography>
      </Stack>
    </Container>
  );
}
