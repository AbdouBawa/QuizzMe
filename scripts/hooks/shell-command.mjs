// Helpers that read one simple command (the words of a segment) for the Bash guard.

/** Prefix commands that run the rest of the line as a command (`sudo rm x`, `env A=1 git ...`). */
export const WRAPPERS = new Set([
  "env",
  "sudo",
  "xargs",
  "time",
  "nohup",
  "command",
  "exec",
  "nice",
  "eval",
]);
/** Shells whose quoted argument is a command line of its own (`bash -c "..."`). */
export const SHELLS = new Set(["bash", "sh", "zsh", "dash", "eval", "su"]);
const ASSIGNMENT = /^[A-Za-z_]\w*=/;
const SEARCH = new Set(["grep", "egrep", "fgrep", "rg", "ag", "ack"]);
const PRINT = new Set(["echo", "printf"]);
/** git options that take the next word as their value. */
const GIT_GLOBAL_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace"]);
const MESSAGE_SUBCOMMANDS = new Set(["commit", "tag", "merge", "notes", "stash", "revert"]);
/** git commit short options that take a value (`-m msg`, `-F file`, `-C commit`, ...). */
export const VALUE_SHORT = "mFCct";
/** A short option cluster up to its first value option (`-am`, `-Fm` -> `-F`). */
const VALUE_CLUSTER = new RegExp(`^-[a-zA-Z]*?[${VALUE_SHORT}]`);
/** Commands that run text from their input or arguments as shell code. */
const RUNS_TEXT = new Set([...SHELLS, "xargs", "source", ".", "eval"]);

/**
 * Does any segment of the command line run text as shell code (`echo "..." | sh`)?
 * @param {string[][]} segmentWords
 */
export const feedsShell = (segmentWords) =>
  segmentWords.some(
    (words) => RUNS_TEXT.has(words[0] ?? "") || RUNS_TEXT.has(words[commandStart(words)] ?? ""),
  );

/**
 * Index of the real command word: skips `A=1` assignments and wrapper commands with their options.
 * @param {string[]} words
 * @returns {number}
 */
export function commandStart(words) {
  let i = 0;
  for (;;) {
    while (i < words.length && ASSIGNMENT.test(words[i] ?? "")) i++;
    if (!WRAPPERS.has(words[i] ?? "")) return i;
    i++;
    while (i < words.length && (words[i] ?? "").startsWith("-")) i++;
  }
}

/**
 * The git subcommand and its index (`git -C dir commit` -> commit), or null for other commands.
 * @param {string[]} cmd Words starting at the command word.
 * @returns {{ name: string, at: number } | null}
 */
export function gitSubcommand(cmd) {
  if (cmd[0] !== "git") return null;
  for (let i = 1; i < cmd.length; i++) {
    const word = cmd[i] ?? "";
    if (GIT_GLOBAL_VALUE.has(word)) i++;
    else if (!word.startsWith("-")) return { name: word, at: i };
  }
  return null;
}

/**
 * Words of a git commit/tag/merge that are message text (`-m "..."`, `--message=...`, `-am "..."`).
 * @param {string[]} cmd
 * @param {number} from Index after the subcommand.
 * @returns {Set<number>}
 */
function messageWords(cmd, from) {
  /** @type {Set<number>} */
  const skip = new Set();
  for (let i = from; i < cmd.length; i++) {
    const word = cmd[i] ?? "";
    if (word === "--message" || word === "--grep") skip.add(++i);
    else if (/^--(message|grep)=/.test(word)) skip.add(i);
    else if (/^-[a-zA-Z]/.test(word)) {
      // In a short cluster the first value option takes the rest of the word or the next word.
      const value = VALUE_CLUSTER.exec(word);
      if (value === null) continue;
      const at = value[0].length - 1;
      const attached = at < word.length - 1;
      if (word.charAt(at) === "m") skip.add(attached ? i : i + 1);
      if (!attached) i++;
    }
  }
  return skip;
}

/**
 * Indices of words that are only text, not commands or options: commit messages, search patterns
 * of grep/rg and the arguments of echo/printf without a redirect. When the command line feeds a
 * shell (`echo "..." | sh`), nothing is plain text.
 * @param {string[]} words All words of the segment.
 * @param {number} redirectCount Number of output redirects of the segment.
 * @param {boolean} shellInput The command line contains a shell, `xargs`, `eval` or `source`.
 * @returns {Set<number>}
 */
export function textWords(words, redirectCount, shellInput) {
  if (shellInput) return new Set();
  const start = commandStart(words);
  const head = words[start] ?? "";
  const rest = () => new Set(words.map((_w, i) => i).filter((i) => i > start));
  if (SEARCH.has(head) || (PRINT.has(head) && redirectCount === 0)) return rest();
  const cmd = words.slice(start);
  const sub = gitSubcommand(cmd);
  if (sub === null) return new Set();
  if (sub.name === "grep") return rest();
  if (!MESSAGE_SUBCOMMANDS.has(sub.name) && sub.name !== "log") return new Set();
  return new Set([...messageWords(cmd, sub.at + 1)].map((i) => i + start));
}
