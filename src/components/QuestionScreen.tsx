"use client";

import Link from "next/link";
import { useAllQuestions, useOpenTdb } from "@/lib/opentdb";
import QuestionView from "./QuestionView";

/** Finds the question among the built-in and downloaded ones, then shows it. */
export default function QuestionScreen({ id }: { id: string }) {
  const questions = useAllQuestions();
  const { status } = useOpenTdb();
  const index = questions.findIndex((q) => q.id === id);

  if (index < 0) {
    // Downloaded questions only exist in the browser that loaded them.
    if (status === "loading") return <QuestionSkeleton />;
    return (
      <div className="px-4 py-12 text-center text-muted">
        <h1 className="title text-ink">Question not available</h1>
        <p className="mt-2 text-sm">
          This Open Trivia DB question was loaded in another browser or replaced by a newer set.
        </p>
        <Link href="/" className="btn btn-primary mt-5">
          All questions
        </Link>
      </div>
    );
  }

  return (
    <QuestionView
      key={id}
      question={questions[index]}
      nextId={questions[index + 1]?.id}
      position={`${index + 1} of ${questions.length}`}
    />
  );
}

export function QuestionSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 px-4" aria-busy="true" aria-label="Loading question">
      <div className="panel h-[132px] animate-pulse" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-[54px] animate-pulse rounded-2xl border-[1.5px] border-line bg-white" />
      ))}
    </div>
  );
}
