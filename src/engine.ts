import bank from "./question-bank.json";
export const questions = bank.questions;
export const chapters = bank.chapters;
export type Question = (typeof questions)[number];
export type Mode =
  | "Rapid Review"
  | "Chapter Practice"
  | "Mock Midterm"
  | "Review Mistakes"
  | "Full Practice";
export interface Stat {
  attempts: number;
  correct: number;
  incorrect: number;
  streak: number;
  skipped: number;
  latest: string;
}
export interface Session {
  id: string;
  mode: Mode;
  ids: string[];
  orders: Record<string, string[]>;
  answers: Record<string, string | null>;
  index: number;
  immediate: boolean;
  started: number;
  finished?: number;
}
export interface State {
  version: 1;
  stats: Record<string, Stat>;
  session: Session | null;
  history: Session[];
  prefs: { dark: boolean; large: boolean; speed: number };
}
export const fresh = (): State => ({
  version: 1,
  stats: {},
  session: null,
  history: [],
  prefs: { dark: false, large: false, speed: 0.85 },
});
export const key = "hha-midterm-prep-v1";
export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function createSession(
  mode: Mode,
  pool: Question[],
  count = pool.length,
  immediate = mode !== "Mock Midterm",
): Session {
  const selected =
    mode === "Mock Midterm"
      ? (() => {
          const first = chapters
            .map((c) => shuffle(pool.filter((q) => q.chapter === c.id))[0])
            .filter(Boolean);
          return shuffle([
            ...first,
            ...shuffle(pool.filter((q) => !first.includes(q))).slice(
              0,
              count - first.length,
            ),
          ]);
        })()
      : shuffle(pool).slice(0, count);
  return {
    id: crypto.randomUUID(),
    mode,
    ids: selected.map((q) => q.id),
    orders: Object.fromEntries(
      selected.map((q) => [q.id, shuffle(q.options.map((o) => o.id))]),
    ),
    answers: {},
    index: 0,
    immediate,
    started: Date.now(),
  };
}
export function answer(state: State, option: string | null): State {
  const s = state.session;
  if (!s || s.finished) return state;
  const id = s.ids[s.index];
  if (Object.hasOwn(s.answers, id)) return state;
  const q = questions.find((q) => q.id === id);
  if (!q || (option !== null && !q.options.some((o) => o.id === option)))
    return state;
  const old = state.stats[id] || {
    attempts: 0,
    correct: 0,
    incorrect: 0,
    streak: 0,
    skipped: 0,
    latest: "",
  };
  const correct = option === q.correctOptionId;
  const stat: Stat =
    option === null
      ? { ...old, skipped: old.skipped + 1, latest: new Date().toISOString() }
      : {
          ...old,
          attempts: old.attempts + 1,
          correct: old.correct + Number(correct),
          incorrect: old.incorrect + Number(!correct),
          streak: correct ? old.streak + 1 : 0,
          latest: new Date().toISOString(),
        };
  return {
    ...state,
    stats: { ...state.stats, [id]: stat },
    session: { ...s, answers: { ...s.answers, [id]: option } },
  };
}
export function summarize(s: Session) {
  const correct = s.ids.filter(
    (id) =>
      s.answers[id] === questions.find((q) => q.id === id)?.correctOptionId,
  ).length;
  const skipped = s.ids.filter((id) => !s.answers[id]).length;
  return {
    correct,
    skipped,
    incorrect: s.ids.length - correct - skipped,
    score: Math.round((correct / s.ids.length) * 100),
  };
}
export function statsFor(state: State, pool = questions) {
  const entries = pool.map((q) => state.stats[q.id]).filter(Boolean);
  const attempts = entries.reduce((n, s) => n + s.attempts, 0);
  return {
    answered: entries.filter((s) => s.attempts > 0).length,
    mastered: entries.filter((s) => s.streak >= 2).length,
    accuracy: attempts
      ? Math.round(
          (entries.reduce((n, s) => n + s.correct, 0) / attempts) * 100,
        )
      : 0,
    attempts,
  };
}
export function mistakes(state: State) {
  return questions.filter(
    (q) => state.stats[q.id]?.incorrect > 0 && state.stats[q.id].streak < 2,
  );
}
export function finish(state: State): State {
  if (!state.session || state.session.finished) return state;
  const session = { ...state.session, finished: Date.now() };
  return {
    ...state,
    session,
    history: [session, ...state.history].slice(0, 100),
  };
}
export function load(raw: string | null): State {
  try {
    if (!raw) return fresh();
    const s = JSON.parse(raw);
    if (s.version !== 1 || !s.stats || !Array.isArray(s.history) || !s.prefs)
      return fresh();
    for (const [id, st] of Object.entries(s.stats)) {
      const t = st as Stat;
      if (
        !questions.some((q) => q.id === id) ||
        !["attempts", "correct", "incorrect", "streak", "skipped"].every(
          (k) =>
            Number.isInteger(t[k as keyof Stat]) &&
            Number(t[k as keyof Stat]) >= 0,
        ) ||
        t.attempts !== t.correct + t.incorrect ||
        t.streak > t.correct
      )
        return fresh();
    }
    const valid = (v: Session) =>
      v &&
      typeof v.id === "string" &&
      [
        "Rapid Review",
        "Chapter Practice",
        "Mock Midterm",
        "Review Mistakes",
        "Full Practice",
      ].includes(v.mode) &&
      Array.isArray(v.ids) &&
      v.ids.length > 0 &&
      new Set(v.ids).size === v.ids.length &&
      Number.isInteger(v.index) &&
      v.index >= 0 &&
      v.index < v.ids.length &&
      typeof v.immediate === "boolean" &&
      Number.isFinite(v.started) &&
      (!v.finished || Number.isFinite(v.finished)) &&
      v.answers &&
      v.orders &&
      v.ids.every((id) => {
        const q = questions.find((q) => q.id === id);
        return (
          q &&
          Array.isArray(v.orders[id]) &&
          v.orders[id].length === 4 &&
          new Set(v.orders[id]).size === 4 &&
          v.orders[id].every((o) => q.options.some((x) => x.id === o)) &&
          (!Object.hasOwn(v.answers, id) ||
            v.answers[id] === null ||
            q.options.some((o) => o.id === v.answers[id]))
        );
      });
    if ((s.session && !valid(s.session)) || !s.history.every(valid))
      return fresh();
    return {
      ...s,
      prefs: {
        dark: !!s.prefs.dark,
        large: !!s.prefs.large,
        speed: [0.7, 0.85, 1, 1.15].includes(s.prefs.speed)
          ? s.prefs.speed
          : 0.85,
      },
    };
  } catch {
    return fresh();
  }
}
