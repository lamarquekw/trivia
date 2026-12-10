"use client";

import type { RankedPlayer, RankedTeam } from "@/lib/game-types";
import type { Difficulty, Lang } from "@/lib/questions";
import { POINTS_MULTIPLIER } from "@/lib/quizzes";
import { difficultyLabel, t } from "@/lib/i18n";
import { difficultyStyle } from "@/lib/category-style";

// Answer colours (violet, teal, amber, rose), lettered A–D.
export const TILE = [
  { bg: "bg-gradient-to-br from-[#8b6cff] to-[#5330c9] shadow-[0_8px_20px_-8px_#5330c9]", ring: "ring-[#5330c9]", letter: "A" },
  { bg: "bg-gradient-to-br from-[#20c4ae] to-[#0b8f7e] shadow-[0_8px_20px_-8px_#0b8f7e]", ring: "ring-[#0b8f7e]", letter: "B" },
  { bg: "bg-gradient-to-br from-[#f7b538] to-[#e07b00] shadow-[0_8px_20px_-8px_#e07b00]", ring: "ring-[#e07b00]", letter: "C" },
  { bg: "bg-gradient-to-br from-[#f472a0] to-[#d1366e] shadow-[0_8px_20px_-8px_#d1366e]", ring: "ring-[#d1366e]", letter: "D" },
];

export function Letter({ i }: { i: number }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/25 text-lg font-bold">
      {TILE[i].letter}
    </span>
  );
}

export function Timer({ seconds, total }: { seconds: number | null; total: number }) {
  const pct = seconds === null ? 100 : (seconds / total) * 100;
  return (
    <div
      className={`relative flex size-20 shrink-0 items-center justify-center rounded-full text-2xl font-bold tabular-nums transition-colors ${
        seconds !== null && seconds <= 5 ? "text-bad" : "text-brand-navy"
      }`}
      style={{ background: `conic-gradient(${seconds !== null && seconds <= 5 ? "#c62f3b" : "#8b6cff"} ${pct}%, #e7e2f5 0)` }}
      role="timer"
      aria-live="off"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-white shadow-inner">{seconds ?? "–"}</span>
    </div>
  );
}

export function Leaderboard({ players, lang, highlight }: { players: RankedPlayer[]; lang: Lang; highlight?: string }) {
  return (
    <ol className="card space-y-1 p-2">
      {players.map((p) => (
        <li
          key={p.id}
          className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${p.id === highlight ? "bg-brand-mist font-bold" : ""}`}
        >
          <span
            className={`flex size-8 items-center justify-center rounded-full text-sm font-bold tabular-nums ${
              p.rank === 1 ? "bg-sun text-brand-navy" : p.rank === 2 ? "bg-[#dfe5ec] text-ink" : p.rank === 3 ? "bg-[#f3d9c4] text-[#7a4a22]" : "bg-brand-mist text-brand"
            }`}
          >
            {p.rank}
          </span>
          <span className="flex-1 truncate font-medium">{p.name}</span>
          <span className="font-bold text-brand-navy tabular-nums">
            {p.score.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Podium({ players, lang }: { players: RankedPlayer[]; lang: Lang }) {
  const top = players.slice(0, 3);
  const order = [top[1], top[0], top[2]]; // 2nd, 1st, 3rd
  const heights = ["h-28", "h-40", "h-20"];
  const medals = [
    "linear-gradient(180deg,#c9d2dc,#8e9aa8)",
    "linear-gradient(180deg,#ffd45c,#e0a100)",
    "linear-gradient(180deg,#e7ad7f,#b0703a)",
  ];
  const crowns = ["🥈", "🥇", "🥉"];
  return (
    <div className="flex items-end justify-center gap-3" aria-label={t("podium", lang)}>
      {order.map((p, i) =>
        p ? (
          <div key={p.id} className="flex w-28 animate-rise flex-col items-center sm:w-36" style={{ animationDelay: `${[300, 600, 0][i]}ms` }}>
            <span className="text-4xl" aria-hidden>
              {crowns[i]}
            </span>
            <span className="mt-1 max-w-full truncate text-lg font-bold text-brand-navy">{p.name}</span>
            <span className="mb-2 text-sm font-semibold tabular-nums text-muted">{p.score}</span>
            <div
              className={`flex w-full items-start justify-center rounded-t-2xl pt-3 text-3xl font-bold text-white shadow-soft ${heights[i]}`}
              style={{ background: medals[i] }}
            >
              {p.rank}
            </div>
          </div>
        ) : (
          <div key={i} className="w-28 sm:w-36" />
        ),
      )}
    </div>
  );
}

/** Difficulty and its points multiplier, e.g. "Extra hard · ×2 points". */
export function DifficultyBadge({ difficulty, lang }: { difficulty: Difficulty; lang: Lang }) {
  const mult = POINTS_MULTIPLIER[difficulty];
  const style = difficultyStyle[difficulty];
  return (
    <span className={`chip px-3 py-1 text-sm ${style}`} data-testid="difficulty">
      {difficulty === "hard" && <span aria-hidden>🔥</span>}
      {difficultyLabel[difficulty][lang]}
      {mult > 1 && (
        <>
          {" · "}
          <span dir="ltr">×{mult}</span> {t("points", lang)}
        </>
      )}
    </span>
  );
}

/** Teams ranked by average score. */
export function TeamBoard({ teams, lang, highlight }: { teams: RankedTeam[]; lang: Lang; highlight?: string }) {
  return (
    <ol className="card space-y-1 p-2" data-testid="teams">
      {teams.map((tm) => (
        <li
          key={tm.name}
          className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-start ${tm.name === highlight ? "bg-brand-mist font-bold" : ""}`}
        >
          <span className="text-xl" aria-hidden>
            {tm.rank === 1 ? "🏆" : "👥"}
          </span>
          <span className="flex-1 truncate">
            <span className="font-semibold">{tm.name}</span>
            <span className="ms-2 text-xs text-muted">
              {tm.members} {t("members", lang)}
            </span>
          </span>
          <span className="text-end">
            <b className="block text-brand-navy tabular-nums">{tm.score.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</b>
            <span className="text-xs text-muted">{t("teamAvg", lang)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
