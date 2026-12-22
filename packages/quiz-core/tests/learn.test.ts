// Requirements: mistakes come back often, known items rarely; repeated mix-ups are recognised.
import { describe, expect, test } from "vitest";
import {
  LEARNED_BOX,
  answerPractice,
  buildQuestion,
  confusions,
  createSeededRng,
  dueMistakes,
  isFirstTry,
  isLearned,
  mainConfusion,
  pickMistakes,
  pickNewItems,
  review,
  rivalOf,
  startPractice,
  weakestGroup,
  type PracticeSession,
  type ReviewItem,
} from "../src";
import { makeItems, tokenPrompt } from "./fixtures";

const DAY = 86_400_000;
const pool = makeItems({ easy: 12, medium: 12, hard: 12 });

const answer = (at: number, correct: boolean, more = {}) => ({
  quizId: "q",
  itemId: "easy-1",
  correct,
  helped: false,
  pickedId: null,
  at,
  ...more,
});

const missed = (itemId: string, more: Partial<ReviewItem> = {}): ReviewItem => ({
  quizId: "q",
  itemId,
  box: 1,
  dueAt: 0,
  misses: 1,
  confusedWith: {},
  ...more,
});

const groupOf = (id: string) => (id.startsWith("easy") ? "e" : "h");

describe("review", () => {
  test("a mistake is due at once and again after 1, 3 and 7 days, then it is learned", () => {
    let item = review(undefined, answer(0, false));
    let now = 0;
    for (const days of [1, 3, 7]) {
      item = review(item, answer(now, true));
      expect(item && dueMistakes([item], now + (days - 1) * DAY)).toEqual([]);
      now += days * DAY;
      expect(item && dueMistakes([item], now)).toHaveLength(1);
    }
    item = review(item, answer(now, true));
    expect(item && isLearned(item)).toBe(true);
  });

  test("a new mistake throws the item back to the start, even a learned one", () => {
    const learned = missed("easy-1", { box: LEARNED_BOX, misses: 2 });
    expect(review(learned, answer(5, false))).toMatchObject({ box: 1, dueAt: 5, misses: 3 });
  });

  test("answering right again on the same day does not count as learning", () => {
    const once = review(missed("easy-1"), answer(0, true));
    expect(review(once, answer(60_000, true))).toBe(once);
  });

  test("a correct answer with a joker proves nothing", () => {
    const item = missed("easy-1");
    expect(review(item, answer(0, true, { helped: true }))).toBe(item);
    expect(review(undefined, answer(0, true, { helped: true }))).toBeUndefined();
  });

  test("remembers what the item was mixed up with, most often first", () => {
    let item = review(undefined, answer(0, false, { pickedId: "easy-2" }));
    item = review(item, answer(1, false, { pickedId: "easy-3" }));
    item = review(item, answer(2, false, { pickedId: "easy-3" }));
    expect(mainConfusion(item)).toBe("easy-3");
  });
});

describe("choosing what to practise", () => {
  test("due mistakes only; without any the open ones, never learned ones", () => {
    const due = missed("easy-1");
    const later = missed("easy-2", { box: 2, dueAt: 10 * DAY });
    const learned = missed("easy-3", { box: LEARNED_BOX });
    const pick = (items: ReviewItem[]) => pickMistakes(pool, items, DAY, createSeededRng(1));
    expect(pick([due, later, learned])).toEqual(["easy-1"]);
    expect(pick([later, learned])).toEqual(["easy-2"]);
    expect(pick([learned])).toEqual([]);
  });

  test("asks for the mixed-up partner too, but mistakes have priority", () => {
    const mixedUp = missed("easy-1", { confusedWith: { "easy-9": 1, gone: 5 } });
    const other = missed("easy-2", { confusedWith: { "hard-1": 1 } });
    const few = pickMistakes(pool, [mixedUp, other], 0, createSeededRng(1));
    expect(few.toSorted()).toEqual(["easy-1", "easy-2", "hard-1"]);

    const many = pool.slice(0, 11).map((item) => missed(item.id, { misses: 2 }));
    const full = pickMistakes(pool, [...many, other], 0, createSeededRng(1));
    expect(full).toHaveLength(10);
    expect(full).not.toContain("hard-1");
  });

  test("new items were never seen, and easy ones come first", () => {
    const seen = [missed("easy-0"), missed("easy-1", { box: LEARNED_BOX })];
    const picked = pickNewItems(pool, seen, createSeededRng(1));
    expect(picked).toHaveLength(10);
    expect(picked.every((id) => id.startsWith("easy-"))).toBe(true);
    expect(picked).not.toContain("easy-0");
    expect(picked).not.toContain("easy-1");
  });

  test("once everything was asked, all levels are refreshed", () => {
    const all = pool.map((item) => missed(item.id, { box: LEARNED_BOX }));
    const picked = pickNewItems(pool, all, createSeededRng(1));
    expect(picked).toHaveLength(10);
    const levels = new Set(picked.map((id) => id.split("-")[0]));
    expect([...levels].toSorted()).toEqual(["easy", "hard", "medium"]);
  });
});

describe("patterns", () => {
  test("mix-ups count in both directions, learned items are left out", () => {
    const items = [
      missed("NO", { confusedWith: { IS: 2 } }),
      missed("IS", { confusedWith: { NO: 1, FI: 1 } }),
      missed("TD", { box: LEARNED_BOX, confusedWith: { RO: 9 } }),
    ];
    const [first, second, ...rest] = confusions(items);
    expect(first).toEqual({ a: "NO", b: "IS", count: 3 });
    expect(second?.count).toBe(1);
    expect(rest).toEqual([]);
  });

  test("the partner of a mix-up knows its rival, even if only one of the two was missed", () => {
    const items = [missed("NO", { confusedWith: { IS: 1, FI: 2 } }), missed("DK")];
    expect(rivalOf(items, "IS")).toBe("NO");
    expect(rivalOf(items, "NO")).toBe("FI");
    expect(rivalOf(items, "DK")).toBeNull();
  });

  test("a weak group needs several open mistakes", () => {
    const two = [missed("easy-1"), missed("easy-2"), missed("hard-1")];
    expect(weakestGroup(two, groupOf)).toBeNull();
    expect(weakestGroup([...two, missed("easy-3")], groupOf)).toEqual({ group: "e", count: 3 });
  });
});

describe("practice session", () => {
  const right = { correct: true, pickedId: null };

  test("a missed item returns after three others and only its first try counts", () => {
    let session = startPractice(["a", "b", "c", "d", "e"]);
    session = answerPractice(session, { correct: false, pickedId: "b" });
    expect(session.queue).toEqual(["b", "c", "d", "a", "e"]);
    expect(isFirstTry(session, "a")).toBe(false);
    expect(isFirstTry(session, "b")).toBe(true);
    expect(session.missed).toEqual({ a: "b" });
  });

  test("ends only when everything was right once", () => {
    let session: PracticeSession = startPractice(["a", "b"]);
    session = answerPractice(session, { correct: false, pickedId: null });
    session = answerPractice(session, right);
    expect(session.queue).toEqual(["a"]);
    session = answerPractice(session, right);
    expect(session).toMatchObject({ queue: [], total: 2, answered: 3 });
    expect(answerPractice(session, right)).toBe(session);
  });
});

describe("buildQuestion", () => {
  const sources = { items: pool, prompt: tokenPrompt };
  const mode = { kind: "choice", optionCount: 4 } as const;

  test("asks the wanted item and always offers what it is mixed up with", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const request = { itemId: "easy-1", mode, include: "hard-7" };
      const question = buildQuestion(sources, request, createSeededRng(seed));
      expect(question.itemId).toBe("easy-1");
      expect(new Set(question.options).size).toBe(4);
      expect(question.options).toEqual(expect.arrayContaining(["easy-1", "hard-7"]));
    }
  });

  test("typing has no options, unknown items are an error", () => {
    const typed = { itemId: "easy-1", mode: { kind: "type" } } as const;
    expect(buildQuestion(sources, typed, createSeededRng(1)).options).toBeNull();
    expect(() => buildQuestion(sources, { itemId: "XX", mode }, createSeededRng(1))).toThrow(
      RangeError,
    );
  });
});
