import { FLAGS_VIEW_QUIZ_ID } from "@quizzme/quiz-flags/view";
import { Container, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "./language-switcher";

export function HomeScreen() {
  const t = useTranslations("Home");

  return (
    // data-quiz proves that the web app consumes quiz packages as TS source (placeholder until T6).
    <Container component="main" maxWidth="sm" data-quiz={FLAGS_VIEW_QUIZ_ID}>
      <Stack spacing={3} sx={{ minHeight: "100dvh", justifyContent: "center" }}>
        <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
          <LanguageSwitcher />
        </Stack>
        <Typography variant="h1" color="primary">
          {t("title")}
        </Typography>
        <Typography variant="h5" component="p">
          {t("greeting")}
        </Typography>
      </Stack>
    </Container>
  );
}
