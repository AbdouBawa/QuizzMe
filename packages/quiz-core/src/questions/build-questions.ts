import { LEVELS, type Level } from "../model/level";
import type { AnswerMode } from "../model/answer";
import type { Question } from "../model/question";
import type { QuestionConfig, QuestionRequest, QuizItem } from "../model/quiz-definition";
import { shuffle, type Rng } from "../ports/rng";
import { pickDistractors, type DistractorSources } from "./distractors";
import { fitToAvailable, splitByMix, type LevelCounts } from "./mix";

/** What a quiz provides to build its questions from. */
export interface QuestionSources<TItem extends QuizItem, TPrompt> extends DistractorSources<TItem> {
  readonly items: readonly TItem[];
  readonly prompt: (item: TItem, rng: Rng) => TPrompt;
}

export interface BuildQuestionsInput<TItem extends QuizItem, TPrompt> extends QuestionSources<
  TItem,
  TPrompt
> {
  readonly config: QuestionConfig;
  readonly rng: Rng;
}

function itemsByLevel<TItem extends QuizItem>(items: readonly TItem[]): Record<Level, TItem[]> {
  const result: Record<Level, TItem[]> = { easy: [], medium: [], hard: [] };
  for (const item of items) result[item.level].push(item);
  return result;
}

/** Confusable distractors (see `pickDistractors`), mixed with the solution in random order. */
function choiceOptions<TItem extends QuizItem>(
  rng: Rng,
  items: readonly TItem[],
  solution: TItem,
  optionCount: number,
  sources: DistractorSources<TItem>,
): string[] {
  if (optionCount < 2 || optionCount > items.length) {
    throw new RangeError(
      `optionCount ${String(optionCount)} does not fit ${String(items.length)} items`,
    );
  }
  const others = pickDistractors(rng, items, solution, optionCount - 1, sources);
  return shuffle(rng, [solution.id, ...others]);
}

interface Placement {
  readonly index: number;
  readonly mode: AnswerMode;
}

function toQuestion<TItem extends QuizItem, TPrompt>(
  sources: QuestionSources<TItem, TPrompt>,
  rng: Rng,
  item: TItem,
  { index, mode }: Placement,
): Question<TPrompt> {
  const options =
    mode.kind === "choice"
      ? choiceOptions(rng, sources.items, item, mode.optionCount, sources)
      : null;
  const prompt = sources.prompt(item, rng);
  return { index, itemId: item.id, level: item.level, mode, prompt, options };
}

/** Builds one question for a chosen item (learn mode). The options come from the whole quiz. */
export function buildQuestion<TItem extends QuizItem, TPrompt>(
  sources: QuestionSources<TItem, TPrompt>,
  { itemId, mode, include }: QuestionRequest,
  rng: Rng,
): Question<TPrompt> {
  const item = sources.items.find((candidate) => candidate.id === itemId);
  if (!item) throw new RangeError(`unknown item ${itemId}`);
  // The closest look-alike is always among the options, so the wanted one goes first.
  const similar = (id: string) => [
    ...(include === undefined ? [] : [include]),
    ...(sources.similar?.(id) ?? []),
  ];
  return toQuestion({ ...sources, similar }, rng, item, { index: 0, mode });
}

/**
 * Builds the questions of a duel or session: fixed mix (largest remainder, shortfall moves to the
 * nearest level), no item twice, answer mode per level, shuffled order. Wrong options prefer
 * `similar` items, then the same `group`. Same seed → same questions.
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
  return shuffle(rng, picked).map((item, index) =>
    toQuestion(input, rng, item, { index, mode: config.answerModes[item.level] }),
  );
}
