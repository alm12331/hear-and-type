// hear-and-type: the logic behind "listen and type" language exercises.
// No dependencies and no DOM, so it works with any UI and in any runtime.

const LETTER = /[\p{L}\p{N}]/u;
const MARKS = /\p{M}/gu;

/**
 * The form in which characters are compared: lower case, without accents,
 * so "É" and "e" match.
 * @param {string} text
 */
export function fold(text) {
  return text.normalize("NFD").replace(MARKS, "").toLowerCase();
}

/**
 * Splits a line into words for comparison. Punctuation is dropped, and an
 * apostrophe inside a word does not split it ("don't" becomes "dont").
 * @param {string} text
 * @returns {string[]}
 */
export function words(text) {
  return fold(text)
    .replace(/['’ʼ]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/**
 * @typedef {{ expected: string | null, typed: string | null,
 *             status: "correct" | "wrong" | "missing" | "extra" }} WordResult
 */

/**
 * Checks a whole typed sentence against what was said and shows, word by word,
 * what the learner's ear missed.
 *
 * Words are aligned with edit distance, so one missing word does not make
 * every word after it count as wrong.
 *
 * @param {string} expected what was said
 * @param {string} typed what the learner typed
 * @returns {{ correct: boolean, accuracy: number, words: WordResult[] }}
 */
export function check(expected, typed) {
  const a = words(expected);
  const b = words(typed);

  // cost[i][j]: fewest changes that turn the first i words into the first j
  const cost = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
      );
    }
  }

  /** @type {WordResult[]} */
  const result = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    const same = i > 0 && j > 0 && a[i - 1] === b[j - 1];
    if (i > 0 && j > 0 && cost[i][j] === cost[i - 1][j - 1] + (same ? 0 : 1)) {
      result.unshift({ expected: a[--i], typed: b[--j], status: same ? "correct" : "wrong" });
    } else if (i > 0 && cost[i][j] === cost[i - 1][j] + 1) {
      result.unshift({ expected: a[--i], typed: null, status: "missing" });
    } else {
      result.unshift({ expected: null, typed: b[--j], status: "extra" });
    }
  }

  const right = result.filter((w) => w.status === "correct").length;
  return {
    correct: right === result.length && a.length > 0,
    accuracy: result.length ? right / result.length : 0,
    words: result,
  };
}

/**
 * One line the learner fills in letter by letter. Spaces and punctuation are
 * given; only letters and digits are typed.
 */
export class Line {
  /** @param {string} text what was said */
  constructor(text) {
    this.text = text.normalize("NFC");
    /** @type {{ char: string, isLetter: boolean }[]} */
    this.slots = [...this.text].map((char) => ({ char, isLetter: LETTER.test(char) }));
    this.answer = this.slots.filter((s) => s.isLetter).map((s) => s.char);
    /** @type {{ char: string, hinted: boolean }[]} */
    this.typed = [];
  }

  /** True once every letter has been filled in, right or wrong. */
  get isComplete() {
    return this.answer.length > 0 && this.typed.length === this.answer.length;
  }

  /** True once every letter is filled in and matches. */
  get isCorrect() {
    return this.isComplete && this.typed.every((t, i) => fold(t.char) === fold(this.answer[i]));
  }

  /** How many letters were given as hints. */
  get hints() {
    return this.typed.filter((t) => t.hinted).length;
  }

  /**
   * Adds typed text. Anything that is not a letter or digit is ignored, so
   * learners may type spaces and punctuation or leave them out.
   * @param {string} input
   */
  type(input) {
    for (const char of input.normalize("NFC")) {
      if (this.isComplete) break;
      if (LETTER.test(char)) this.typed.push({ char, hinted: false });
    }
    return this;
  }

  /** Removes the last letter. */
  backspace() {
    this.typed.pop();
    return this;
  }

  /** Fixes the first wrong letter, or fills in the next one. */
  hint() {
    const wrong = this.typed.findIndex((t, i) => fold(t.char) !== fold(this.answer[i]));
    const at = wrong === -1 ? this.typed.length : wrong;
    if (at < this.answer.length) this.typed[at] = { char: this.answer[at], hinted: true };
    return this;
  }

  /**
   * What to draw: one entry per character of the line.
   * `typed` is null for an empty slot and for given characters.
   */
  view() {
    let n = 0;
    return this.slots.map(({ char, isLetter }) => {
      if (!isLetter) return { given: char, typed: null, correct: null, hinted: false, current: false };
      const at = n++;
      const t = this.typed[at];
      return {
        given: null,
        typed: t?.char ?? null,
        correct: t ? fold(t.char) === fold(this.answer[at]) : null,
        hinted: t?.hinted ?? false,
        current: at === this.typed.length,
      };
    });
  }
}
