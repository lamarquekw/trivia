"use client";

import Link from "next/link";
import { useState } from "react";
import { CATEGORIES, QUESTIONS, TYPE_LABEL } from "@/lib/questions";
import { useAnswers } from "@/lib/score";
import QuestionMeta from "./QuestionMeta";
import ScoreTracker from "./ScoreTracker";

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function QuestionList() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const answers = useAnswers();

  const words = norm(query).split(/\s+/).filter(Boolean);
  const results = QUESTIONS.filter((q) => {
    if (category !== "All" && q.category !== category) return false;
    const haystack = norm(
      [q.question, q.category, q.difficulty, TYPE_LABEL[q.type]].join(" "),
    );
    return words.every((w) => haystack.includes(w));
  });

  return (
    <>
      <div className="px-4 pt-1 pb-2">
        <label htmlFor="search" className="sr-only">
          Search questions
        </label>
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id="search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by keyword or category"
            autoComplete="off"
            className="h-[50px] w-full rounded-[14px] border-[1.5px] border-line bg-white pr-3.5 pl-11 text-base outline-none transition-[border] focus:border-accent"
          />
        </div>
      </div>

      <nav
        aria-label="Categories"
        className="flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none]"
      >
        {["All", ...CATEGORIES].map((c) => (
          <button
            key={c}
            className="chip"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </nav>

      <div className="flex flex-col gap-3 px-4 pt-3 pb-6">
        <ScoreTracker />

        <p className="eyebrow mt-2" aria-live="polite">
          {results.length} question{results.length === 1 ? "" : "s"}
        </p>

        {results.map((q) => {
          const a = answers[q.id];
          return (
            <Link
              key={q.id}
              href={`/questions/${q.id}`}
              className="panel block transition-transform active:scale-[0.99] hover:shadow-[var(--shadow)]"
            >
              <div className="flex items-start gap-3">
                <p className="flex-1 font-serif text-[17px] leading-snug">{q.question}</p>
                {a && (
                  <span
                    className={`grid size-7 flex-none place-items-center rounded-full text-sm font-bold text-white ${a.correct ? "bg-ok" : "bg-err"}`}
                    aria-label={a.correct ? "Answered correctly" : "Answered incorrectly"}
                  >
                    {a.correct ? "✓" : "✕"}
                  </span>
                )}
              </div>
              <div className="mt-3">
                <QuestionMeta q={q} />
              </div>
            </Link>
          );
        })}

        {results.length === 0 && (
          <div className="py-12 text-center text-muted">
            <h3 className="title text-ink">No questions found</h3>
            <p className="mt-1 text-sm">Try another keyword or category.</p>
            <button
              className="btn btn-ghost mt-4"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Clear search
            </button>
          </div>
        )}
      </div>
    </>
  );
}
