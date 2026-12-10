"use client";

import { useAllQuestions } from "@/lib/opentdb";
import { resetAnswers, useAnswers } from "@/lib/score";

export default function ScoreTracker({ compact = false }: { compact?: boolean }) {
  const answers = useAnswers();
  const questionIds = useAllQuestions().map((q) => q.id);
  const total = questionIds.length;
  const answered = questionIds.filter((id) => answers[id]).length;
  const correct = questionIds.filter((id) => answers[id]?.correct).length;
  const accuracy = answered ? Math.round((correct / answered) * 100) : 0;

  return (
    <section className="panel" aria-label="Score">
      <h2 className="flex items-center justify-between">
        Score
        {answered > 0 && !compact && (
          <button
            className="text-[13px] font-bold tracking-normal normal-case text-accent p-1.5"
            onClick={() => {
              if (confirm("Reset your score and all answers?")) resetAnswers();
            }}
          >
            Reset
          </button>
        )}
      </h2>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat value={correct} label="Correct" />
        <Stat value={answered - correct} label="Incorrect" />
        <Stat value={`${accuracy}%`} label="Accuracy" />
      </div>
      <div className="mt-3 flex justify-between text-[13px] text-muted">
        <span>Progress</span>
        <span>
          {answered} of {total} answered
        </span>
      </div>
      <div
        className="bar mt-1.5"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answered}
        aria-label="Questions answered"
      >
        <i style={{ width: `${total ? (answered / total) * 100 : 0}%` }} />
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="rounded-[14px] bg-cream py-2">
      <div className="text-xl font-extrabold leading-tight">{value}</div>
      <div className="text-[11.5px] font-semibold text-muted">{label}</div>
    </div>
  );
}
