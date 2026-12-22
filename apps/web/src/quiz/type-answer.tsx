"use client";

import { Autocomplete, Button, Stack, TextField } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { QuizEntry, Suggestion } from "@/quiz/registry";
import { resolveTypedAnswer } from "./resolve-typed-answer";

export interface TypeAnswerProps {
  readonly entry: QuizEntry;
  readonly disabled: boolean;
  /** First letter of the solution, once the joker was played. */
  readonly letter: string | null;
  readonly onSubmit: (text: string) => void;
}

const SUGGESTION_LIMIT = 5;

/** Free text with autocomplete (accents, typos and aliases in other languages are fine). */
export function TypeAnswer({ entry, disabled, letter, onSubmit }: TypeAnswerProps) {
  const t = useTranslations("Question");
  const texts = useTranslations(entry.messages);
  const locale = useLocale();
  const [input, setInput] = useState("");
  const options = entry.search(input, locale, SUGGESTION_LIMIT);
  const submit = (text: string) => {
    if (text.trim() !== "") onSubmit(text);
  };

  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
      <Autocomplete<Suggestion, false, false, true>
        sx={{ flex: 1, minWidth: 0 }}
        freeSolo
        disabled={disabled}
        options={options}
        filterOptions={(all) => all}
        getOptionLabel={(option) => (typeof option === "string" ? option : option.label)}
        inputValue={input}
        onInputChange={(_event, value) => {
          setInput(value);
        }}
        autoHighlight
        onChange={(event, value) => {
          // The same key press must not also trigger a button that takes the focus afterwards.
          event.preventDefault();
          // A string means Enter without a highlighted suggestion: fall back to the first one.
          if (value === null) return;
          submit(
            typeof value === "string"
              ? resolveTypedAnswer(value, entry.search(value, locale, SUGGESTION_LIMIT))
              : resolveTypedAnswer(input, options, value),
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label={texts("typeLabel")}
            helperText={letter === null ? t("typeHint") : t("hintLetter", { letter })}
            slotProps={{
              ...params.slotProps,
              formHelperText:
                letter === null
                  ? {}
                  : { sx: { fontSize: "1.125rem", fontWeight: 850, color: "primary.main" } },
            }}
            autoComplete="off"
          />
        )}
      />
      <Button
        variant="contained"
        disabled={disabled || input.trim() === ""}
        onClick={() => {
          submit(resolveTypedAnswer(input, options));
        }}
        sx={{ minHeight: 56 }}
      >
        {t("submit")}
      </Button>
    </Stack>
  );
}
