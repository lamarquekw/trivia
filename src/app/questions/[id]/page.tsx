import { Suspense } from "react";
import { questions } from "@/lib/questions";
import { QuestionDetail } from "@/components/QuestionDetail";

export function generateStaticParams() {
  return questions.map((q) => ({ id: q.id }));
}

export default function Page({ params }: PageProps<"/questions/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12 text-muted">…</div>}>
      {params.then(({ id }) => (
        <QuestionDetail key={id} id={id} />
      ))}
    </Suspense>
  );
}
