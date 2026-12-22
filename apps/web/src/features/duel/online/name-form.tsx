"use client";

import { Button, Container, Stack, TextField, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { MAX_NAME_LENGTH } from "./guest-storage";
import { errorKey } from "./online-message";

export interface NameFormProps {
  readonly title: string;
  readonly text: string;
  readonly submitLabel: string;
  readonly initialName: string;
  /** Runs with the trimmed name; a rejection is shown as a message. */
  readonly onSubmit: (name: string) => Promise<void>;
  /** Text for a rejection, if it is not about a duel. */
  readonly errorText?: (failure: unknown) => string;
  /** What the duel is about, above the name field. */
  readonly children?: ReactNode;
}

/** Asks for the player's name before creating or joining a duel. */
export function NameForm(props: NameFormProps) {
  const { title, text, submitLabel, initialName, onSubmit, children } = props;
  const t = useTranslations("Online");
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorText = props.errorText ?? ((failure) => t(`errors.${errorKey(failure)}`));
  const trimmed = name.trim();
  const submit = () => {
    if (trimmed === "" || busy) return;
    setBusy(true);
    setError(null);
    onSubmit(trimmed).catch((failure: unknown) => {
      setError(errorText(failure));
      setBusy(false);
    });
  };
  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Stack
        component="form"
        spacing={2.5}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Typography variant="h2" component="h1" color="primary" sx={{ fontSize: "2rem" }}>
          {title}
        </Typography>
        <Typography>{text}</Typography>
        {children}
        <TextField
          label={t("name")}
          value={name}
          autoComplete="nickname"
          slotProps={{ htmlInput: { maxLength: MAX_NAME_LENGTH } }}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        {error === null ? null : (
          <Typography role="alert" color="error">
            {error}
          </Typography>
        )}
        <Button
          type="submit"
          variant="contained"
          disabled={trimmed === "" || busy}
          sx={{ minHeight: 60, fontWeight: 850, fontSize: "1.15rem" }}
        >
          {submitLabel}
        </Button>
      </Stack>
    </Container>
  );
}
