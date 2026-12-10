"use client";

import Link from "next/link";
import { useState } from "react";
import { getQuestion } from "@/lib/questions";
import { arrange } from "@/lib/shuffle";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/store";
import { api, playerKeyFor, useCountdown, useGame, useStored } from "@/lib/live-client";
import { DifficultyBadge, Letter, TeamBoard, TILE, Timer } from "./LiveUI";
import { ShareButton } from "../ShareButton";

export function PlayerGame({ pin }: { pin: string }) {
  const lang = useLang();
  const playerId = useStored(playerKeyFor(pin));
  const { game, error, offset } = useGame(pin, playerId ? { playerId } : null);
  const seconds = useCountdown(game, offset);
  // The choice sent for question N, so the screen locks immediately after tapping.
  const [sent, setSent] = useState<{ q: number; choice: number } | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  if (playerId === undefined) return null;
  if (playerId === null || (game && !game.you)) {
    return (
      <Shell>
        <p className="text-muted">{t(playerId && game ? "removed" : "notInGame", lang)}</p>
        <Link href={`/join?pin=${pin}`} className="btn-primary mt-4">
          {t("joinGame", lang)}
        </Link>
      </Shell>
    );
  }
  if (!game || !game.you) return <Shell><p className="text-muted">{error ?? t("loading", lang)}</p></Shell>;

  const you = game.you;
  const q = game.questionId ? getQuestion(game.questionId) : undefined;
  // Same seeded order as the server and every other screen in this game.
  const options = q ? arrange(q, pin).options : [];
  const lockedChoice = sent?.q === game.qIndex ? sent.choice : null;
  const answered = you.answered || lockedChoice !== null;

  const choose = async (choice: number) => {
    setSent({ q: game.qIndex, choice });
    setSendError(null);
    try {
      await api(pin, { playerId }, { action: "answer", choice });
    } catch (e) {
      setSendError((e as Error).message);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col px-4 py-4">
      <div className="card flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
        <span className="flex items-center gap-2 font-bold text-brand-navy">
          <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-bright to-brand text-white">
            {you.name.slice(0, 1).toUpperCase()}
          </span>
          {you.name}
          {you.team && <span className="rounded-full bg-brand-mist px-2 py-0.5 text-xs font-semibold text-brand">{you.team}</span>}
        </span>
        {game.phase !== "lobby" && game.phase !== "finished" && (
          <span className="font-medium text-muted tabular-nums">
            {game.qIndex + 1} / {game.total}
          </span>
        )}
        <span className="rounded-full bg-sun px-3 py-1 font-bold text-brand-navy tabular-nums">⭐ {you.score}</span>
      </div>
      {error && <p className="mt-2 text-sm text-bad">{t("connection", lang)}</p>}

      {game.phase === "lobby" && (
        <Center>
          <p className="animate-pop text-6xl" aria-hidden>
            🎉
          </p>
          <p className="mt-3 font-display text-3xl font-bold text-brand-navy">{t("youreIn", lang)}</p>
          <p className="mt-1 text-lg font-medium text-brand">{you.name}</p>
          <p className="mt-6 animate-pulse text-muted">⏳ {t("waitHost", lang)}</p>
          <p className="mt-6 max-w-sm rounded-2xl bg-sun-bg p-4 text-sm leading-6 text-ink">⚡ {t("speedRule", lang)}</p>
        </Center>
      )}

      {game.phase === "question" && game.pausedAt && (
        <Center>
          <p className="text-6xl" aria-hidden>⏸️</p>
          <p className="mt-3 font-display text-2xl font-bold text-brand-navy">{t("pausedByHost", lang)}</p>
        </Center>
      )}

      {game.phase === "question" && q && !answered && !game.pausedAt && (
        <div className="mt-4 flex flex-1 flex-col">
          <div className="card flex items-center gap-4 p-4">
            <Timer seconds={seconds} total={game.timeLimitMs / 1000} />
            <div className="flex-1">
              <DifficultyBadge difficulty={q.difficulty} lang={lang} />
              <h1 className="mt-1.5 font-display text-lg font-semibold leading-snug text-brand-navy">{q.question[lang]}</h1>
            </div>
          </div>
          <div className="mt-4 grid flex-1 grid-cols-1 gap-3">
            {options.map((o, i) => (
              <button
                key={i}
                type="button"
                onClick={() => choose(i)}
                disabled={seconds === 0}
                className={`flex min-h-16 items-center gap-3 rounded-2xl px-4 py-3 text-start text-lg font-medium text-white transition active:scale-[0.96] disabled:opacity-50 ${TILE[i].bg}`}
              >
                <Letter i={i} />
                <span className="flex-1">{o[lang]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {game.phase === "question" && q && answered && !game.pausedAt && (
        <Center>
          {lockedChoice !== null && (
            <div className={`flex animate-pop items-center gap-3 rounded-2xl px-5 py-3 text-xl font-medium text-white ${TILE[lockedChoice].bg}`}>
              <Letter i={lockedChoice} />
              {options[lockedChoice][lang]}
            </div>
          )}
          <p className="mt-6 font-display text-2xl font-bold text-brand-navy">🔒 {t("lockedIn", lang)}</p>
          <p className="mt-2 animate-pulse text-muted">{t("waitOthers", lang)}</p>
          {sendError && <p className="mt-3 text-bad">{sendError}</p>}
        </Center>
      )}

      {game.phase === "reveal" && q && (
        <Center>
          {you.last ? (
            <div className={`w-full animate-pop rounded-3xl p-6 text-center ${you.last.correct ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"}`}>
              <p className="text-6xl" aria-hidden>{you.last.correct ? "🎉" : "😅"}</p>
              <p className="mt-2 font-display text-2xl font-bold">
                {you.last.correct ? t("wellDone", lang) : t("notQuite", lang)}
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums">
                +{you.last.points} {t("points", lang)}
              </p>
              {you.last.ms !== null && (
                <p className="mt-1 text-sm text-ink tabular-nums">
                  {t("yourTime", lang)}: <span dir="ltr">{(you.last.ms / 1000).toFixed(1)}s</span>
                </p>
              )}
              {you.last.bonus > 0 && (
                <p className="mt-3 inline-block rounded-full bg-sun px-4 py-1.5 font-bold text-brand-navy">
                  ⚡ {t("speedBonus", lang)} +{you.last.bonus}
                </p>
              )}
            </div>
          ) : (
            <div className="w-full animate-pop rounded-3xl bg-brand-mist p-6 text-center">
              <p className="text-6xl" aria-hidden>⏰</p>
              <p className="mt-2 font-display text-2xl font-bold text-muted">{t("timeUp", lang)}</p>
            </div>
          )}
          {!you.last?.correct && game.answer !== null && (
            <p className="mt-4 text-center">
              {t("correctAnswer", lang)}: <b>{options[game.answer][lang]}</b>
            </p>
          )}
          <p className="card mt-6 px-5 py-3 text-lg">
            {t("place", lang)} <b className="text-brand-dark">{you.rank}</b> / {game.playerCount} ·{" "}
            {t("total", lang)} <b className="tabular-nums">{you.score}</b>
          </p>
          {game.teams.length > 0 && (
            <div className="mt-4 w-full">
              <TeamBoard teams={game.teams} lang={lang} highlight={you.team} />
            </div>
          )}
        </Center>
      )}

      {game.phase === "finished" && (
        <Center>
          <p className="text-6xl" aria-hidden>{you.rank === 1 ? "🏆" : you.rank <= 3 ? "🏅" : "👏"}</p>
          <p className="mt-2 font-display text-3xl font-bold text-brand-navy">{t("gameOver", lang)}</p>
          {game.endedEarly && <p className="mt-2 text-muted">{t("endedEarly", lang)}</p>}
          <p className="mt-6 animate-pop bg-gradient-to-br from-brand-bright to-brand-navy bg-clip-text text-8xl font-bold text-transparent tabular-nums">#{you.rank}</p>
          <p className="mt-2 text-lg">
            {t("total", lang)}: <b className="tabular-nums">{you.score}</b> {t("points", lang)}
          </p>
          {game.teams.length > 0 && (
            <div className="mt-6 w-full">
              <TeamBoard teams={game.teams} lang={lang} highlight={you.team} />
            </div>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ShareButton
              text={t("shareLive", lang).replace("{rank}", String(you.rank)).replace("{score}", String(you.score))}
            />
            <Link href="/" className="btn-primary px-7 py-3">
              {t("home", lang)}
            </Link>
          </div>
        </Center>
      )}
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">{children}</div>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="card mx-auto mt-10 max-w-lg p-8 text-center">{children}</div>;
}
