"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GameView } from "@/lib/game-types";
import { t } from "@/lib/i18n";
import { api, hostKeyFor } from "@/lib/live-client";
import { getQuiz } from "@/lib/quizzes";
import { useLang } from "@/lib/store";

const PREFIX = hostKeyFor("");

type Hosted = { pin: string; hostKey: string; game: GameView };

/** Games this device created that are still running, so the host can get back in or end them. */
export function HostingGames() {
  const lang = useLang();
  const [games, setGames] = useState<Hosted[]>([]);

  useEffect(() => {
    let cancelled = false;
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));
    Promise.all(
      keys.map(async (k) => {
        const pin = k.slice(PREFIX.length);
        const hostKey = localStorage.getItem(k) ?? "";
        try {
          const game = await api<GameView>(pin, { hostKey });
          if (game.isHost && game.phase !== "finished") return { pin, hostKey, game };
          if (game.phase === "finished") localStorage.removeItem(k);
        } catch (e) {
          // Expired or unknown game: forget it. Network errors keep the key for next time.
          if (e instanceof Error && /not found/i.test(e.message)) localStorage.removeItem(k);
        }
        return null;
      }),
    ).then((list) => {
      if (!cancelled) setGames(list.filter((x): x is Hosted => x !== null));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (games.length === 0) return null;

  const end = async (h: Hosted) => {
    if (!confirm(t("confirmEnd", lang))) return;
    try {
      await api<GameView>(h.pin, { hostKey: h.hostKey }, { action: "end" });
    } finally {
      localStorage.removeItem(hostKeyFor(h.pin));
      setGames((gs) => gs.filter((g) => g.pin !== h.pin));
    }
  };

  return (
    <section className="card mb-8 p-5 ring-2 ring-brand-bright/40" data-testid="hosting">
      <h2 className="flex items-center gap-2 font-display text-xl font-bold text-brand-navy">
        <span className="relative flex size-3">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-60" />
          <span className="relative inline-flex size-3 rounded-full bg-ok" />
        </span>
        {t("hostingTitle", lang)}
      </h2>
      <ul className="mt-3 grid gap-2">
        {games.map((h) => (
          <li key={h.pin} className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-mist p-3 ps-4">
            <div className="flex-1">
              <p className="font-bold text-brand-dark">{getQuiz(h.game.quizId)?.name[lang] ?? h.game.title?.[lang] ?? h.game.quizId}</p>
              <p className="text-sm text-muted">
                {t("gamePin", lang)} <b dir="ltr" className="tabular-nums">{h.pin}</b> ·{" "}
                {h.game.phase === "lobby"
                  ? t("inLobby", lang)
                  : `${t("questionLabel", lang)} ${h.game.qIndex + 1} / ${h.game.total}`}{" "}
                · {h.game.playerCount} {t("playersN", lang)}
              </p>
            </div>
            <Link href={`/host/game/${h.pin}`} className="btn-primary px-4 py-2 text-sm">
              {t("resume", lang)}
            </Link>
            <button
              type="button"
              onClick={() => end(h)}
              className="btn-danger px-4 py-2 text-sm"
            >
              {t("endGame", lang)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
