"use client";

import Link from "next/link";
import { useState } from "react";
import type { Question } from "@/lib/questions";
import { clearAnswer, recordAnswer, useAnswers } from "@/lib/score";
import QuestionMeta from "./QuestionMeta";
import ScoreTracker from "./ScoreTracker";

export default function QuestionView({
  question: q,
  nextId,
  position,
}: {
  question: Question;
  nextId?: string;
  position: string;
}) {
  const record = useAnswers()[q.id];
  const [choice, setChoice] = useState<string | null>(null);
  const [tries, setTries] = useState(0); // submit presses without a choice
  const nudge = tries > 0 && !choice;

  const submitted = !!record;
  const selected = record?.selected ?? choice;

  function submit() {
    if (!choice) {
      setTries((t) => t + 1);
      return;
    }
    recordAnswer(q.id, choice, choice === q.answer);
  }

  function retry() {
    setChoice(null);
    setTries(0);
    clearAnswer(q.id);
  }

  return (
    <>
      <div className="flex flex-1 flex-col gap-3.5 px-4 pb-6">
        <section className="panel">
          <p className="eyebrow mb-2.5 text-[11.5px]!">Question {position}</p>
          <QuestionMeta q={q} />
          <h1 className="title mt-3 text-[23px] leading-snug">{q.question}</h1>
        </section>

        <div
          key={tries}
          role="radiogroup"
          aria-label="Answer options"
          className={`flex flex-col gap-2.5 ${nudge ? "shake" : ""}`}
        >
          {q.options.map((opt) => {
            const isSel = selected === opt;
            const isAnswer = opt === q.answer;
            let state = isSel ? "on" : "";
            if (submitted) state = isAnswer ? "right" : isSel ? "wrong" : "opacity-60";
            return (
              <button
                key={opt}
                role="radio"
                aria-checked={isSel}
                disabled={submitted}
                onClick={() => setChoice(opt)}
                className={`opt ${state}`}
              >
                {submitted ? (
                  <span
                    className={`grid size-[22px] flex-none place-items-center rounded-full text-xs font-bold text-white ${isAnswer ? "bg-ok" : isSel ? "bg-err" : "border-2 border-[#c9b6a3] bg-transparent"}`}
                    aria-hidden
                  >
                    {isAnswer ? "✓" : isSel ? "✕" : ""}
                  </span>
                ) : (
                  <span className="radio" />
                )}
                <b className="flex-1 text-[15px]">{opt}</b>
                {submitted && isAnswer && <small className="font-semibold text-ok">Correct answer</small>}
                {submitted && isSel && !isAnswer && <small className="font-semibold text-err">Your answer</small>}
              </button>
            );
          })}
        </div>

        {submitted && (
          <section className="panel pop" aria-live="polite">
            <div className={record.correct ? "success" : "note text-err!"}>
              {record.correct ? "✓ Correct! Nice one." : "✕ Not quite."}
            </div>
            <p className="mt-3 text-[14.5px]">
              <span className="text-muted">The correct answer is </span>
              <b>{q.answer}</b>.
            </p>
            {q.explanation && (
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#4b3e35]">{q.explanation}</p>
            )}
          </section>
        )}

        <ScoreTracker compact />
      </div>

      <footer className="foot sticky bottom-0 flex gap-2.5">
        {!submitted ? (
          <div className="flex-1">
            {nudge && <p className="mb-2 text-center text-[13px] font-semibold text-err">Pick an answer first.</p>}
            <button className={`btn btn-primary btn-block ${choice ? "" : "opacity-60"}`} onClick={submit}>
              Submit answer
            </button>
          </div>
        ) : (
          <>
            <button className="btn btn-ghost flex-1" onClick={retry}>
              Try again
            </button>
            {nextId ? (
              <Link href={`/questions/${nextId}`} className="btn btn-primary flex-1">
                Next question
              </Link>
            ) : (
              <Link href="/" className="btn btn-primary flex-1">
                All questions
              </Link>
            )}
          </>
        )}
      </footer>
    </>
  );
}
