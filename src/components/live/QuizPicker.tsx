"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAiAvailable } from "@/lib/ai-client";
import { getQuiz, QUESTION_SECONDS, quizLength, standardQuizzes as quizzes } from "@/lib/quizzes";
import { categories } from "@/lib/questions";
import { categoryStyle } from "@/lib/category-style";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/store";
import { HostingGames } from "./HostingGames";

const QUIZ_STYLE: Record<string, { tint: string; bar: string }> = {
  quick: { tint: "bg-sun-bg", bar: "from-[#f5a524] to-[#e07b00]" },
  "science-tech": { tint: "bg-[#e4f7f4]", bar: "from-[#20c4ae] to-[#0b8f7e]" },
  "history-geo": { tint: "bg-[#e6f4ea]", bar: "from-[#5cc27a] to-[#2f8f4a]" },
  culture: { tint: "bg-[#fde8ef]", bar: "from-[#f472a0] to-[#d1366e]" },
};
const quizStyle = (id: string) => QUIZ_STYLE[id] ?? { tint: "bg-brand-mist", bar: "from-brand-bright to-brand" };

export function QuizPicker() {
  const lang = useLang();
  return (
    <section id="live" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-12">
      <HostingGames />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-brand-navy">{t("liveTitle", lang)}</h2>
          <p className="mt-1 max-w-2xl leading-7 text-muted">{t("liveBlurb", lang)}</p>
        </div>
      </div>

      <GrandChallenge />
      <AiQuizCard />

      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quizzes.map((quiz) => {
          const st = quizStyle(quiz.id);
          return (
            <li key={quiz.id} className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lift">
              <div className={`h-1.5 bg-gradient-to-r ${st.bar}`} />
              <div className="flex flex-1 flex-col p-5">
                <span className={`flex size-12 items-center justify-center rounded-2xl text-2xl ${st.tint}`} aria-hidden>
                  {quiz.icon}
                </span>
                <h3 className="mt-3 font-display font-bold leading-6 text-brand-navy">{quiz.name[lang]}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-6 text-muted">{quiz.blurb[lang]}</p>
                <p className="mt-3 text-xs font-semibold text-muted">
                  {quizLength(quiz)} {t("questionsCount", lang)}
                </p>
                <Link href={`/host/${quiz.id}`} className="btn-soft mt-4 w-full group-hover:bg-brand group-hover:text-white">
                  {t("hostGame", lang)}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Every question in one balanced game, for a challenge between all teams. */
function GrandChallenge() {
  const lang = useLang();
  const quiz = getQuiz("all")!;
  const total = quizLength(quiz);
  // ~20 s to answer + ~15 s on the answer screen per question.
  const minutes = Math.round((total * (QUESTION_SECONDS + 15)) / 60);
  return (
    <div
      className="relative mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-navy via-brand-dark to-brand-bright p-6 text-white shadow-lift sm:p-8"
      data-testid="grand"
    >
      <div aria-hidden className="pointer-events-none absolute -end-10 -top-10 text-[10rem] leading-none opacity-10">
        🏆
      </div>
      <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="inline-flex rounded-full bg-sun px-3 py-1 text-xs font-bold text-brand-navy">
            ⭐ {t("grandTag", lang)}
          </p>
          <h3 className="mt-3 font-display text-3xl font-bold">{quiz.name[lang]}</h3>
          <p className="mt-2 max-w-2xl leading-7 text-white/85">{quiz.blurb[lang]}</p>
          <ul className="mt-4 flex flex-wrap gap-2 text-sm">
            {categories.map((c, i) => (
              <li key={c.id} className="rounded-full bg-white/12 px-3 py-1 ring-1 ring-white/20">
                <span aria-hidden>{categoryStyle[c.id].icon}</span> {c.name[lang]} ·{" "}
                <b className="tabular-nums">{Math.min(quiz.perGroup, quiz.groups[i]?.length ?? 0)}</b>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-white/75">
            {t("grandInfo", lang).replace("{n}", String(total)).replace("{m}", String(minutes))}
          </p>
        </div>
        <Link href="/host/all" className="btn bg-sun px-8 py-4 text-lg text-brand-navy shadow-lg hover:brightness-105">
          🚀 {t("hostGame", lang)}
        </Link>
      </div>
    </div>
  );
}

/** Host a quiz on any topic, written by AI. Hidden when the server has no OpenRouter key. */
function AiQuizCard() {
  const lang = useLang();
  const router = useRouter();
  const available = useAiAvailable();
  const [topic, setTopic] = useState("");
  if (!available) return null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/host/ai?topic=${encodeURIComponent(topic.trim())}`);
      }}
      className="card mt-5 flex flex-wrap items-center gap-4 border-2 border-dashed border-brand-bright/40 p-5"
      data-testid="ai-card"
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-mist text-2xl" aria-hidden>
        ✨
      </span>
      <div className="min-w-48 flex-1">
        <h3 className="font-display text-lg font-bold text-brand-navy">{t("aiTitle", lang)}</h3>
        <p className="text-sm text-muted">{t("aiBlurb", lang)}</p>
      </div>
      <input
        value={topic}
        maxLength={80}
        onChange={(e) => setTopic(e.target.value)}
        placeholder={t("aiPlaceholder", lang)}
        aria-label={t("aiTopic", lang)}
        className="field w-full bg-brand-mist sm:w-72"
      />
      <button type="submit" disabled={topic.trim().length < 2} className="btn-primary px-5 py-3">
        {t("hostGame", lang)}
      </button>
    </form>
  );
}
