import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const b = JSON.parse(
  readFileSync(new URL("../src/question-bank.json", import.meta.url)),
);
assert.equal(b.questions.length, 136);
assert.equal(b.questions.filter((q) => q.rapidReview).length, 35);
assert.equal(new Set(b.questions.map((q) => q.id)).size, 136);
assert.equal(b.chapters.length, 7);
for (const c of b.chapters)
  assert.equal(
    b.questions.filter((q) => q.chapter === c.id).length,
    c.questionCount,
  );
for (const q of b.questions) {
  assert.equal(q.options.length, 4);
  assert.equal(new Set(q.options.map((o) => o.id)).size, 4);
  assert.equal(new Set(q.options.map((o) => o.text)).size, 4);
  assert(q.options.some((o) => o.id === q.correctOptionId));
  assert(
    q.question &&
      q.explanation &&
      q.sourcePage &&
      b.chapters.some((c) => c.id === q.chapter),
  );
}
console.log(
  "Validated 136 questions, 35 rapid review, 7 chapters, all options and references.",
);
