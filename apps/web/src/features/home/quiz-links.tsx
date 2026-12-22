"use client";

import { Box, ExpressiveShape, Stack, Typography, type ExpressiveShapeProps } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Icon, type IconName } from "./icons";

interface QuizLink extends Pick<ExpressiveShapeProps, "shape" | "bgcolor"> {
  readonly id: "flags" | "map" | "capitals" | "cities";
  readonly questions: "QuizFlags" | "QuizMap" | "QuizCapitals" | "QuizCities";
  readonly icon: IconName;
}

const QUIZ_LINKS: readonly QuizLink[] = [
  {
    id: "flags",
    questions: "QuizFlags",
    icon: "flag",
    shape: "cookie",
    bgcolor: "secondary.light",
  },
  { id: "map", questions: "QuizMap", icon: "map", shape: "clover", bgcolor: "warning.main" },
  {
    id: "capitals",
    questions: "QuizCapitals",
    icon: "city",
    shape: "sunny",
    bgcolor: "error.light",
  },
  {
    id: "cities",
    questions: "QuizCities",
    icon: "pin",
    shape: "cookie",
    bgcolor: "info.main",
  },
];

function QuizTile({ quiz }: { quiz: QuizLink }) {
  const quizzes = useTranslations("Quizzes");
  const t = useTranslations(quiz.questions);
  return (
    <Box
      component={Link}
      href={`/play?quiz=${quiz.id}`}
      sx={(theme) => ({
        display: "flex",
        flexDirection: { xs: "row", md: "column" },
        textAlign: { md: "center" },
        alignItems: "center",
        gap: { xs: 1, md: 1.5 },
        p: { xs: 1.25, md: 2 },
        bgcolor: "background.paper",
        color: "text.primary",
        textDecoration: "none",
        borderRadius: "28px 28px 28px 10px",
        transition: theme.transitions.create("transform", {
          duration: 380,
          easing: theme.transitions.easing.easeOut,
        }),
        "&:hover": { transform: "scale(1.03)" },
        "&:active": { transform: "scale(0.97)" },
        "&:focus-visible": {
          outline: `3px solid ${theme.palette.secondary.main}`,
          outlineOffset: 3,
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          "&:hover, &:active": { transform: "none" },
        },
      })}
    >
      <ExpressiveShape shape={quiz.shape} size={{ xs: 44, md: 84 }} bgcolor={quiz.bgcolor}>
        <Icon name={quiz.icon} size="42%" />
      </ExpressiveShape>
      <Box>
        <Typography sx={{ fontWeight: 800, fontSize: { xs: "0.95rem", md: "1.3rem" } }}>
          {quizzes(quiz.id)}
        </Typography>
        <Typography color="text.secondary" sx={{ display: { xs: "none", md: "block" } }}>
          {t("question")}
        </Typography>
      </Box>
    </Box>
  );
}

/** One tile per quiz; it opens the setup with that quiz already chosen. */
export function QuizLinks() {
  const t = useTranslations("Home");
  return (
    <Stack component="section" spacing={1.5}>
      <Typography
        component="h2"
        sx={{ fontWeight: 850, fontSize: "1.25rem", fontVariationSettings: '"wdth" 115' }}
      >
        {t("quizzes")}
      </Typography>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" },
          gap: { xs: 1, md: 2 },
        }}
      >
        {QUIZ_LINKS.map((quiz) => (
          <QuizTile key={quiz.id} quiz={quiz} />
        ))}
      </Box>
    </Stack>
  );
}
