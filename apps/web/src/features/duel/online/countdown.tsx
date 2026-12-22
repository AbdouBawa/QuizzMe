"use client";

import { DUEL_CONFIG } from "@quizzme/quiz-core";
import { Container, Typography } from "@quizzme/ui";
import { timeLeft } from "./server-clock";
import { useServerNow } from "./use-server-now";

export interface CountdownProps {
  readonly title: string;
  /** Server time at which the first question opens; undefined before it is known. */
  readonly startsAt: number | undefined;
  readonly offset: number;
}

/** 3, 2, 1 before the first question. */
export function Countdown({ title, startsAt, offset }: CountdownProps) {
  const now = useServerNow(offset);
  const left = timeLeft(startsAt ?? now, now, DUEL_CONFIG.countdownMs);
  return (
    <Container component="main" maxWidth="sm" sx={{ py: 8, textAlign: "center" }}>
      <Typography variant="h5" component="h1">
        {title}
      </Typography>
      <Typography sx={{ fontSize: "6rem", fontWeight: 850 }}>
        {Math.max(1, Math.ceil(left / 1000))}
      </Typography>
    </Container>
  );
}
