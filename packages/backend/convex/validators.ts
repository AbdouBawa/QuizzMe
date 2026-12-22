// Shared argument validators and input checks. Validators cannot express patterns,
// so the string formats are checked by the assert* helpers inside each function.
import { ConvexError, v, type Infer } from "convex/values";

/** 32 random bytes, base64url without padding (generated in the browser). */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
/** Invite code alphabet without look-alikes (no I, L, O, 0, 1). */
export const INVITE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const INVITE_LENGTH = 6;
const INVITE_PATTERN = new RegExp(`^[${INVITE_ALPHABET}]{${String(INVITE_LENGTH)}}$`);
export const MAX_NAME_LENGTH = 24;
export const MAX_ANSWER_LENGTH = 80;

export const tokenValidator = v.string();
export const codeValidator = v.string();

export const answerValidator = v.union(
  v.object({ kind: v.literal("choice"), itemId: v.string() }),
  v.object({ kind: v.literal("text"), text: v.string() }),
);

export const hintValidator = v.union(
  v.object({ kind: v.literal("remove"), removed: v.array(v.string()) }),
  v.object({ kind: v.literal("letter"), letter: v.string() }),
);

/** App languages; decides the language of a hint's first letter. */
export const localeValidator = v.union(v.literal("de"), v.literal("en"), v.literal("ar"));

export const phaseValidator = v.union(
  v.literal("lobby"),
  v.literal("countdown"),
  v.literal("round-open"),
  v.literal("round-closed"),
  v.literal("finished"),
);

export const roundStatusValidator = v.union(
  v.literal("pending"),
  v.literal("open"),
  v.literal("closed"),
);

/** The quizzes that can be played online. */
export const quizIdValidator = v.union(
  v.literal("flags"),
  v.literal("map"),
  v.literal("capitals"),
  v.literal("cities"),
);
export type QuizId = Infer<typeof quizIdValidator>;

const modeValidator = v.union(
  v.object({ kind: v.literal("choice"), optionCount: v.number() }),
  v.object({ kind: v.literal("type") }),
);

export const difficultyValidator = v.union(
  v.literal("easy"),
  v.literal("medium"),
  v.literal("hard"),
);

/** What the players choose for a duel. */
export const choiceValidator = v.object({
  quizId: quizIdValidator,
  difficulty: difficultyValidator,
});
export type DuelChoice = Infer<typeof choiceValidator>;

/** Level mix and answer mode per level, fixed when the duel is created. */
export const settingsValidator = v.object({
  mix: v.object({ easy: v.number(), medium: v.number(), hard: v.number() }),
  answerModes: v.object({ easy: modeValidator, medium: modeValidator, hard: modeValidator }),
});

export const configValidator = v.object({
  roundCount: v.number(),
  roundMs: v.number(),
  countdownMs: v.number(),
  revealMs: v.number(),
});

export function assertToken(token: string): void {
  if (!TOKEN_PATTERN.test(token)) throw new ConvexError("invalid-token");
}

/** Returns the canonical (upper case) invite code or throws. */
export function parseInviteCode(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!INVITE_PATTERN.test(upper)) throw new ConvexError("invalid-code");
  return upper;
}

/** Trimmed display name, 1 to MAX_NAME_LENGTH characters. */
export function parseName(name: string): string {
  const trimmed = name.trim().replaceAll(/\s+/g, " ");
  if (trimmed.length === 0 || trimmed.length > MAX_NAME_LENGTH) {
    throw new ConvexError("invalid-name");
  }
  return trimmed;
}
