import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import QuestionScreen, { QuestionSkeleton } from "@/components/QuestionScreen";
import { QUESTIONS } from "@/lib/questions";

// Built-in questions are prerendered. Open Trivia DB questions ("otdb-…") live in
// the player's browser, so their pages render there.
const isKnownId = (id: string) => id.startsWith("otdb-") || QUESTIONS.some((q) => q.id === id);

export function generateStaticParams() {
  return QUESTIONS.map((q) => ({ id: q.id }));
}

export async function generateMetadata({ params }: PageProps<"/questions/[id]">) {
  const { id } = await params;
  const q = QUESTIONS.find((x) => x.id === id);
  return {
    title: q ? `${q.category} question · Trivia` : id.startsWith("otdb-") ? "Question · Trivia" : "Question not found · Trivia",
  };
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
  if (!isKnownId(id)) notFound();
  return <QuestionScreen id={id} />;
}
