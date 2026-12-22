// @vitest-environment jsdom
// Requirements (HANDOVER): giving up asks first; Enter submits the highlighted suggestion, by
// default the first one; the "Weiter" button runs for the time left until the next question.
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GiveUp } from "@/features/duel/question/give-up";
import { NextButton } from "@/features/duel/question/next-button";
import { TypeAnswer } from "@/quiz/type-answer";
import { getQuizEntry } from "@/quiz/registry";
import { renderGerman } from "./dom-helpers";

afterEach(cleanup);

const click = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

describe("giving up", () => {
  test("the button only opens the question, it does not end the duel yet", () => {
    const onForfeit = vi.fn();
    renderGerman(<GiveUp onForfeit={onForfeit} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    click("Aufgeben");
    expect(screen.getByRole("dialog").textContent).toContain("Wirklich aufgeben?");
    expect(onForfeit).not.toHaveBeenCalled();
  });

  test("cancel closes the question and the duel goes on", async () => {
    const onForfeit = vi.fn();
    renderGerman(<GiveUp onForfeit={onForfeit} />);
    click("Aufgeben");
    click("Abbrechen");
    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(onForfeit).not.toHaveBeenCalled();
  });

  test("confirm gives up once", () => {
    const onForfeit = vi.fn();
    renderGerman(<GiveUp onForfeit={onForfeit} />);
    click("Aufgeben");
    click("Aufgeben");
    expect(onForfeit).toHaveBeenCalledTimes(1);
  });
});

function typeAndPress(text: string, keys: readonly string[]) {
  const onSubmit = vi.fn();
  renderGerman(
    <TypeAnswer entry={getQuizEntry("flags")} disabled={false} letter={null} onSubmit={onSubmit} />,
  );
  const input = screen.getByRole("combobox");
  fireEvent.change(input, { target: { value: text } });
  for (const key of keys) fireEvent.keyDown(input, { key });
  return onSubmit;
}

describe("typing an answer", () => {
  test("Enter submits the first suggestion, not the half-typed text", () => {
    const onSubmit = typeAndPress("ando", ["Enter"]);
    expect(onSubmit.mock.calls).toEqual([["Andorra"]]);
  });

  test("arrow down, then Enter submits the second suggestion", () => {
    const second = getQuizEntry("flags").search("nig", "de", 5)[1]?.label;
    expect(second).toBeDefined();
    const onSubmit = typeAndPress("nig", ["ArrowDown", "Enter"]);
    expect(onSubmit.mock.calls).toEqual([[second]]);
  });

  test("Enter in an empty field submits nothing", () => {
    expect(typeAndPress("", ["Enter"])).not.toHaveBeenCalled();
  });

  test("the Enter that submits does nothing else, so it cannot press the next button", () => {
    expect(typeAndPress("xyxy", [])).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" })).toBe(false);
  });
});

describe("time left on the Weiter button", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("goes on after the remaining time (e.g. after a reload), not after the full pause", () => {
    const onNext = vi.fn();
    renderGerman(<NextButton label="Weiter" durationMs={1_200} onNext={onNext} />);
    expect(screen.getByRole("button", { name: "Weiter" }).textContent).toContain("2");
    act(() => {
      vi.advanceTimersByTime(1_199);
    });
    expect(onNext).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
