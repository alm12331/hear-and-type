import assert from "node:assert/strict";
import { test } from "node:test";
import { check, Line, words } from "../src/index.js";

const statuses = (r) => r.words.map((w) => w.status);

test("case, punctuation and accents don't matter", () => {
  assert.equal(check("Don't go, José!", "dont go jose").correct, true);
  assert.deepEqual(words("It’s  a café."), ["its", "a", "cafe"]);
});

test("a missing word doesn't spoil the words after it", () => {
  const r = check("may I have a sandwich please", "may I have sandwich please");
  assert.deepEqual(statuses(r), ["correct", "correct", "correct", "missing", "correct", "correct"]);
  assert.equal(r.correct, false);
  assert.equal(r.accuracy, 5 / 6);
});

test("reports misheard and extra words", () => {
  const r = check("he stepped on my foot", "he stepped on my food");
  assert.deepEqual(r.words.at(-1), { expected: "foot", typed: "food", status: "wrong" });
  assert.deepEqual(statuses(check("come in", "come in now")), ["correct", "correct", "extra"]);
});

test("empty input is never correct", () => {
  assert.equal(check("hello", "").correct, false);
  assert.equal(check("", "").correct, false);
  assert.equal(check("", "").accuracy, 0);
});

test("a line is filled in letter by letter", () => {
  const line = new Line("I'm in.").type("im i");
  assert.equal(line.isComplete, false);
  assert.deepEqual(line.view().filter((s) => s.given).map((s) => s.given), ["'", " ", "."]);
  line.type("n extra");
  assert.equal(line.isCorrect, true);
  assert.equal(line.typed.length, 4);
});

test("a complete line can still be wrong, and hints fix the first mistake", () => {
  const line = new Line("cat").type("cut");
  assert.equal(line.isComplete, true);
  assert.equal(line.isCorrect, false);
  assert.equal(line.hint().isCorrect, true);
  assert.equal(line.hints, 1);
  assert.equal(line.hint().hints, 1);
});

test("backspace on an empty line is harmless", () => {
  const line = new Line("hi").backspace();
  assert.equal(line.type("hi").backspace().typed.length, 1);
});

test("works for other languages", () => {
  assert.equal(check("مرحبا، كيف حالك؟", "مرحبا كيف حالك").correct, true);
  assert.equal(new Line("¿Qué tal?").type("que tal").isCorrect, true);
});
