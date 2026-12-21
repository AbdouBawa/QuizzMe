// Tiny quote-aware shell splitter used by the Bash guard. It is a heuristic, not a shell parser.

/**
 * @typedef {object} Segment
 * @property {string} text Segment text with every quoted string replaced by "".
 * @property {string[]} quoted The contents of the quoted strings (for wrappers like `bash -c "..."`).
 * @property {string[]} words Shell words: quotes removed, adjacent parts joined (`--no-"verify"` -> `--no-verify`).
 * @property {string[]} redirects Targets of output redirects (`> file`, `>> file`, `&> file`).
 */

/**
 * @typedef {object} ParseState
 * @property {Segment[]} segments
 * @property {string} text
 * @property {string[]} quoted
 * @property {string[]} words
 * @property {string[]} redirects
 * @property {string} word
 * @property {boolean} inWord
 * @property {"none" | "out" | "in"} redirect What the next word is: a word, an output target or an input source.
 * @property {string | null} quote
 * @property {string} current Content of the open quoted string.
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

/** @param {ParseState} s */
function endWord(s) {
  if (!s.inWord) return;
  if (s.redirect === "out") s.redirects.push(s.word);
  else if (s.redirect === "none") s.words.push(s.word);
  s.redirect = "none";
  s.word = "";
  s.inWord = false;
}

/** @param {ParseState} s */
function flush(s) {
  endWord(s);
  if (s.text.trim() !== "") {
    s.segments.push({ text: s.text, quoted: s.quoted, words: s.words, redirects: s.redirects });
  }
  s.text = "";
  s.quoted = [];
  s.words = [];
  s.redirects = [];
  s.redirect = "none";
}

/**
 * Starts a redirect operator at `command[i]` (`>` or `<`). A pending fd prefix (`2`, `&`) is dropped.
 * @param {ParseState} s
 * @param {string} command
 * @param {number} i
 * @returns {number} Index of the last character of the operator.
 */
function redirect(s, command, i) {
  if (s.inWord && /^(\d*|&)$/.test(s.word)) {
    s.word = "";
    s.inWord = false;
  } else endWord(s);
  const out = command.charAt(i) === ">";
  let j = i + 1;
  while (/[<>|]/.test(command.charAt(j))) j++;
  if (out && command.charAt(j) === "&") {
    // `>&2` duplicates a descriptor: no file is written.
    j++;
    while (/[\d-]/.test(command.charAt(j))) j++;
    s.text += command.slice(i, j);
    return j - 1;
  }
  s.redirect = out ? "out" : "in";
  s.text += command.slice(i, j);
  return j - 1;
}

/**
 * @param {ParseState} s
 * @param {string} command
 * @param {number} i
 * @returns {number} Index of the last consumed character.
 */
function quotedChar(s, command, i) {
  const ch = command.charAt(i);
  if (ch === "\\" && s.quote === '"') {
    s.current += command.charAt(i + 1);
    s.word += command.charAt(i + 1);
    return i + 1;
  }
  if (ch === s.quote) {
    s.quoted.push(s.current);
    s.text += '""';
    s.quote = null;
    s.current = "";
    return i;
  }
  s.current += ch;
  s.word += ch;
  return i;
}

/**
 * @param {ParseState} s
 * @param {string} command
 * @param {number} i
 * @returns {number} Index of the last consumed character.
 */
function plainChar(s, command, i) {
  const ch = command.charAt(i);
  if (ch === "\\") {
    const next = command.charAt(i + 1);
    s.text += ch + next;
    if (next === "\n") endWord(s);
    else {
      s.word += next;
      s.inWord = true;
    }
    return i + 1;
  }
  if (ch === "'" || ch === '"') {
    s.quote = ch;
    s.inWord = true;
  } else if (isSeparator(command, i)) flush(s);
  else if (ch === ">" || ch === "<") return redirect(s, command, i);
  else if (ch === " " || ch === "\t") {
    endWord(s);
    s.text += ch;
  } else {
    s.text += ch;
    s.word += ch;
    s.inWord = true;
  }
  return i;
}

/**
 * Splits a command line into simple commands (separated by && || ; | & newline, $( ) and backticks).
 * @param {string} command
 * @returns {Segment[]}
 */
export function splitSegments(command) {
  /** @type {ParseState} */
  const s = {
    segments: [],
    text: "",
    quoted: [],
    words: [],
    redirects: [],
    word: "",
    inWord: false,
    redirect: "none",
    quote: null,
    current: "",
  };
  for (let i = 0; i < command.length; i++) {
    i = s.quote === null ? plainChar(s, command, i) : quotedChar(s, command, i);
  }
  if (s.quote !== null) s.quoted.push(s.current);
  flush(s);
  return s.segments;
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
