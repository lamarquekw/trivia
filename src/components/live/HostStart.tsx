"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getQuiz, poolSize, QUESTION_SECONDS, quizLength, TIMER_CHOICES } from "@/lib/quizzes";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/store";
import { hostKeyFor } from "@/lib/live-client";

// Questions this device has already hosted, so new games draw fresh ones first.
const SEEN_KEY = "trivia-live:seen";
const readSeen = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

export function HostStart({ quizId }: { quizId: string }) {
  const lang = useLang();
  const router = useRouter();
  const quiz = getQuiz(quizId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState<number>(QUESTION_SECONDS);
  const [useTeams, setUseTeams] = useState(false);
  const [teams, setTeams] = useState<string[]>(() =>
    lang === "ar" ? ["الفريق الأحمر", "الفريق الأزرق"] : ["Red team", "Blue team"],
  );
  const teamList = teams.map((x) => x.trim()).filter(Boolean);
  const teamsOk =
    !useTeams || (teamList.length >= 2 && new Set(teamList.map((x) => x.toLowerCase())).size === teamList.length);

  if (!quiz) return <p className="mx-auto max-w-3xl px-4 py-12 text-muted">{t("notFound", lang)}</p>;

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const seen = readSeen();
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId, seen, seconds, teams: useTeams ? teamList : [] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      localStorage.setItem(hostKeyFor(data.pin), data.hostKey);
      // Most recent last; keep the list bounded.
      const next = [...seen.filter((id) => !data.questionIds.includes(id)), ...data.questionIds].slice(-300);
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
      router.push(`/host/game/${data.pin}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-brand hover:bg-brand-mist">
        <span className="inline-block rtl:rotate-180">←</span> {t("home", lang)}
      </Link>
      <div className="card mt-3 animate-rise p-6 sm:p-8">
        <p className="text-5xl" aria-hidden>
          🎮
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold text-brand-navy">{quiz.name[lang]}</h1>
        <p className="mt-2 text-muted">{quiz.blurb[lang]}</p>
        <p className="mt-5 rounded-2xl bg-brand-mist p-4 leading-7">🎲 
          {t("drawInfo", lang)
            .replace("{n}", String(quizLength(quiz)))
            .replace("{pool}", String(poolSize(quiz)))}
        </p>
        <p className="mt-3 rounded-2xl bg-sun-bg p-4 leading-7">⚡ {t("speedRule", lang)}</p>

        <fieldset className="mt-6">
          <legend className="font-semibold text-brand-navy">⏱️ {t("timePerQuestion", lang)}</legend>
          <div className="mt-2 flex flex-wrap gap-2" data-testid="timer-choice">
            {TIMER_CHOICES.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={seconds === n}
                onClick={() => setSeconds(n)}
                className={`chip px-5 py-2 text-base ${seconds === n ? "bg-brand text-white" : "bg-brand-mist text-brand-navy"}`}
              >
                <span dir="ltr">{n}s</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="font-semibold text-brand-navy">👥 {t("playMode", lang)}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={useTeams === v}
                onClick={() => setUseTeams(v)}
                className={`chip px-5 py-2 text-base ${useTeams === v ? "bg-brand text-white" : "bg-brand-mist text-brand-navy"}`}
              >
                {t(v ? "inTeams" : "solo", lang)}
              </button>
            ))}
          </div>
          {useTeams && (
            <div className="mt-3 rounded-2xl bg-brand-mist p-4">
              <p className="text-sm leading-6 text-muted">{t("teamRule", lang)}</p>
              <ul className="mt-3 space-y-2">
                {teams.map((name, i) => (
                  <li key={i} className="flex gap-2">
                    <input
                      value={name}
                      maxLength={20}
                      aria-label={`${t("teamNames", lang)} ${i + 1}`}
                      onChange={(e) => setTeams(teams.map((x, j) => (j === i ? e.target.value : x)))}
                      className="field flex-1 bg-white"
                    />
                    {teams.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setTeams(teams.filter((_, j) => j !== i))}
                        className="btn-soft px-3"
                        aria-label={t("removeTeam", lang)}
                      >
                        ✕
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {teams.length < 4 && (
                <button type="button" onClick={() => setTeams([...teams, ""])} className="btn-soft mt-2 px-4 py-2 text-sm">
                  + {t("addTeam", lang)}
                </button>
              )}
            </div>
          )}
        </fieldset>
        <button
          type="button"
          onClick={create}
          disabled={busy || !teamsOk}
          className="btn-primary mt-6 w-full px-8 py-3.5 text-lg sm:w-auto"
        >
          {busy ? t("creating", lang) : t("startHosting", lang)}
        </button>
        {error && <p className="mt-3 rounded-2xl bg-bad-bg px-4 py-2.5 text-bad">{error}</p>}
      </div>
    </div>
  );
}
