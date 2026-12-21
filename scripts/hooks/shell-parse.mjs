// Tiny quote-aware shell splitter used by the Bash guard. It is a heuristic, not a shell parser.

/**
 * @typedef {object} Segment
 * @property {string} text Segment text with every quoted string replaced by "".
 * @property {string[]} quoted The contents of the quoted strings (for wrappers like `bash -c "..."`).
 */

/**
 * Removes heredoc bodies so that text written into a file is not mistaken for a command.
 * @param {string} command
 */
export function stripHeredocs(command) {
  return command.replace(
    /(<<-?\s*(['"]?)(\w+)\2[^\n]*\n)[\s\S]*?\n[ \t]*\3[ \t]*(?=\n|$)/g,
    /** @param {string} _match @param {string} head */ (_match, head) => head,
  );
}

/**
 * Splits a command line into simple commands (separated by && || ; | & newline, $( ) and backticks).
 * @param {string} command
 * @returns {Segment[]}
 */
export function splitSegments(command) {
  /** @type {Segment[]} */
  const segments = [];
  let text = "";
  /** @type {string[]} */
  let quoted = [];
  /** @type {string | null} */
  let quote = null;
  let current = "";
  const flush = () => {
    if (text.trim() !== "") segments.push({ text, quoted });
    text = "";
    quoted = [];
  };
  for (let i = 0; i < command.length; i++) {
    const ch = command.charAt(i);
    if (quote !== null) {
      if (ch === "\\" && quote === '"') {
        current += command.charAt(i + 1);
        i++;
      } else if (ch === quote) {
        quoted.push(current);
        text += '""';
        quote = null;
        current = "";
      } else current += ch;
      continue;
    }
    if (ch === "\\") {
      text += ch + command.charAt(i + 1);
      i++;
    } else if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (isSeparator(command, i)) {
      flush();
    } else text += ch;
  }
  if (quote !== null) quoted.push(current);
  flush();
  return segments;
}

/**
 * @param {string} command
 * @param {number} i
 */
function isSeparator(command, i) {
  const ch = command.charAt(i);
  if (ch === "&") {
    const prev = command.charAt(i - 1);
    return !(prev === ">" || prev === "<" || command.charAt(i + 1) === ">");
  }
  return ch === ";" || ch === "|" || ch === "\n" || ch === "`" || ch === "(" || ch === ")";
}

/** @param {string} text */
export const tokens = (text) => text.trim().split(/\s+/).filter(Boolean);
