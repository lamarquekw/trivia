"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCategory } from "@/lib/questions";
import { difficultyLabel, t, typeLabel } from "@/lib/i18n";
import { arrange } from "@/lib/shuffle";
import { POINTS_MULTIPLIER } from "@/lib/quizzes";
import { useAllQuestions, useOpenTdb } from "@/lib/opentdb";
import {
  currentStreak,
  PRACTICE_SECONDS,
  randomUnanswered,
  recordDaily,
  recordResult,
  setTimerMode,
  startSession,
  useDaily,
  useLang,
  useResults,
  useSession,
  useStreak,
  useTimerMode,
  useToday,
} from "@/lib/store";
import { categoryStyle, difficultyStyle } from "@/lib/category-style";
import { ScoreTracker } from "./ScoreTracker";
import { ShareButton } from "./ShareButton";

const LIMIT_MS = PRACTICE_SECONDS * 1000;
/** Speed points with the timer on: 1000 for an instant answer, down to 200 at the buzzer. */
const speedPoints = (elapsed: number) => Math.round(1000 - 800 * Math.min(1, Math.max(0, elapsed / LIMIT_MS)));

export function QuestionDetail({ id }: { id: string }) {
  const lang = useLang();
  const results = useResults();
  const session = useSession();
  const timerOn = useTimerMode();
  const daily = useDaily();
  const streak = useStreak();
  const date = useToday();
  const router = useRouter();
  const all = useAllQuestions();
  const remote = useOpenTdb();
  const q = all.find((x) => x.id === id);
  const [allSeen, setAllSeen] = useState(false);
  const [choice, setChoice] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [earned, setEarned] = useState<number | null>(null);

  const pos = session && q ? session.ids.indexOf(q.id) : -1;
  const inSession = pos >= 0;
  const dailyDate = inSession ? session?.daily : undefined;
  const timing = Boolean(q) && timerOn && !submitted;

  // Practice timer: counts up while the question is open; at the buzzer the question counts as wrong.
  useEffect(() => {
    if (!timing) return;
    const start = Date.now();
    const tick = setInterval(() => {
      const e = Date.now() - start;
      setElapsed(e);
      if (e >= LIMIT_MS) {
        clearInterval(tick);
        setSubmitted(true);
        setTimedOut(true);
        setEarned(0);
        recordResult(id, -1, false, 0);
        if (dailyDate) recordDaily(dailyDate, id, false);
      }
    }, 200);
    return () => clearInterval(tick);
  }, [timing, id, dailyDate]);

  if (!q) {
    // Downloaded and AI questions live in this browser only; wait until storage has been read.
    const local = id.startsWith("otdb-") || id.startsWith("ai-");
    // `date` is null until the page is running in the browser.
    if (local && (date === null || (id.startsWith("otdb-") && remote.status === "loading"))) {
      return <p className="mx-auto max-w-3xl px-4 py-12 text-muted">{t("loading", lang)}</p>;
    }
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-muted">{t(local ? "questionGone" : "notFound", lang)}</p>
        <Link href="/#questions" className="mt-4 inline-block text-brand underline">
          {t("back", lang)}
        </Link>
      </div>
    );
  }

  const allIds = all.map((x) => x.id);
  const index = all.indexOf(q);
  // Options are shuffled per session, so the right answer isn't always first.
  const { options, answer } = arrange(q, session?.seed ?? "practice");
  const isCorrect = submitted && choice === answer && !timedOut;
  const previous = results[q.id];
  const lastInSession = inSession && pos === session!.ids.length - 1;
  const sessionCorrect = inSession
    ? dailyDate
      ? Object.values(daily?.date === dailyDate ? daily.answers : {}).filter(Boolean).length
      : session!.ids.filter((sid) => results[sid]?.correct).length
    : 0;
  const sessionPoints = inSession ? session!.ids.reduce((n, sid) => n + (results[sid]?.points ?? 0), 0) : 0;
  const secondsLeft = Math.max(0, Math.ceil((LIMIT_MS - elapsed) / 1000));

  const submit = () => {
    if (choice === null) return;
    const correct = choice === answer;
    const points = timerOn ? (correct ? Math.round(speedPoints(elapsed) * POINTS_MULTIPLIER[q.difficulty]) : 0) : undefined;
    setSubmitted(true);
    setEarned(points ?? null);
    recordResult(q.id, choice, correct, points);
    if (dailyDate) recordDaily(dailyDate, q.id, correct);
  };

  const goNext = () => {
    if (inSession && !lastInSession) return router.push(`/questions/${session!.ids[pos + 1]}`);
    const nextId = randomUnanswered(allIds, q.id);
    if (nextId) router.push(`/questions/${nextId}`);
    else setAllSeen(true);
  };

  const newSession = () => {
    const s = startSession(allIds);
    router.push(`/questions/${s.ids[0]}`);
  };

  const cs = categoryStyle[q.category];
  const progressPct = inSession ? ((pos + (submitted ? 1 : 0)) / session!.ids.length) * 100 : 0;
  const total = inSession ? session!.ids.length : 0;
  const shareText = dailyDate
    ? t("shareDaily", lang)
        .replace("{date}", dailyDate)
        .replace("{c}", String(sessionCorrect))
        .replace("{n}", String(total))
        .replace("{streak}", String(currentStreak(streak, date)))
    : t("shareSession", lang).replace("{c}", String(sessionCorrect)).replace("{n}", String(total));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/#questions" className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-brand hover:bg-brand-mist">
        <span className="inline-block rtl:rotate-180">←</span> {t("back", lang)}
      </Link>

      <div className="mt-3 grid gap-6 md:grid-cols-[1fr_300px]">
        <article className="card animate-rise p-5 sm:p-8">
          {inSession && (
            <div className="mb-5">
              <div className="flex justify-between text-xs font-semibold text-muted">
                <span>{dailyDate ? `📅 ${t("dailyTitle", lang)}` : t("sessionLabel", lang)}</span>
                <span className="tabular-nums">
                  {pos + 1} / {total}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-mist">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-bright to-brand transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${cs.tint} ${cs.text} py-1`}>
              <span aria-hidden>{cs.icon}</span> {getCategory(q.category).name[lang]}
            </span>
            <span className={`chip ${difficultyStyle[q.difficulty]} py-1`}>{difficultyLabel[q.difficulty][lang]}</span>
            <span className="chip bg-brand-mist py-1 text-muted">{typeLabel[q.type][lang]}</span>
            <label className="ms-auto flex cursor-pointer items-center gap-2 text-sm font-medium text-muted" title={t("timerHint", lang)}>
              <input
                type="checkbox"
                checked={timerOn}
                disabled={submitted}
                onChange={(e) => setTimerMode(e.target.checked)}
                className="size-4 accent-[var(--color-brand)]"
                data-testid="timer-toggle"
              />
              ⏱️ {t("timerMode", lang)}
            </label>
          </div>
          {!inSession && (
            <p className="mt-2 text-xs text-muted tabular-nums">
              {t("questionLabel", lang)} {index + 1} / {all.length}
            </p>
          )}
          {q.source === "opentdb" && lang === "ar" && (
            <p className="mt-2 inline-block rounded-full bg-sun-bg px-3 py-1 text-xs text-[#9a5b00]">{t("englishOnly", lang)}</p>
          )}

          <h1
            className="mt-5 font-display text-2xl font-semibold leading-10 text-brand-navy sm:text-[1.75rem]"
            dir={q.source === "opentdb" ? "ltr" : undefined}
          >
            {q.question[lang]}
          </h1>

          {timing && (
            <div className="mt-4" data-testid="practice-timer">
              <div className="flex justify-between text-xs font-semibold text-muted">
                <span>⏱️ {t("timerMode", lang)}</span>
                <span className={`tabular-nums ${secondsLeft <= 5 ? "text-bad" : ""}`} dir="ltr">
                  {secondsLeft}s
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-mist">
                <div
                  className={`h-full rounded-full transition-[width] duration-200 ${secondsLeft <= 5 ? "bg-bad" : "bg-brand-bright"}`}
                  style={{ width: `${Math.max(0, 100 - (elapsed / LIMIT_MS) * 100)}%` }}
                />
              </div>
            </div>
          )}

          <fieldset className="mt-6 grid gap-3" disabled={submitted} dir={q.source === "opentdb" ? "ltr" : undefined}>
            <legend className="sr-only">{q.question[lang]}</legend>
            {options.map((opt, i) => {
              const picked = choice === i;
              let style = picked
                ? "bg-brand-mist ring-2 ring-brand-bright"
                : "bg-white ring-1 ring-brand-line hover:ring-brand-bright/60 hover:bg-brand-mist/50";
              let badge = picked ? "bg-brand text-white" : "bg-brand-mist text-brand";
              if (submitted && i === answer) {
                style = "bg-ok-bg ring-2 ring-ok";
                badge = "bg-ok text-white";
              } else if (submitted && picked) {
                style = "bg-bad-bg ring-2 ring-bad";
                badge = "bg-bad text-white";
              } else if (submitted) style = "bg-white ring-1 ring-brand-line opacity-60";
              return (
                <label
                  key={i}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3.5 transition ${style} ${submitted ? "cursor-default" : "active:scale-[0.99]"}`}
                >
                  <input type="radio" name="answer" className="sr-only" checked={picked} onChange={() => setChoice(i)} />
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl font-bold transition ${badge}`}>
                    {submitted && i === answer ? "✓" : submitted && picked ? "✗" : "ABCD"[i]}
                  </span>
                  <span className="flex-1 font-medium">{opt[lang]}</span>
                </label>
              );
            })}
          </fieldset>

          {!submitted ? (
            <button type="button" onClick={submit} disabled={choice === null} className="btn-primary mt-6 px-8 py-3 text-base">
              {t("submit", lang)}
            </button>
          ) : (
            <div className="mt-6 animate-rise" role="status">
              <div className={`flex items-start gap-3 rounded-2xl p-4 ${isCorrect ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"}`}>
                <span className="animate-pop text-3xl" aria-hidden>
                  {isCorrect ? "🎉" : timedOut ? "⏰" : "💡"}
                </span>
                <div className="flex-1">
                  <p className="text-lg font-bold">
                    {isCorrect ? t("wellDone", lang) : timedOut ? t("timeUp", lang) : t("notQuite", lang)}
                  </p>
                  {!isCorrect && (
                    <p className="mt-0.5 text-ink">
                      {t("correctAnswer", lang)}: <b>{options[answer][lang]}</b>
                    </p>
                  )}
                </div>
                {earned !== null && (
                  <span className="rounded-full bg-sun px-3 py-1 font-bold text-brand-navy tabular-nums" data-testid="earned">
                    +{earned}
                  </span>
                )}
              </div>
              {q.explanation && (
                <div className="mt-3 rounded-2xl bg-brand-mist p-4">
                  <p className="font-semibold text-brand">📘 {t("explanation", lang)}</p>
                  <p className="mt-1 leading-7">{q.explanation[lang]}</p>
                </div>
              )}
              {lastInSession ? (
                <div
                  className="mt-5 animate-pop rounded-3xl bg-gradient-to-br from-brand-navy to-brand p-6 text-center text-white"
                  data-testid="session-done"
                >
                  <p className="text-5xl" aria-hidden>
                    {sessionCorrect / total >= 0.7 ? "🏆" : sessionCorrect / total >= 0.4 ? "👏" : "💪"}
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold">
                    {dailyDate ? t("dailyTitle", lang) : t("sessionDone", lang)}
                  </p>
                  <p className="mt-1 text-white/85">
                    {t("sessionScore", lang).replace("{c}", String(sessionCorrect)).replace("{n}", String(total))}
                  </p>
                  {sessionPoints > 0 && (
                    <p className="mt-1 text-white/85">
                      ⚡ {t("totalPoints", lang)}: <b className="tabular-nums">{sessionPoints}</b>
                    </p>
                  )}
                  {dailyDate && currentStreak(streak, date) > 0 && (
                    <p className="mt-2 inline-block rounded-full bg-sun px-4 py-1 font-bold text-brand-navy">
                      🔥 {currentStreak(streak, date)} {t("streak", lang)}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <ShareButton text={shareText} className="btn bg-white/15 px-6 py-3 text-white ring-1 ring-white/40 hover:bg-white/25" />
                    {dailyDate ? (
                      <Link href="/#questions" className="btn-white px-6 py-3">
                        {t("back", lang)}
                      </Link>
                    ) : (
                      <button type="button" onClick={newSession} className="btn-white px-6 py-3">
                        {t("newSession", lang)}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={goNext} className="btn-primary px-7 py-3">
                    {t("next", lang)} <span className="inline-block rtl:rotate-180">→</span>
                  </button>
                  {allSeen && <p className="text-sm text-muted">{t("allSeen", lang)}</p>}
                </div>
              )}
            </div>
          )}

          {!submitted && previous && (
            <p className={`mt-4 text-sm font-medium ${previous.correct ? "text-ok" : "text-bad"}`}>
              {t("answered", lang)}: {previous.correct ? t("correct", lang) : t("incorrect", lang)}
            </p>
          )}
        </article>

        <aside className="md:sticky md:top-24 md:self-start">
          <ScoreTracker />
        </aside>
      </div>
    </div>
  );
}
