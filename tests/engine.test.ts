import { describe, it, expect } from "vitest";
import {
  questions,
  chapters,
  createSession,
  answer,
  finish,
  fresh,
  load,
  statsFor,
  mistakes,
  summarize,
} from "../src/engine";
const setup = () => ({
  ...fresh(),
  session: createSession("Full Practice", [questions[0]]),
});
describe("canonical bank", () => {
  it("has exactly 136 complete questions, 35 rapid review and 7 chapters", () => {
    expect(questions).toHaveLength(136);
    expect(questions.filter((q) => q.rapidReview)).toHaveLength(35);
    expect(new Set(questions.map((q) => q.chapter)).size).toBe(7);
    for (const q of questions) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((o) => o.id)).size).toBe(4);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      expect(q.options.some((o) => o.id === q.correctOptionId)).toBe(true);
      expect(q.explanation).toBeTruthy();
      expect(q.sourcePage).toBeGreaterThan(0);
    }
    for (const c of chapters)
      expect(questions.filter((q) => q.chapter === c.id)).toHaveLength(
        c.questionCount,
      );
  });
  it("shuffling preserves stable correct option IDs", () => {
    for (let i = 0; i < 30; i++) {
      const s = createSession("Full Practice", questions);
      for (const q of questions) {
        expect(new Set(s.orders[q.id]).size).toBe(4);
        expect(s.orders[q.id]).toContain(q.correctOptionId);
      }
    }
  });
  it.each([25, 50, 100])(
    "mock %i samples without replacement across all chapters",
    (n) => {
      const s = createSession("Mock Midterm", questions, n);
      expect(s.ids).toHaveLength(n);
      expect(new Set(s.ids).size).toBe(n);
      expect(
        new Set(s.ids.map((id) => questions.find((q) => q.id === id)!.chapter))
          .size,
      ).toBe(7);
      expect(s.immediate).toBe(false);
    },
  );
});
describe("progress and sessions", () => {
  it("records correct answers once despite duplicate clicks", () => {
    const st = answer(setup(), questions[0].correctOptionId);
    expect(answer(st, questions[0].correctOptionId)).toBe(st);
    expect(statsFor(st).answered).toBe(1);
    expect(statsFor(st).accuracy).toBe(100);
    expect(summarize(st.session!).correct).toBe(1);
  });
  it("collects mistakes, resets streak and clears after two separate correct presentations", () => {
    const q = questions[0];
    let st = answer(
      setup(),
      q.options.find((o) => o.id !== q.correctOptionId)!.id,
    );
    expect(mistakes(st)).toContain(q);
    expect(statsFor(st).accuracy).toBe(0);
    for (let i = 0; i < 2; i++) {
      st = { ...st, session: createSession("Review Mistakes", [q]) };
      st = answer(st, q.correctOptionId);
    }
    expect(mistakes(st)).toHaveLength(0);
    expect(statsFor(st).mastered).toBe(1);
    expect(statsFor(st).answered).toBe(1);
    st = answer(
      { ...st, session: createSession("Full Practice", [q]) },
      q.options.find((o) => o.id !== q.correctOptionId)!.id,
    );
    expect(statsFor(st).mastered).toBe(0);
  });
  it("round-trips answered session, option order and index across refresh", () => {
    const st = answer(setup(), questions[0].correctOptionId);
    expect(load(JSON.stringify(st))).toEqual(st);
    expect(
      answer(load(JSON.stringify(st)), questions[0].correctOptionId),
    ).toEqual(st);
  });
  it("skips count as unanswered with full denominator", () => {
    const st = answer(setup(), null);
    expect(summarize(st.session!)).toEqual({
      correct: 0,
      incorrect: 0,
      skipped: 1,
      score: 0,
    });
    expect(statsFor(st).answered).toBe(0);
    expect(st.stats[questions[0].id].skipped).toBe(1);
  });
  it("chapter accuracy is isolated", () => {
    const st = answer(setup(), questions[0].correctOptionId);
    expect(
      statsFor(
        st,
        questions.filter((q) => q.chapter === 1),
      ).accuracy,
    ).toBe(100);
    expect(
      statsFor(
        st,
        questions.filter((q) => q.chapter === 2),
      ).attempts,
    ).toBe(0);
  });
  it("finishes only once and records history", () => {
    const st = finish(answer(setup(), null));
    expect(finish(st)).toBe(st);
    expect(st.history).toHaveLength(1);
  });
  it("handles missing, malformed, incompatible and invalid saved state", () => {
    for (const raw of [
      null,
      "{",
      '{"version":2}',
      JSON.stringify({ ...fresh(), session: { ids: ["bad"] } }),
      JSON.stringify({ ...fresh(), stats: { bad: { attempts: -1 } } }),
    ])
      expect(load(raw)).toEqual(fresh());
  });
  it("ignores answers on finished sessions and invalid option IDs", () => {
    const st = setup();
    expect(answer(st, "invalid")).toBe(st);
    const done = finish(st);
    expect(answer(done, "A")).toBe(done);
  });
});
