"use client";

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@quizzme/ui";
import { useState } from "react";

export interface ConfirmButtonProps {
  readonly label: string;
  /** If the label alone does not say what it is about. */
  readonly ariaLabel?: string;
  readonly title: string;
  readonly text: string;
  readonly cancelLabel: string;
  readonly confirmLabel: string;
  /** Called after the player confirmed. */
  readonly onConfirm: () => void;
}

/** Small button for the way out of a game, with a question first. The game goes on meanwhile. */
export function ConfirmButton(props: ConfirmButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const close = () => {
    setConfirming(false);
  };
  return (
    <>
      <Button
        variant="text"
        size="small"
        aria-label={props.ariaLabel}
        onClick={() => {
          setConfirming(true);
        }}
        sx={{ minHeight: 36, color: "text.secondary" }}
      >
        {props.label}
      </Button>
      <Dialog open={confirming} onClose={close}>
        <DialogTitle>{props.title}</DialogTitle>
        <DialogContent>
          <DialogContentText>{props.text}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>{props.cancelLabel}</Button>
          <Button color="error" onClick={props.onConfirm}>
            {props.confirmLabel}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
