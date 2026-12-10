"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { t } from "@/lib/i18n";
import { loadOpenTdb, useOpenTdb } from "@/lib/opentdb";
import { currentStreak, dailyIds, DAILY_SIZE, startDaily, useDaily, useLang, useStreak, useToday } from "@/lib/store";
import { ShareButton } from "./ShareButton";

/** Today's 5 questions, the same for everyone, with a streak kept in this browser. */
export function DailyCard() {
  const lang = useLang();
  const router = useRouter();
  const daily = useDaily();
  const streakState = useStreak();
  const date = useToday();
  const answers = date && daily?.date === date ? daily.answers : {};
  const ids = date ? dailyIds(date) : [];
  const done = ids.length > 0 && ids.every((id) => id in answers);
  const answered = ids.filter((id) => id in answers).length;
  const correct = Object.values(answers).filter(Boolean).length;
  const streak = currentStreak(streakState, date);

  return (
    <div
      className="card flex flex-wrap items-center gap-4 bg-gradient-to-br from-white to-brand-mist p-5"
      data-testid="daily"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-brand text-3xl text-white shadow-soft" aria-hidden>
        📅
      </span>
      <div className="min-w-48 flex-1">
        <h3 className="font-display text-xl font-bold text-brand-navy">{t("dailyTitle", lang)}</h3>
        <p className="text-sm leading-6 text-muted">
          {done
            ? t("dailyDone", lang).replace("{c}", String(correct)).replace("{n}", String(DAILY_SIZE))
            : t("dailyBlurb", lang)}
        </p>
      </div>
      {streak > 0 && (
        <span className="rounded-full bg-sun px-4 py-1.5 font-bold text-brand-navy tabular-nums" data-testid="streak">
          🔥 {streak} {t("streak", lang)}
        </span>
      )}
      {done ? (
        <ShareButton
          text={t("shareDaily", lang)
            .replace("{date}", date ?? "")
            .replace("{c}", String(correct))
            .replace("{n}", String(DAILY_SIZE))
            .replace("{streak}", String(streak))}
        />
      ) : (
        <button
          type="button"
          className="btn-primary px-6 py-3"
          onClick={() => router.push(`/questions/${startDaily().first}`)}
        >
          {answered > 0 ? `${t("dailyContinue", lang)} (${answered}/${DAILY_SIZE})` : t("dailyStart", lang)}
        </button>
      )}
    </div>
  );
}

/** Extra English geography questions from Open Trivia DB, kept in this browser. */
export function OpenTdbPanel() {
  const lang = useLang();
  const remote = useOpenTdb();

  // First visit: fetch a set once storage has been read and turned out empty.
  useEffect(() => {
    if (remote.status === "idle") loadOpenTdb();
  }, [remote.status]);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-brand-line" data-testid="opentdb">
      <span className="chip bg-[#e6f4ea] text-[#2f7a3e]">🌍 {t("moreQuestions", lang)}</span>
      <span className="flex-1 text-muted" aria-live="polite">
        {remote.status === "loading"
          ? t("moreLoading", lang)
          : remote.questions.length
            ? t("moreLoaded", lang).replace("{n}", String(remote.questions.length))
            : remote.error}
        {remote.error && remote.questions.length > 0 && <span className="ms-2 text-bad">({remote.error})</span>}
      </span>
      {remote.status !== "loading" && (
        <button type="button" onClick={() => loadOpenTdb({ replace: true })} className="btn-soft px-4 py-1.5 text-sm">
          ↻ {remote.status === "error" ? t("moreRetry", lang) : t("moreNew", lang)}
        </button>
      )}
    </div>
  );
}
