import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import QuestionView from "@/components/QuestionView";
import { QUESTIONS, getQuestion, nextQuestionId } from "@/lib/questions";

export function generateStaticParams() {
  return QUESTIONS.map((q) => ({ id: q.id }));
}

export async function generateMetadata({ params }: PageProps<"/questions/[id]">) {
  const { id } = await params;
  const q = getQuestion(id);
  return { title: q ? `${q.category} question · Trivia` : "Question not found · Trivia" };
}

// The shell renders instantly; the question itself reads the URL inside Suspense.
export default function QuestionPage({ params }: PageProps<"/questions/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <header className="flex min-h-[62px] items-center gap-2 px-3 pt-3.5 pb-2.5">
        <Link href="/" className="iconbtn" aria-label="Back to questions">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <span className="title flex-1">Question</span>
      </header>
      <Suspense fallback={<QuestionSkeleton />}>
        <QuestionDetails params={params} />
      </Suspense>
    </main>
  );
}

async function QuestionDetails({ params }: { params: PageProps<"/questions/[id]">["params"] }) {
  const { id } = await params;
  const question = getQuestion(id);
  if (!question) notFound();
  const index = QUESTIONS.findIndex((q) => q.id === id);
  return (
    <QuestionView
      question={question}
      nextId={nextQuestionId(id)}
      position={`${index + 1} of ${QUESTIONS.length}`}
    />
  );
}

function QuestionSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 px-4" aria-busy="true" aria-label="Loading question">
      <div className="panel h-[132px] animate-pulse" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-[54px] animate-pulse rounded-2xl border-[1.5px] border-line bg-white" />
      ))}
    </div>
  );
}
