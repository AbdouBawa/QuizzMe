"use client";

import { Box, Button, ExpressiveShape, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Icon } from "./icons";

/** "VS" on a turning sun; two smaller shapes join it where there is room. Decorative only. */
function VersusArt() {
  const t = useTranslations("Home");
  return (
    <Box
      aria-hidden
      sx={{
        position: "absolute",
        right: { xs: -26, md: 72 },
        top: { xs: -26, md: "50%" },
        transform: { md: "translateY(-50%)" },
      }}
    >
      <ExpressiveShape
        shape="sunny"
        size={{ xs: 104, sm: 180, md: 320 }}
        bgcolor="error.light"
        spinning
      />
      <Typography
        component="span"
        sx={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          color: "primary.main",
          fontSize: { xs: "1.35rem", sm: "2.4rem", md: "6rem" },
          fontWeight: 900,
          fontVariationSettings: '"wdth" 150',
        }}
      >
        {t("versus")}
      </Typography>
      <Box sx={{ display: { xs: "none", md: "block" } }}>
        <Box sx={{ position: "absolute", left: -44, bottom: -16 }}>
          <ExpressiveShape shape="cookie" size={128} bgcolor="secondary.light">
            <Icon name="flag" size={52} />
          </ExpressiveShape>
        </Box>
        <Box sx={{ position: "absolute", right: -40, top: -24 }}>
          <ExpressiveShape shape="clover" size={136} bgcolor="warning.main">
            <Icon name="map" size={48} />
          </ExpressiveShape>
        </Box>
      </Box>
    </Box>
  );
}

function HeroButtons() {
  const t = useTranslations("Home");
  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mt: 1 }}>
      <Button
        component={Link}
        href="/invite"
        variant="contained"
        color="info"
        size="large"
        startIcon={<Icon name="link" />}
        sx={{ minHeight: 56, px: { xs: 2, sm: 4 }, fontWeight: 800, fontSize: "1.1rem" }}
      >
        {t("inviteFriend")}
      </Button>
      <Button
        component={Link}
        href="/play"
        variant="outlined"
        color="info"
        size="large"
        startIcon={<Icon name="bot" />}
        sx={{ minHeight: 56, px: { xs: 2, sm: 4 }, fontSize: "1.1rem" }}
      >
        {t("playBot")}
      </Button>
    </Stack>
  );
}

/** The big card: what the game is and the two ways to start a duel. */
export function DuelHero() {
  const t = useTranslations("Home");
  return (
    <Box
      component="section"
      sx={{
        position: "relative",
        overflow: "hidden",
        bgcolor: "primary.main",
        color: "background.paper",
        borderRadius: { xs: "36px 36px 36px 12px", md: "56px 56px 56px 16px" },
        p: { xs: 2.5, sm: 4, md: 7 },
        minHeight: { md: 440 },
        display: "grid",
        alignContent: "center",
      }}
    >
      <VersusArt />
      <Stack spacing={1.5} sx={{ position: "relative", maxWidth: { md: 580 } }}>
        <Typography
          component="p"
          sx={{
            color: "primary.contrastText",
            fontSize: { xs: "0.85rem", md: "1rem" },
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          {t("duel")}
        </Typography>
        <Typography
          variant="h1"
          sx={{
            fontSize: { xs: "clamp(1.7rem, 8.6vw, 2.1rem)", sm: "3rem", md: "4rem" },
            lineHeight: 1.05,
            maxWidth: { xs: "calc(100% - 60px)", sm: 420, md: "none" },
          }}
        >
          {t("headline")}
        </Typography>
        <Typography sx={{ fontSize: { xs: "1rem", md: "1.2rem" }, maxWidth: 460 }}>
          {t("text")}
        </Typography>
        <HeroButtons />
      </Stack>
    </Box>
  );
}
