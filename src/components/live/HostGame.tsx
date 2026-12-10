"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GameView } from "@/lib/game-types";
import { getQuestion } from "@/lib/questions";
import { arrange } from "@/lib/shuffle";
import { getQuiz } from "@/lib/quizzes";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/store";
import { api, hostKeyFor, useCountdown, useGame, useOrigin, useStored } from "@/lib/live-client";
import { DifficultyBadge, Leaderboard, Letter, Podium, TeamBoard, TILE, Timer } from "./LiveUI";
import { JoinQr } from "./JoinQr";
import { HostReport } from "./HostReport";

export function HostGame({ pin }: { pin: string }) {
  const lang = useLang();
  const hostKey = useStored(hostKeyFor(pin));
  const origin = useOrigin();
  const { game, error, apply, offset } = useGame(pin, hostKey ? { hostKey } : null);
  const seconds = useCountdown(game, offset);
  const [busy, setBusy] = useState(false);
  const running = Boolean(game && game.isHost && game.phase !== "finished");

  // Warn before closing or leaving the tab while players are still in the game.
  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  if (hostKey === undefined) return null;
  if (hostKey === null || (game && !game.isHost)) {
    return <Notice text={t("hostOnly", lang)} lang={lang} />;
  }
  if (!game) return <Notice text={error ?? t("loading", lang)} lang={lang} />;

  const quiz = getQuiz(game.quizId)!;
  const q = game.questionId ? getQuestion(game.questionId) : undefined;
  // Same seeded order as the server and every other screen in this game.
  const options = q ? arrange(q, pin).options : [];
  const isLast = game.qIndex + 1 >= game.total;

  const act = async (body: object) => {
    setBusy(true);
    try {
      apply(await api<GameView>(pin, { hostKey }, body));
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const next = () => act({ action: "advance", from: game.phase, qIndex: game.qIndex });
  const togglePause = () => act({ action: "pause", paused: !game.pausedAt });
  const skip = () => {
    if (confirm(t("confirmSkip", lang))) act({ action: "skip", qIndex: game.qIndex });
  };
  const kick = (id: string, name: string) => {
    if (confirm(t("confirmKick", lang).replace("{name}", name))) act({ action: "kick", playerId: id });
  };

  const end = () => {
    if (confirm(t("confirmEnd", lang))) act({ action: "end" });
  };

  const nextLabel =
    game.phase === "lobby"
      ? t("start", lang)
      : game.phase === "question"
        ? t("revealNow", lang)
        : isLast
          ? t("finalResults", lang)
          : t("nextQ", lang);

  const button = game.phase !== "finished" && (
    <button
      type="button"
      onClick={next}
      disabled={busy || (game.phase === "lobby" && game.playerCount === 0) || Boolean(game.pausedAt)}
      className="btn-primary px-7 py-3 text-lg"
    >
      {nextLabel} <span className="inline-block rtl:rotate-180" aria-hidden>→</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div>
          <p className="font-display font-bold text-brand-navy">{quiz.name[lang]}</p>
          {game.phase !== "lobby" && game.phase !== "finished" && (
            <p className="text-sm text-muted">
              {t("questionLabel", lang)} {game.qIndex + 1} / {game.total}
            </p>
          )}
        </div>
        <p className="rounded-full bg-brand-mist px-4 py-1.5 text-sm text-muted">
          {t("gamePin", lang)} <b className="ms-1 text-lg tracking-widest text-brand-navy tabular-nums" dir="ltr">{pin}</b>
        </p>
        {error && <p className="text-sm text-bad">{t("connection", lang)}</p>}
        {game.phase !== "finished" && (
          <button
            type="button"
            onClick={end}
            disabled={busy}
            className="btn-danger px-4 py-2 text-sm"
          >
            {t("endGame", lang)}
          </button>
        )}
      </div>

      {game.phase === "lobby" && (
        <section className="mt-6 grid gap-6 md:grid-cols-[1fr_1fr]">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-navy via-brand to-brand-bright p-8 text-center text-white shadow-lift">
            <p className="text-lg font-medium">📱 
              {t("scanToJoin", lang)}
            </p>
            <div className="mt-4">
              <JoinQr url={origin ? `${origin}/join?pin=${pin}` : ""} label={t("scanToJoin", lang)} />
            </div>
            <p className="mt-4 text-sm text-white/75">
              {t("joinAt", lang)} <b dir="ltr">{origin.replace(/^https?:\/\//, "")}/join</b>
            </p>
            <p className="mt-5 text-sm font-medium uppercase tracking-widest text-white/75">{t("gamePin", lang)}</p>
            <p className="mx-auto mt-1 inline-block rounded-2xl bg-white/15 px-5 py-1 font-display text-6xl font-bold tracking-[0.18em] tabular-nums ring-1 ring-white/25 sm:text-7xl" dir="ltr" data-testid="pin">
              {pin}
            </p>
          </div>
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-brand-navy">
                👥 {t("players", lang)}
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-base text-white tabular-nums">{game.playerCount}</span>
              </h2>
              {button}
            </div>
            {game.players.length === 0 ? (
              <p className="mt-10 animate-pulse text-center text-lg text-muted">⏳ {t("waitingPlayers", lang)}</p>
            ) : (
              (game.teamNames.length ? game.teamNames : [undefined]).map((team) => {
                const members = game.players.filter((p) => !team || p.team === team);
                return (
                  <div key={team ?? "all"} className="mt-4">
                    {team && (
                      <h3 className="mb-2 flex items-center gap-2 font-semibold text-brand-navy">
                        👥 {team}
                        <span className="text-sm font-normal text-muted tabular-nums">{members.length}</span>
                      </h3>
                    )}
                    <ul className="flex flex-wrap gap-2">
                      {members.map((p) => (
                        <li key={p.id} className="flex animate-pop items-center gap-1 rounded-full bg-brand-mist py-1.5 ps-4 pe-1.5 font-semibold text-brand-navy">
                          {p.name}
                          <button
                            type="button"
                            onClick={() => kick(p.id, p.name)}
                            disabled={busy}
                            className="flex size-7 items-center justify-center rounded-full text-sm text-muted hover:bg-bad-bg hover:text-bad"
                            aria-label={`${t("kick", lang)} ${p.name}`}
                            title={t("kick", lang)}
                          >
                            ✕
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {(game.phase === "question" || game.phase === "reveal") && q && (
        <section className="mt-6">
          {game.pausedAt && (
            <p className="mb-4 rounded-2xl bg-sun-bg px-5 py-3 text-center text-lg font-bold text-[#9a5b00]" data-testid="paused">
              ⏸️ {t("paused", lang)}
            </p>
          )}
          <div className="card flex items-center gap-5 p-5 sm:gap-6">
            {game.phase === "question" ? (
              <Timer seconds={seconds} total={game.timeLimitMs / 1000} />
            ) : null}
            <div className="flex-1">
              <DifficultyBadge difficulty={q.difficulty} lang={lang} />
              <h1 className="mt-2 font-display text-2xl font-semibold leading-tight text-brand-navy sm:text-4xl">{q.question[lang]}</h1>
            </div>
            <div className="text-center">
              <p className="text-4xl font-bold text-brand-navy tabular-nums">
                {game.answeredCount}/{game.playerCount}
              </p>
              <p className="text-sm text-muted">{t("answers", lang)}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {options.map((o, i) => {
              const dim = game.phase === "reveal" && i !== game.answer;
              const count = game.distribution?.[i] ?? 0;
              return (
                <div
                  key={i}
                  className={`flex min-h-20 items-center gap-3 rounded-2xl p-5 text-xl font-medium text-white transition duration-300 ${TILE[i].bg} ${
                    dim ? "scale-[0.98] opacity-30 grayscale" : ""
                  } ${game.phase === "reveal" && !dim ? "ring-4 ring-ok ring-offset-2" : ""}`}
                >
                  <Letter i={i} />
                  <span className="flex-1">{o[lang]}</span>
                  {game.phase === "reveal" && (
                    <span className="flex items-center gap-2 font-bold tabular-nums">
                      {i === game.answer && <span aria-label={t("correctAnswer", lang)}>✓</span>}
                      {count}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {game.phase === "reveal" && (
            <div className="mt-6 grid gap-6 md:grid-cols-[1fr_360px]">
              <div className="self-start">
                {q.explanation && (
                  <div className="card p-5">
                    <p className="font-semibold text-brand">📘 {t("explanation", lang)}</p>
                    <p className="mt-1 leading-7">{q.explanation[lang]}</p>
                  </div>
                )}
                {game.teams.length > 0 && (
                  <div className={q.explanation ? "mt-4" : ""}>
                    <h2 className="mb-2 font-display text-xl font-bold text-brand-navy">👥 {t("teams", lang)}</h2>
                    <TeamBoard teams={game.teams} lang={lang} />
                  </div>
                )}
              </div>
              <div>
                {game.fastest.length > 0 && (
                  <div className="mb-4" data-testid="fastest">
                    <h2 className="mb-2 font-display text-xl font-bold text-brand-navy">⚡ {t("fastest", lang)}</h2>
                    <ol className="space-y-1">
                      {game.fastest.map((f, i) => (
                        <li key={i} className="flex items-center gap-3 rounded-2xl bg-sun-bg px-3 py-2">
                          <span className="font-bold text-[#9a5b00]">{["🥇", "🥈", "🥉"][i]}</span>
                          <span className="flex-1 truncate font-bold">{f.name}</span>
                          <span className="tabular-nums text-muted" dir="ltr">
                            {(f.ms / 1000).toFixed(1)}s
                          </span>
                          <span className="font-bold tabular-nums text-ok">+{f.bonus}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
                <h2 className="mb-2 font-display text-xl font-bold text-brand-navy">📊 {t("leaderboard", lang)}</h2>
                <Leaderboard players={game.players.slice(0, 5)} lang={lang} />
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            {game.phase === "question" && (
              <>
                <button type="button" onClick={togglePause} disabled={busy} className="btn-soft px-5 py-3" data-testid="pause">
                  {game.pausedAt ? `▶️ ${t("resumeGame", lang)}` : `⏸️ ${t("pause", lang)}`}
                </button>
                <button type="button" onClick={skip} disabled={busy} className="btn-soft px-5 py-3" data-testid="skip">
                  ⏭️ {t("skip", lang)}
                </button>
              </>
            )}
            {button}
          </div>
        </section>
      )}

      {game.phase === "finished" && (
        <section className="mt-8">
          {game.endedEarly && <p className="mx-auto mb-4 max-w-md rounded-full bg-brand-mist p-3 text-center text-muted">{t("endedEarly", lang)}</p>}
          <h1 className="text-center font-display text-4xl font-bold text-brand-navy">🎉 {t("podium", lang)}</h1>
          {game.teams.length > 0 && (
            <div className="mx-auto mt-6 max-w-md">
              <h2 className="mb-2 text-center font-display text-xl font-bold text-brand-navy">👥 {t("teams", lang)}</h2>
              <TeamBoard teams={game.teams} lang={lang} />
            </div>
          )}
          <div className="mt-8">
            <Podium players={game.players} lang={lang} />
          </div>
          <div className="mx-auto mt-10 max-w-md">
            <Leaderboard players={game.players} lang={lang} />
          </div>
          <HostReport game={game} lang={lang} />
          <div className="mt-8 text-center">
            <Link href="/#live" className="btn-primary px-7 py-3 text-lg">
              {t("playAgain", lang)}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

function Notice({ text, lang }: { text: string; lang: "en" | "ar" }) {
  return (
    <div className="card mx-auto mt-10 max-w-lg p-8 text-center">
      <p className="text-muted">{text}</p>
      <Link href="/" className="btn-soft mt-4">
        {t("home", lang)}
      </Link>
    </div>
  );
}
