import { LEVELS, type Level } from "../model/level";
import type { Question } from "../model/question";
import type { QuestionConfig, QuizItem } from "../model/quiz-definition";
import { shuffle, type Rng } from "../ports/rng";
import { fitToAvailable, splitByMix, type LevelCounts } from "./mix";

export interface BuildQuestionsInput<TItem extends QuizItem, TPrompt> {
  readonly items: readonly TItem[];
  readonly config: QuestionConfig;
  readonly rng: Rng;
  readonly prompt: (item: TItem, rng: Rng) => TPrompt;
}

function itemsByLevel<TItem extends QuizItem>(items: readonly TItem[]): Record<Level, TItem[]> {
  const result: Record<Level, TItem[]> = { easy: [], medium: [], hard: [] };
  for (const item of items) result[item.level].push(item);
  return result;
}

/** Random distractors (any other item), mixed with the solution in random order. */
function choiceOptions<TItem extends QuizItem>(
  rng: Rng,
  items: readonly TItem[],
  solution: TItem,
  optionCount: number,
): string[] {
  if (optionCount < 2 || optionCount > items.length) {
    throw new RangeError(
      `optionCount ${String(optionCount)} does not fit ${String(items.length)} items`,
    );
  }
  const others = shuffle(
    rng,
    items.filter((item) => item.id !== solution.id),
  ).slice(0, optionCount - 1);
  return shuffle(rng, [solution.id, ...others.map((item) => item.id)]);
}

/**
 * Builds the questions of a duel or session: fixed mix (largest remainder, shortfall moves to the
 * nearest level), no item twice, answer mode per level, shuffled order. Same seed → same questions.
 */
export function buildQuestions<TItem extends QuizItem, TPrompt>(
  input: BuildQuestionsInput<TItem, TPrompt>,
): Question<TPrompt>[] {
  const { items, config, rng } = input;
  const pools = itemsByLevel(items);
  const available: LevelCounts = {
    easy: pools.easy.length,
    medium: pools.medium.length,
    hard: pools.hard.length,
  };
  const counts = fitToAvailable(splitByMix(config.count, config.mix), available);
  const picked = LEVELS.flatMap((level) => shuffle(rng, pools[level]).slice(0, counts[level]));
  return shuffle(rng, picked).map((item, index) => {
    const mode = config.answerModes[item.level];
    const options =
      mode.kind === "choice" ? choiceOptions(rng, items, item, mode.optionCount) : null;
    return {
      index,
      itemId: item.id,
      level: item.level,
      mode,
      prompt: input.prompt(item, rng),
      options,
    };
  });
}
