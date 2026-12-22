"use client";

import { confusions, weakestGroup, type Confusion, type ReviewItem } from "@quizzme/quiz-core";
import { Box, Paper, Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { ItemPicture } from "@/quiz/item-picture";
import type { QuizEntry } from "@/quiz/registry";

const SHOWN_PAIRS = 3;

function Picture({ entry, itemId }: { entry: QuizEntry; itemId: string }) {
  const locale = useLocale();
  // The capital quiz already writes the country below its picture; the answer goes under it.
  return (
    <Box sx={{ minWidth: 0, textAlign: "center" }}>
      <Box sx={{ height: 96 }}>
        <ItemPicture entry={entry} itemId={itemId} />
      </Box>
      <Typography sx={{ fontWeight: 700, overflowWrap: "anywhere", mt: 0.5 }}>
        {entry.itemLabel(itemId, locale)}
      </Typography>
    </Box>
  );
}

function Pair({ entry, pair }: { entry: QuizEntry; pair: Confusion }) {
  const t = useTranslations("Learn");
  return (
    <Box
      component="li"
      sx={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
        alignItems: "center",
        gap: 1,
      }}
    >
      <Picture entry={entry} itemId={pair.a} />
      <Typography color="text.secondary" sx={{ fontWeight: 800 }}>
        {t("times", { count: pair.count })}
      </Typography>
      <Picture entry={entry} itemId={pair.b} />
    </Box>
  );
}

/** What the mistakes have in common: pairs that get mixed up and the weakest part of the world. */
export function Patterns({ entry, items }: { entry: QuizEntry; items: readonly ReviewItem[] }) {
  const t = useTranslations("Learn");
  const continents = useTranslations("Continents");
  const known = new Set(entry.definition.items.map((item) => item.id));
  const pairs = confusions(items)
    .filter(({ b }) => known.has(b))
    .slice(0, SHOWN_PAIRS);
  const weakest = weakestGroup(items, (id) => entry.continentOf(id));
  if (pairs.length === 0 && !weakest) return null;
  return (
    <Paper elevation={0} component="section" sx={{ p: 2 }}>
      <Stack spacing={1.5}>
        <Typography variant="subtitle2" component="h2" color="text.secondary">
          {pairs.length > 0 ? t("mixedUp") : t("weakSpot")}
        </Typography>
        {pairs.length > 0 ? (
          <Stack component="ul" spacing={2} sx={{ listStyle: "none", m: 0, p: 0 }}>
            {pairs.map((pair) => (
              <Pair key={`${pair.a}-${pair.b}`} entry={entry} pair={pair} />
            ))}
          </Stack>
        ) : null}
        {weakest ? (
          <Typography>
            {t("weakestContinent", {
              continent: continents(weakest.group),
              count: weakest.count,
            })}
          </Typography>
        ) : null}
      </Stack>
    </Paper>
  );
}
