"use client";

import type { GameView } from "@/lib/game-types";
import { getQuestion, type Lang } from "@/lib/questions";
import { getQuiz } from "@/lib/quizzes";
import { t } from "@/lib/i18n";

type Report = NonNullable<GameView["report"]>;

const pct = (correct: number, answered: number) => (answered ? Math.round((correct / answered) * 100) : null);
const secs = (ms: number | null) => (ms === null ? "–" : `${(ms / 1000).toFixed(1)}s`);

/** One CSV cell, quoted when needed. A leading = + - @ is neutralised so spreadsheets don't run it as a formula. */
function cell(v: string | number | null | undefined) {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(game: GameView, report: Report, lang: Lang) {
  const rows: (string | number | null)[][] = [];
  const quiz = getQuiz(game.quizId);
  rows.push(["Game", quiz?.name[lang] ?? game.quizId, "PIN", game.pin]);
  rows.push([]);
  rows.push(["Rank", "Player", "Team", "Score", "Correct", "Answered"]);
  report.players.forEach((p, i) => rows.push([i + 1, p.name, p.team ?? "", p.score, p.correct, p.answered]));
  if (game.teams.length) {
    rows.push([]);
    rows.push(["Rank", "Team", "Average score", "Players"]);
    game.teams.forEach((tm) => rows.push([tm.rank, tm.name, tm.score, tm.members]));
  }
  rows.push([]);
  rows.push(["#", "Question", "Correct answers", "Answered", "% correct", "Average time (s)", "Skipped"]);
  report.questions.forEach((q) => {
    const question = getQuestion(q.questionId);
    rows.push([
      q.qIndex + 1,
      question?.question[lang] ?? q.questionId,
      q.correct,
      q.answered,
      pct(q.correct, q.answered),
      q.avgMs === null ? null : (q.avgMs / 1000).toFixed(1),
      q.skipped ? "yes" : "",
    ]);
  });
  return rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

function download(game: GameView, report: Report, lang: Lang) {
  // BOM so Excel opens Arabic text as UTF-8.
  const blob = new Blob(["﻿" + toCsv(game, report, lang)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `trivia-${game.pin}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function HostReport({ game, lang }: { game: GameView; lang: Lang }) {
  const report = game.report;
  if (!report || report.questions.length === 0) return null;
  const scored = report.questions.filter((q) => !q.skipped && q.answered > 0);
  const hardest = scored
    .filter((q) => q.correct < q.answered)
    .sort((a, b) => a.correct / a.answered - b.correct / b.answered).slice(0, 3);
  const times = scored.map((q) => q.avgMs).filter((ms): ms is number => ms !== null);
  const overallAvg = times.length ? Math.round(times.reduce((n, ms) => n + ms, 0) / times.length) : null;

  return (
    <section className="card mx-auto mt-10 max-w-4xl p-6" data-testid="report">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-brand-navy">📋 {t("reportTitle", lang)}</h2>
        <button type="button" onClick={() => download(game, report, lang)} className="btn-soft px-4 py-2 text-sm">
          ⬇️ {t("downloadCsv", lang)}
        </button>
      </div>
      <p className="mt-1 text-sm text-muted">
        {t("avgTime", lang)}: <b dir="ltr">{secs(overallAvg)}</b>
      </p>

      {hardest.length > 0 && (
        <>
          <h3 className="mt-5 font-semibold text-brand-navy">🧩 {t("hardest", lang)}</h3>
          <ol className="mt-2 space-y-2">
            {hardest.map((q) => (
              <li key={q.qIndex} className="flex items-center gap-3 rounded-2xl bg-bad-bg/60 px-4 py-3">
                <span className="flex-1 leading-6">{getQuestion(q.questionId)?.question[lang]}</span>
                <span className="whitespace-nowrap text-end text-sm">
                  <b className="block text-bad tabular-nums">
                    {pct(q.correct, q.answered)}% {t("pctCorrect", lang)}
                  </b>
                  <span className="text-muted" dir="ltr">{secs(q.avgMs)}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

      <details className="mt-5">
        <summary className="cursor-pointer font-semibold text-brand">{t("allQuestions", lang)}</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted">
              <tr className="text-start">
                <th className="p-2 text-start">#</th>
                <th className="p-2 text-start">{t("questionLabel", lang)}</th>
                <th className="p-2 text-end">{t("pctCorrect", lang)}</th>
                <th className="p-2 text-end">{t("avgTime", lang)}</th>
              </tr>
            </thead>
            <tbody>
              {report.questions.map((q) => {
                const p = pct(q.correct, q.answered);
                return (
                  <tr key={q.qIndex} className="border-t border-brand-line">
                    <td className="p-2 tabular-nums text-muted">{q.qIndex + 1}</td>
                    <td className="p-2">{getQuestion(q.questionId)?.question[lang]}</td>
                    <td className="p-2 text-end tabular-nums">
                      {q.skipped ? t("skippedLabel", lang) : p === null ? t("noAnswers", lang) : `${p}%`}
                    </td>
                    <td className="p-2 text-end tabular-nums" dir="ltr">
                      {secs(q.avgMs)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
