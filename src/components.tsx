import {
  chapters,
  questions,
  type Session,
  type State,
  statsFor,
} from "./engine";
import { Target } from "lucide-react";
export function ChapterPerformance({ session }: { session: Session }) {
  return (
    <div className="chapter-results">
      {chapters
        .filter((c) =>
          session.ids.some(
            (id) => questions.find((q) => q.id === id)?.chapter === c.id,
          ),
        )
        .map((c) => {
          const ids = session.ids.filter(
            (id) => questions.find((q) => q.id === id)?.chapter === c.id,
          );
          const correct = ids.filter(
            (id) =>
              session.answers[id] ===
              questions.find((q) => q.id === id)?.correctOptionId,
          ).length;
          return (
            <div key={c.id}>
              <span>
                Chapter {c.id}
                <small>{c.title}</small>
              </span>
              <strong>
                {correct} / {ids.length}
              </strong>
              <progress value={correct} max={ids.length} />
            </div>
          );
        })}
    </div>
  );
}

export function ProgressSummary({ state }: { state: State }) {
  const overall = statsFor(state);
  return (
    <section className="progress-card" aria-label="Overall study progress">
      <div className="progress-title">
        <span className="small-icon">
          <Target size={22} />
        </span>
        <div>
          <h2>Your learning journey</h2>
          <p>
            {overall.answered === 0
              ? "A fresh start. Let’s take the first step."
              : `${136 - overall.answered} questions still to explore. Keep going!`}
          </p>
        </div>
        <strong>
          {Math.round((overall.answered / 136) * 100)}%<small>explored</small>
        </strong>
      </div>
      <progress
        aria-label="Questions explored"
        value={overall.answered}
        max={136}
      />
      <div className="stats">
        <div>
          <strong>
            {overall.answered}
            <small> / 136</small>
          </strong>
          <span>Questions answered</span>
        </div>
        <div>
          <strong>
            {overall.mastered}
            <span className="tiny-check"> ✓</span>
          </strong>
          <span>Questions mastered</span>
        </div>
        <div>
          <strong>
            {overall.accuracy}
            <small>%</small>
          </strong>
          <span>Overall accuracy</span>
        </div>
      </div>
    </section>
  );
}
