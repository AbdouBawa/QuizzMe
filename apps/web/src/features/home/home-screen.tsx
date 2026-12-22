import { Box, Container, ExpressiveShape, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { DuelHero } from "./duel-hero";
import { Icon } from "./icons";
import { LanguageSwitcher } from "./language-switcher";
import { LearnCard } from "./learn-card";
import { PartyCard } from "./party-card";
import { QuizLinks } from "./quiz-links";

/** Start page: invite a friend first, play against the bot second, then a party with several friends, practising and all quizzes. */
export function HomeScreen() {
  const t = useTranslations("Home");

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 1, md: 2 } }}>
      <Box
        component="header"
        sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1.5 }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
          <ExpressiveShape
            shape="cookie"
            size={44}
            bgcolor="primary.main"
            color="primary.contrastText"
          >
            <Icon name="flag" />
          </ExpressiveShape>
          <Typography
            component="span"
            sx={{ fontSize: "1.5rem", fontWeight: 850, fontVariationSettings: '"wdth" 125' }}
          >
            {t("title")}
          </Typography>
        </Stack>
        <LanguageSwitcher />
      </Box>
      <Stack component="main" spacing={{ xs: 2.5, md: 4 }}>
        <DuelHero />
        <PartyCard />
        <LearnCard />
        <QuizLinks />
      </Stack>
    </Container>
  );
}
