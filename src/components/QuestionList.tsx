"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { categories, getCategory, type CategoryId, type Difficulty, type QuestionType } from "@/lib/questions";
import { difficultyLabel, t, typeLabel } from "@/lib/i18n";
import { startMistakesSession, startSession, useLang, useResults } from "@/lib/store";
import { useAllQuestions } from "@/lib/opentdb";
import { categoryStyle, difficultyStyle } from "@/lib/category-style";
import { ScoreTracker } from "./ScoreTracker";
import { AiPracticePanel, DailyCard, OpenTdbPanel } from "./PracticeExtras";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];
const TYPES: QuestionType[] = ["multiple", "truefalse"];

/** A row of small toggle chips; clicking the active one clears it. */
function ChipRow<T extends string>({
  label,
  options,
  value,
  onChange,
  name,
}: {
  label: string;
  options: T[];
  value: T | null;
  onChange: (v: T | null) => void;
  name: (v: T) => string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <span className="me-1 text-xs font-semibold text-muted">{label}</span>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(value === o ? null : o)}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
            value === o ? "bg-brand text-white" : "bg-white text-ink ring-1 ring-brand-line hover:ring-brand"
          }`}
        >
          {name(o)}
        </button>
      ))}
    </div>
  );
}

export function QuestionList({ before }: { before?: React.ReactNode }) {
  const lang = useLang();
  const results = useResults();
  const router = useRouter();
  const questions = useAllQuestions();
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [type, setType] = useState<QuestionType | null>(null);
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const mistakes = questions.filter((q) => results[q.id] && !results[q.id].correct).length;
  const left = questions.filter((q) => !results[q.id]).length;
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CategoryId | "all">("all");

  const filtered = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return questions.filter((q) => {
      if (cat !== "all" && q.category !== cat) return false;
      if (difficulty && q.difficulty !== difficulty) return false;
      if (type && q.type !== type) return false;
      if (mistakesOnly && !(results[q.id] && !results[q.id].correct)) return false;
      if (!words.length) return true;
      const c = getCategory(q.category);
      const hay = [
        q.question.en,
        q.question.ar,
        c.name.en,
        c.name.ar,
        c.blurb.en,
        difficultyLabel[q.difficulty].en,
        difficultyLabel[q.difficulty].ar,
        typeLabel[q.type].en,
        typeLabel[q.type].ar,
        ...q.options.flatMap((o) => [o.en, o.ar]),
      ]
        .join(" ")
        .toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [query, cat, difficulty, type, mistakesOnly, questions, results]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-navy via-brand to-brand-bright text-white">
        <div aria-hidden className="pointer-events-none absolute -top-24 -end-24 size-80 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 start-1/3 size-96 rounded-full bg-[#20c4ae]/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[1fr_340px] md:items-center md:py-16">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur">
              <span aria-hidden>🎯</span> {questions.length} {t("questionsCount", lang)} · {categories.length} {t("subjects", lang)}
            </p>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">{t("appTitle", lang)}</h1>
            <p className="mt-3 max-w-xl text-lg leading-8 text-white/85">{t("appTagline", lang)}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/#live" className="btn-white px-6 py-3 text-base">
                <span aria-hidden>🎮</span> {t("hostGame", lang)}
              </Link>
              <Link href="/join" className="btn bg-white/15 px-6 py-3 text-base text-white ring-1 ring-white/40 backdrop-blur hover:bg-white/25">
                <span aria-hidden>📱</span> {t("joinGame", lang)}
              </Link>
            </div>
          </div>
          <div className="animate-rise text-ink [animation-delay:120ms]">
            <ScoreTracker />
          </div>
        </div>
      </section>

      {before}

      <div id="questions" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-brand-navy">{t("practice", lang)}</h2>
            <p className="mt-1 text-muted tabular-nums">
              {left} {t("remaining", lang)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {mistakes > 0 && (
              <button
                type="button"
                onClick={() => {
                  const s = startMistakesSession(questions.map((q) => q.id));
                  if (s) router.push(`/questions/${s.ids[0]}`);
                }}
                className="btn-soft px-5 py-3"
                data-testid="review-mistakes"
              >
                <span aria-hidden>🔁</span> {t("reviewMistakes", lang)} ({mistakes})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const s = startSession(questions.map((q) => q.id));
                router.push(`/questions/${s.ids[0]}`);
              }}
              className="btn-primary px-6 py-3"
            >
              <span aria-hidden>▶</span> {t("startSession", lang)}
            </button>
          </div>
        </div>

        <div className="mt-6">
          <DailyCard />
        </div>

        <div className="mt-6">
          <label className="sr-only" htmlFor="search">
            {t("search", lang)}
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-muted" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </span>
            <input
              id="search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("search", lang)}
              className="field ps-11 shadow-soft"
            />
          </div>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Categories">
          {[{ id: "all" as const, name: { en: t("all", "en"), ar: t("all", "ar") } }, ...categories].map((c) => {
            const active = cat === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCat(c.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                  active ? "bg-brand-navy text-white shadow-soft" : "bg-white text-ink ring-1 ring-brand-line hover:ring-brand"
                }`}
              >
                {c.id !== "all" && <span aria-hidden className="me-1">{categoryStyle[c.id].icon}</span>}
                {c.name[lang]}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <ChipRow
            label={t("difficulty", lang)}
            options={DIFFICULTIES}
            value={difficulty}
            onChange={setDifficulty}
            name={(d) => difficultyLabel[d][lang]}
          />
          <ChipRow label={t("type", lang)} options={TYPES} value={type} onChange={setType} name={(x) => typeLabel[x][lang]} />
          <button
            type="button"
            aria-pressed={mistakesOnly}
            onClick={() => setMistakesOnly(!mistakesOnly)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              mistakesOnly ? "bg-bad text-white" : "bg-white text-bad ring-1 ring-bad/30 hover:ring-bad"
            }`}
            data-testid="mistakes-filter"
          >
            ✗ {t("mistakes", lang)} ({mistakes})
          </button>
        </div>

        <div className="mt-3 space-y-2">
          <AiPracticePanel />
          <OpenTdbPanel />
        </div>

        <p className="mt-4 text-sm text-muted" aria-live="polite">
          {t("showing", lang)} {filtered.length} {t("of", lang)} {questions.length}
        </p>

        {filtered.length === 0 ? (
          <p className="card mt-6 p-10 text-center text-muted">
            {mistakesOnly && mistakes === 0 ? `🎉 ${t("noMistakes", lang)}` : `🔍 ${t("noResults", lang)}`}
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((q) => {
              const r = results[q.id];
              const cs = categoryStyle[q.category];
              return (
                <li key={q.id}>
                  <Link
                    href={`/questions/${q.id}`}
                    className="card group flex h-full flex-col p-5 transition duration-200 hover:-translate-y-1 hover:shadow-lift"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`flex size-9 items-center justify-center rounded-xl text-lg ${cs.tint}`} aria-hidden>
                        {cs.icon}
                      </span>
                      <p className={`text-xs font-semibold ${cs.text}`}>{getCategory(q.category).name[lang]}</p>
                      {r && (
                        <span
                          className={`ms-auto flex size-7 items-center justify-center rounded-full text-sm font-bold ${
                            r.correct ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"
                          }`}
                          title={r.correct ? t("correct", lang) : t("incorrect", lang)}
                        >
                          {r.correct ? "✓" : "✗"}
                        </span>
                      )}
                    </div>
                    <h3
                      className="mt-3 flex-1 font-medium leading-7 text-ink group-hover:text-brand"
                      dir={q.source === "opentdb" ? "ltr" : undefined}
                    >
                      {q.question[lang]}
                    </h3>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className={`chip ${difficultyStyle[q.difficulty]}`}>
                        {difficultyLabel[q.difficulty][lang]}
                      </span>
                      <span className="chip bg-brand-mist text-muted">{typeLabel[q.type][lang]}</span>
                      {q.source === "opentdb" && <span className="chip bg-[#e6f4ea] text-[#2f7a3e]">Open Trivia DB</span>}
                      {q.source === "ai" && <span className="chip bg-brand-mist text-brand">✨ {t("aiBadge", lang)}</span>}
                      <span className="ms-auto text-brand opacity-0 transition group-hover:opacity-100" aria-hidden>
                        <span className="inline-block rtl:rotate-180">→</span>
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
