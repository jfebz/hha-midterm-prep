import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  GraduationCap,
  Headphones,
  Heart,
  Home,
  Moon,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Volume2,
  X,
} from "lucide-react";
import {
  answer,
  chapters,
  createSession,
  finish,
  fresh,
  key,
  load,
  mistakes,
  questions,
  statsFor,
  summarize,
  type Mode,
  type Question,
  type State,
} from "./engine";
import "./style.css";
import { ChapterPerformance, ProgressSummary } from "./components";
function App() {
  const [state, setState] = useState<State>(() => {
    try {
      return load(localStorage.getItem(key));
    } catch {
      return fresh();
    }
  });
  const [view, setView] = useState(
    location.hash === "#session"
      ? "session"
      : location.hash === "#results"
        ? "results"
        : "home",
  );
  const [panel, setPanel] = useState<
    "chapters" | "mock" | "settings" | "mistakes" | null
  >(null);
  const [examCount, setExamCount] = useState(25);
  const [immediate, setImmediate] = useState(false);
  const [review, setReview] = useState(false);
  const [reset, setReset] = useState(false);
  const [error, setError] = useState("");
  const navigationTime = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const s = state.session;
  const q = s ? questions.find((q) => q.id === s.ids[s.index]) : undefined;
  const missed = mistakes(state);
  const speech = typeof window.speechSynthesis !== "undefined";
  function stop() {
    if (speech) window.speechSynthesis.cancel();
  }
  function go(next: string) {
    stop();
    location.hash = next === "home" ? "" : next;
    setView(next);
  }
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      setError("");
    } catch {
      setError(
        "Your browser could not save progress. Keep this page open to continue.",
      );
    }
  }, [state]);
  useEffect(() => {
    document.documentElement.dataset.theme = state.prefs.dark
      ? "dark"
      : "light";
    document.documentElement.classList.toggle("large", state.prefs.large);
  }, [state.prefs]);
  useEffect(() => {
    const f = () => {
      stop();
      setView(
        location.hash === "#session"
          ? "session"
          : location.hash === "#results"
            ? "results"
            : "home",
      );
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    stop();
    if (view === "session") heading.current?.focus();
    return stop;
  }, [s?.index, view]);
  function start(
    mode: Mode,
    pool: Question[],
    count = pool.length,
    feedback = mode !== "Mock Midterm",
  ) {
    if (!pool.length) return;
    stop();
    setState((st) => ({
      ...st,
      session: createSession(mode, pool, count, feedback),
    }));
    setPanel(null);
    setReview(false);
    go("session");
  }
  function speak(text: string) {
    if (!speech) return;
    try {
      stop();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = state.prefs.speed;
      window.speechSynthesis.speak(u);
    } catch {
      setError("Read aloud is unavailable in this browser.");
    }
  }
  function next() {
    if (!s || Date.now() - navigationTime.current < 350) return;
    navigationTime.current = Date.now();
    stop();
    if (s.index === s.ids.length - 1) {
      setState(finish);
      setReview(false);
      go("results");
    } else
      setState((st) => ({
        ...st,
        session: st.session
          ? { ...st.session, index: st.session.index + 1 }
          : null,
      }));
  }
  function back() {
    stop();
    setState((st) => ({
      ...st,
      session: st.session
        ? { ...st.session, index: Math.max(0, st.session.index - 1) }
        : null,
    }));
  }
  const answered = !!(s && q && Object.hasOwn(s.answers, q.id));
  const selected = s && q ? s.answers[q.id] : undefined;
  const feedback = !!(answered && s?.immediate);
  const result = s ? summarize(s) : null;

  return (
    <>
      <header className="topbar">
        <button
          className="brand"
          onClick={() => go("home")}
          aria-label="HHA Midterm Prep home"
        >
          <span className="brand-icon">
            <BookOpen size={22} />
          </span>
          <span>
            HHA <b>Midterm Prep</b>
          </span>
        </button>
        <nav aria-label="Main navigation">
          <button
            className={view === "home" ? "nav-active" : ""}
            onClick={() => go("home")}
          >
            <Home size={17} />
            <span>My learning</span>
          </button>
          <button
            aria-label="Study settings"
            onClick={() => setPanel("settings")}
          >
            <Settings size={20} />
          </button>
          <button
            aria-label={state.prefs.dark ? "Use light mode" : "Use dark mode"}
            onClick={() =>
              setState((st) => ({
                ...st,
                prefs: { ...st.prefs, dark: !st.prefs.dark },
              }))
            }
          >
            {state.prefs.dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </nav>
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <main>
        {view === "home" && (
          <>
            <section className="welcome">
              <div className="eyebrow">
                <span className="dot" /> YOUR NEXT CHAPTER STARTS HERE
              </div>
              <h1>
                A little practice.
                <br />
                <em>A lot more confidence.</em>
              </h1>
              <p>
                Your calm corner to prepare for your HHA midterm.
                <br className="desktop" /> One question, one small win at a
                time.
              </p>
              <div className="tags">
                <span>
                  <BookOpen size={15} /> Chapters 1–7
                </span>
                <span>
                  <ShieldCheck size={15} /> Saved on this device
                </span>
              </div>
              <div className="welcome-art" aria-hidden="true">
                <div className="orbit o1" />
                <div className="orbit o2" />
                <div className="art-card">
                  <GraduationCap size={66} />
                  <span>YOU’VE GOT THIS</span>
                  <div className="art-lines">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <div className="float-check">
                  <Check size={27} />
                </div>
                <div className="float-star">✦</div>
              </div>
            </section>
            <ProgressSummary state={state} />
            {s && !s.finished && (
              <button className="resume" onClick={() => go("session")}>
                <Play size={20} />
                <span>
                  <strong>Continue studying</strong>
                  <small>
                    {s.mode} · Question {s.index + 1} of {s.ids.length}
                  </small>
                </span>
                <ArrowRight size={20} />
              </button>
            )}
            <section className="study">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">MAKE TODAY COUNT</div>
                  <h2>How would you like to study?</h2>
                </div>
                <span className="subtle">A pace that works for you.</span>
              </div>
              <div className="mode-grid">
                <button
                  className="mode rapid"
                  onClick={() =>
                    start(
                      "Rapid Review",
                      questions.filter((q) => q.rapidReview),
                    )
                  }
                >
                  <div className="mode-top">
                    <span className="mode-icon">
                      <Sparkles size={25} />
                    </span>
                    <span className="badge">RECOMMENDED</span>
                  </div>
                  <h3>Rapid Review</h3>
                  <p>
                    A focused refresh of the essentials. <br />
                    The perfect place to begin.
                  </p>
                  <div className="mode-bottom">
                    <span>
                      35 questions <i>·</i> All 7 chapters
                    </span>
                    <span className="round-arrow">
                      <ArrowRight size={20} />
                    </span>
                  </div>
                </button>
                <button className="mode" onClick={() => setPanel("chapters")}>
                  <div className="mode-top">
                    <span className="mode-icon mint">
                      <BookOpen size={25} />
                    </span>
                    <span className="subtle">01 — 07</span>
                  </div>
                  <h3>Study by Chapter</h3>
                  <p>
                    Take it one topic at a time. <br />
                    Build confidence chapter by chapter.
                  </p>
                  <div className="mode-bottom">
                    <span>
                      7 chapters <i>·</i> Your choice
                    </span>
                    <ArrowRight size={22} />
                  </div>
                </button>
                <button className="mode" onClick={() => setPanel("mock")}>
                  <div className="mode-top">
                    <span className="mode-icon lavender">
                      <GraduationCap size={25} />
                    </span>
                  </div>
                  <h3>Mock Midterm</h3>
                  <p>
                    Put your knowledge into practice <br />
                    with a balanced practice exam.
                  </p>
                  <div className="mode-bottom">
                    <span>25, 50 or 100 questions</span>
                    <ArrowRight size={22} />
                  </div>
                </button>
                <button
                  className="mode compact"
                  onClick={() => {
                    if (missed.length) start("Review Mistakes", missed);
                    else setPanel("mistakes");
                  }}
                >
                  <span className="mode-icon peach">
                    <RotateCcw size={24} />
                  </span>
                  <div>
                    <h3>
                      Review Mistakes{" "}
                      <span className="count">{missed.length}</span>
                    </h3>
                    <p>
                      {missed.length
                        ? "Turn tricky questions into strengths."
                        : "A little practice makes it click."}
                    </p>
                  </div>
                  <ArrowRight size={22} />
                </button>
                <button
                  className="mode compact full"
                  onClick={() => start("Full Practice", questions)}
                >
                  <span className="mode-icon blue">
                    <Target size={25} />
                  </span>
                  <div>
                    <h3>Full Practice</h3>
                    <p>All 136 questions. Pick up anytime.</p>
                  </div>
                  <ArrowRight size={22} />
                </button>
              </div>
            </section>
            <aside className="encouragement">
              <Heart size={19} />
              <p>You don’t have to know it all today. Just keep showing up.</p>
            </aside>
            {state.history.length > 0 && (
              <section className="history">
                <h2>Recent practice</h2>
                {state.history.slice(0, 3).map((h) => (
                  <div className="history-entry" key={h.id}>
                    <span>
                      {h.mode}
                      <small>
                        {new Date(h.started).toLocaleDateString()} ·{" "}
                        {h.ids.length} questions
                      </small>
                    </span>
                    <strong>{summarize(h).score}%</strong>
                  </div>
                ))}
              </section>
            )}
          </>
        )}
        {view === "session" && s && q && !s.finished && (
          <div className="quiz">
            <div className="quiz-nav">
              <button onClick={() => go("home")}>
                <X size={19} /> Pause & exit
              </button>
              <span>{s.mode}</span>
              <button disabled={s.index === 0} onClick={back}>
                <ArrowLeft size={19} /> Previous
              </button>
            </div>
            <div className="quiz-progress">
              <span>
                Question {s.index + 1} of {s.ids.length}
              </span>
              <span>{Object.keys(s.answers).length} completed</span>
            </div>
            <progress
              aria-label="Session progress"
              value={Object.keys(s.answers).length}
              max={s.ids.length}
            />
            <section className="question-card" key={q.id}>
              <div className="eyebrow">
                CHAPTER {q.chapter}{" "}
                <span className="chapter-topic">/ {q.topic}</span>
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {q.question}
              </h1>
              {speech && (
                <details className="speech">
                  <summary>
                    <Volume2 size={18} /> Listen & read aloud
                  </summary>
                  <div className="speech-buttons">
                    <button onClick={() => speak(q.question)}>
                      Read / repeat question
                    </button>
                    <button
                      onClick={() =>
                        speak(
                          s.orders[q.id]
                            .map(
                              (id, i) =>
                                `${String.fromCharCode(65 + i)}. ${q.options.find((o) => o.id === id)?.text}`,
                            )
                            .join(". "),
                        )
                      }
                    >
                      Read choices
                    </button>
                    {feedback && (
                      <button onClick={() => speak(q.explanation)}>
                        Read explanation
                      </button>
                    )}
                    <button onClick={stop}>Stop speech</button>
                    <label>
                      Speed{" "}
                      <select
                        value={state.prefs.speed}
                        onChange={(e) =>
                          setState((st) => ({
                            ...st,
                            prefs: {
                              ...st.prefs,
                              speed: Number(e.target.value),
                            },
                          }))
                        }
                      >
                        <option value="0.7">Slower</option>
                        <option value="0.85">Comfortable</option>
                        <option value="1">Normal</option>
                        <option value="1.15">Faster</option>
                      </select>
                    </label>
                  </div>
                </details>
              )}
              <div className="answers">
                {s.orders[q.id].map((id, i) => {
                  const o = q.options.find((o) => o.id === id)!;
                  const correct = feedback && id === q.correctOptionId;
                  const wrong = feedback && id === selected && !correct;
                  return (
                    <button
                      style={{ animationDelay: `${i * 40}ms` }}
                      className={`answer ${correct ? "correct" : ""} ${wrong ? "wrong" : ""} ${answered && !feedback && id === selected ? "selected" : ""}`}
                      key={id}
                      disabled={answered}
                      onClick={() => setState((st) => answer(st, id))}
                    >
                      <span className="letter">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span>{o.text}</span>
                      {correct ? (
                        <Check aria-label="Correct answer" size={23} />
                      ) : wrong ? (
                        <X aria-label="Your answer was incorrect" size={23} />
                      ) : selected === id ? (
                        <Check aria-label="Selected answer" size={23} />
                      ) : null}
                    </button>
                  );
                })}
              </div>
              {answered && (
                <div
                  role="status"
                  className={`feedback ${feedback && selected !== q.correctOptionId ? "gentle" : ""}`}
                >
                  <strong>
                    {feedback
                      ? selected === q.correctOptionId
                        ? "✓ Well done!"
                        : selected === null
                          ? "Let’s learn this one."
                          : "A chance to learn."
                      : selected === null
                        ? "Question skipped."
                        : "Answer saved."}
                  </strong>
                  {feedback ? (
                    <>
                      <p>
                        {selected !== q.correctOptionId && (
                          <>
                            Correct answer:{" "}
                            <b>
                              {
                                q.options.find(
                                  (o) => o.id === q.correctOptionId,
                                )?.text
                              }
                            </b>
                            <br />
                          </>
                        )}
                        {q.explanation}
                      </p>
                      <small>Workbook page {q.sourcePage}</small>
                    </>
                  ) : (
                    <p>
                      {s.immediate
                        ? ""
                        : "Answers and explanations will appear after you finish the exam."}
                    </p>
                  )}
                </div>
              )}
              <div className="question-actions">
                <button
                  disabled={answered}
                  onClick={() => {
                    setState((st) => answer(st, null));
                  }}
                >
                  Skip question
                </button>
                <button className="primary" disabled={!answered} onClick={next}>
                  {s.index === s.ids.length - 1 ? "See my results" : "Continue"}
                  <ArrowRight size={19} />
                </button>
              </div>
            </section>
            <p className="save-note">
              <ShieldCheck size={15} /> Your place is saved automatically.
            </p>
          </div>
        )}
        {(view === "results" || (view === "session" && s?.finished)) &&
          s &&
          result && (
            <section className="results">
              <div className="eyebrow">PRACTICE COMPLETE</div>
              <h1>Every step is progress.</h1>
              <p>Take a breath. Here’s how you did.</p>
              <div className="result-card">
                <div
                  className="score"
                  style={
                    { "--score": `${result.score}%` } as React.CSSProperties
                  }
                >
                  <strong>{result.score}%</strong>
                  <span>practice score</span>
                </div>
                <h2>
                  {result.score >= 80
                    ? "Beautiful work. Keep it going."
                    : "You’re building your knowledge."}
                </h2>
                <p>
                  {result.correct} correct out of {s.ids.length} total
                  questions.
                  <br />
                  Skipped questions stay in the total and earn no points.
                </p>
                <div className="result-stats">
                  <span>
                    <b>{result.correct}</b>Correct
                  </span>
                  <span>
                    <b>{result.incorrect}</b>Incorrect
                  </span>
                  <span>
                    <b>{result.skipped}</b>Skipped
                  </span>
                  <span>
                    <b>
                      {Math.max(
                        1,
                        Math.round(
                          ((s.finished || Date.now()) - s.started) / 60000,
                        ),
                      )}
                      m
                    </b>
                    Elapsed
                  </span>
                </div>
                <ChapterPerformance session={s} />
                <p className="practice-hint">
                  {chapters
                    .filter((c) => {
                      const ids = s.ids.filter(
                        (id) =>
                          questions.find((q) => q.id === id)?.chapter === c.id,
                      );
                      return (
                        ids.length &&
                        ids.filter(
                          (id) =>
                            s.answers[id] ===
                            questions.find((q) => q.id === id)?.correctOptionId,
                        ).length /
                          ids.length <
                          0.8
                      );
                    })
                    .map((c) => `Chapter ${c.id}`)
                    .join(", ") || "All chapters in this session"}
                  :{" "}
                  {result.score === 100
                    ? "keep practicing to strengthen recall."
                    : "revisit any topics below 80%."}
                </p>
                <div className="result-actions">
                  <button
                    className="primary"
                    onClick={() =>
                      start(
                        "Review Mistakes",
                        questions.filter(
                          (q) =>
                            s.ids.includes(q.id) &&
                            s.answers[q.id] !== q.correctOptionId,
                        ),
                      )
                    }
                    disabled={result.correct === s.ids.length}
                  >
                    Retry missed questions <ArrowRight size={18} />
                  </button>
                  <button onClick={() => setReview(!review)}>
                    {review ? "Hide" : "Review"} incorrect & skipped answers
                  </button>
                  <button
                    onClick={() =>
                      start(
                        s.mode,
                        questions.filter((q) => s.ids.includes(q.id)),
                        s.ids.length,
                        s.immediate,
                      )
                    }
                  >
                    Retake this session
                  </button>
                  <button
                    onClick={() => {
                      setPanel("chapters");
                      go("home");
                    }}
                  >
                    Start a new session
                  </button>
                  <button onClick={() => go("home")}>Return home</button>
                </div>
              </div>
              {review &&
                s.ids
                  .filter(
                    (id) =>
                      s.answers[id] !==
                      questions.find((q) => q.id === id)?.correctOptionId,
                  )
                  .map((id) => {
                    const item = questions.find((q) => q.id === id)!;
                    return (
                      <article className="review-card" key={id}>
                        <div className="eyebrow">
                          CHAPTER {item.chapter} · WORKBOOK PAGE{" "}
                          {item.sourcePage}
                        </div>
                        <h3>{item.question}</h3>
                        <p>
                          Your answer:{" "}
                          {item.options.find((o) => o.id === s.answers[id])
                            ?.text || "Skipped"}
                        </p>
                        <p>
                          <strong>
                            Correct answer:{" "}
                            {
                              item.options.find(
                                (o) => o.id === item.correctOptionId,
                              )?.text
                            }
                          </strong>
                        </p>
                        <p>{item.explanation}</p>
                      </article>
                    );
                  })}
              <p className="save-note">
                Practice scores do not guarantee a result on the actual midterm.
              </p>
            </section>
          )}
        {view !== "home" && (!s || (view === "results" && !s.finished)) && (
          <section className="empty">
            <BookOpen size={40} />
            <h1>Ready when you are.</h1>
            <p>Choose a study mode to begin.</p>
            <button className="primary" onClick={() => go("home")}>
              Go to my learning
            </button>
          </section>
        )}
      </main>
      <footer>
        <span>
          <BookOpen size={16} /> HHA Midterm Prep{" "}
          <span className="footer-divider">/</span> Chapters 1–7
        </span>
        <p>Independent practice · Your progress stays on this browser</p>
        <small>
          Based on Providing Home Care, Seventh Edition. Original practice
          questions; not an official exam or answer key.
        </small>
      </footer>
      {panel && (
        <div className="modal-backdrop" onClick={() => setPanel(null)}>
          <dialog
            open
            aria-modal="true"
            aria-labelledby="panel-title"
            ref={(el) => {
              if (el && !el.dataset.ready) {
                el.dataset.ready = "true";
                el.focus();
              }
            }}
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setPanel(null);
                return;
              }
              if (e.key === "Tab") {
                const items = e.currentTarget.querySelectorAll<HTMLElement>(
                  'button,select,input,[tabindex="0"]',
                );
                const first = items[0],
                  last = items[items.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                  e.preventDefault();
                  last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                  e.preventDefault();
                  first.focus();
                }
              }
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              aria-label="Close dialog"
              onClick={() => setPanel(null)}
            >
              <X size={23} />
            </button>
            {panel === "chapters" && (
              <>
                <div className="eyebrow">ONE TOPIC AT A TIME</div>
                <h2 id="panel-title">Choose your chapter</h2>
                <p>Focus on what you need today.</p>
                {chapters.map((c) => {
                  const pool = questions.filter((q) => q.chapter === c.id);
                  const st = statsFor(state, pool);
                  return (
                    <button
                      className="chapter-button"
                      key={c.id}
                      onClick={() => start("Chapter Practice", pool)}
                    >
                      <span className="chapter-number">{c.id}</span>
                      <span>
                        <strong>{c.title}</strong>
                        <small>
                          {c.questionCount} questions ·{" "}
                          {Math.round((st.answered / c.questionCount) * 100)}%
                          complete · {st.accuracy}% accuracy
                        </small>
                      </span>
                      <ChevronRight size={20} />
                    </button>
                  );
                })}
              </>
            )}
            {panel === "mistakes" && (
              <>
                <div className="eyebrow">ROOM TO GROW</div>
                <h2 id="panel-title">A fresh slate.</h2>
                <p>
                  No mistakes to review right now. Questions you miss will
                  appear here until you answer them correctly in two separate
                  practice sessions.
                </p>
                <button
                  className="primary wide"
                  onClick={() =>
                    start(
                      "Rapid Review",
                      questions.filter((q) => q.rapidReview),
                    )
                  }
                >
                  Start Rapid Review <ArrowRight size={19} />
                </button>
              </>
            )}
            {panel === "mock" && (
              <>
                <div className="eyebrow">A LITTLE EXAM-DAY PRACTICE</div>
                <h2 id="panel-title">Make it your midterm</h2>
                <p>
                  A balanced mix from all seven chapters. No timer pressure.
                </p>
                <label className="field">
                  How many questions?
                  <select
                    value={examCount}
                    onChange={(e) => setExamCount(Number(e.target.value))}
                  >
                    <option value="25">25 questions</option>
                    <option value="50">50 questions</option>
                    <option value="100">100 questions</option>
                  </select>
                </label>
                <label className="check-field">
                  <input
                    type="checkbox"
                    checked={immediate}
                    onChange={(e) => setImmediate(e.target.checked)}
                  />
                  <span>
                    Show feedback after each answer
                    <small>
                      Off by default. Review answers when you finish.
                    </small>
                  </span>
                </label>
                <button
                  className="primary wide"
                  onClick={() =>
                    start("Mock Midterm", questions, examCount, immediate)
                  }
                >
                  Start mock midterm <ArrowRight size={19} />
                </button>
              </>
            )}
            {panel === "settings" && (
              <>
                <div className="eyebrow">MAKE YOURSELF COMFORTABLE</div>
                <h2 id="panel-title">Study settings</h2>
                <label className="check-field">
                  <input
                    type="checkbox"
                    checked={state.prefs.large}
                    onChange={(e) =>
                      setState((st) => ({
                        ...st,
                        prefs: { ...st.prefs, large: e.target.checked },
                      }))
                    }
                  />{" "}
                  Larger text
                </label>
                <label className="check-field">
                  <input
                    type="checkbox"
                    checked={state.prefs.dark}
                    onChange={(e) =>
                      setState((st) => ({
                        ...st,
                        prefs: { ...st.prefs, dark: e.target.checked },
                      }))
                    }
                  />{" "}
                  Dark mode
                </label>
                <div className="settings-note">
                  <Headphones size={22} />
                  <p>
                    Read-aloud controls are available on each question when
                    supported by your browser.
                  </p>
                </div>
                <p>
                  A question is mastered after two correct answers in separate
                  practice sessions. An incorrect answer resets that streak.
                </p>
                <p>
                  Progress is saved only in this browser. Clearing browser data
                  removes it. Elapsed session time includes pauses.
                </p>
                {reset ? (
                  <div className="reset-confirm" role="alert">
                    <strong>Reset all study progress?</strong>
                    <p>
                      This clears answers, sessions and preferences from this
                      browser.
                    </p>
                    <button
                      className="danger"
                      onClick={() => {
                        setState(fresh());
                        setReset(false);
                        setPanel(null);
                        go("home");
                      }}
                    >
                      Yes, reset everything
                    </button>
                    <button onClick={() => setReset(false)}>
                      Keep my progress
                    </button>
                  </div>
                ) : (
                  <button className="reset-link" onClick={() => setReset(true)}>
                    Reset study progress
                  </button>
                )}
              </>
            )}
          </dialog>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
