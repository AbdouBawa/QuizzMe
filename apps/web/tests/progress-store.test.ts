// @vitest-environment jsdom
// Requirements: mistakes from duels are remembered in this browser, each round only once.
import { isLearned } from "@quizzme/quiz-core";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { toRecordedAnswers, type PlayedRound } from "@/progress/played-rounds";
import { NO_PROGRESS, parseProgress, PROGRESS_KEY } from "@/progress/progress-storage";
import { readProgress, recordAnswers, subscribeProgress } from "@/progress/progress-store";
import { getQuizEntry } from "@/quiz/registry";

const entry = getQuizEntry("flags");
const NO_HINT = { me: false };

const wrong = (index: number, itemId: string, picked: string): PlayedRound => ({
  index,
  itemId,
  me: { answer: { kind: "choice", itemId: picked }, correct: false },
  hints: NO_HINT,
});
const unanswered = (index: number): PlayedRound => ({
  index,
  itemId: "DE",
  me: null,
  hints: NO_HINT,
});
const typed = (text: string): PlayedRound => ({
  ...wrong(0, "NO", ""),
  me: { answer: { kind: "text", text }, correct: false },
});
const right = (index: number, itemId: string, me: boolean): PlayedRound => ({
  index,
  itemId,
  me: { answer: { kind: "choice", itemId }, correct: true },
  hints: { me },
});
const answersOf = (rounds: PlayedRound[], duelKey = "duel", forfeited = false) =>
  toRecordedAnswers({ entry, duelKey, rounds, forfeited, locale: "de", at: 1000 });

beforeEach(() => {
  localStorage.clear();
  readProgress();
});

describe("learning from duels", () => {
  test("a mistake is saved with what it was mixed up with", () => {
    recordAnswers(answersOf([wrong(0, "NO", "IS")]));
    expect(parseProgress(localStorage.getItem(PROGRESS_KEY)).items).toEqual([
      { quizId: "flags", itemId: "NO", box: 1, dueAt: 1000, misses: 1, confusedWith: { IS: 1 } },
    ]);
  });

  test("the same duel again (reload, reopened link) counts nothing twice", () => {
    const listener = vi.fn();
    const stop = subscribeProgress(listener);
    recordAnswers(answersOf([wrong(0, "NO", "IS")]));
    recordAnswers(answersOf([wrong(0, "NO", "IS")]));
    stop();
    expect(readProgress().items[0]?.misses).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);
    recordAnswers(answersOf([wrong(0, "NO", "IS")], "next duel"));
    expect(readProgress().items[0]?.misses).toBe(2);
  });

  test("a typed name counts as mix-up, other text does not", () => {
    expect(answersOf([typed("Island")])[0]?.pickedId).toBe("IS");
    expect(answersOf([typed("keine Ahnung")])[0]?.pickedId).toBeNull();
  });

  test("running out of time is a mistake, but being away is not", () => {
    expect(answersOf([unanswered(0)])).toHaveLength(1);
    const away = Array.from({ length: 8 }, (_, index) => unanswered(index));
    expect(answersOf([...away, wrong(8, "NO", "IS")])).toHaveLength(3);
  });

  test("a question that was open when somebody gave up is no mistake", () => {
    const rounds = [wrong(0, "NO", "IS"), unanswered(1), wrong(2, "FI", "IS"), unanswered(3)];
    expect(answersOf(rounds, "duel", true).map(({ key }) => key)).toEqual([
      "duel:0",
      "duel:1",
      "duel:2",
    ]);
    expect(answersOf(rounds.slice(0, 3), "duel", true)).toHaveLength(3);
  });

  test("a right answer counts as known, with a joker it does not", () => {
    recordAnswers(answersOf([right(0, "FR", false), right(1, "IT", true)]));
    const { items } = readProgress();
    expect(items.map((item) => item.itemId)).toEqual(["FR"]);
    expect(items.every((item) => isLearned(item))).toBe(true);
  });
});

describe("damaged or blocked storage", () => {
  test.each([null, "", "no json", "[]", '{"items":1}'])("%s gives no progress", (raw) => {
    expect(parseProgress(raw)).toEqual(NO_PROGRESS);
  });

  test("a damaged item is dropped, the others stay", () => {
    recordAnswers(answersOf([wrong(0, "NO", "IS")]));
    const saved = readProgress();
    const raw = JSON.stringify({ ...saved, items: [...saved.items, { itemId: "XX", box: 99 }] });
    expect(parseProgress(raw).items).toEqual(saved.items);
  });

  test("a full storage keeps the progress until the page is closed", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    recordAnswers(answersOf([wrong(0, "NO", "IS")]));
    setItem.mockRestore();
    expect(readProgress().items).toHaveLength(1);
  });
});
