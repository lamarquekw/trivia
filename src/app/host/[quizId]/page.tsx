import { Suspense } from "react";
import { quizzes } from "@/lib/quizzes";
import { HostStart } from "@/components/live/HostStart";

export function generateStaticParams() {
  return [...quizzes.map((q) => ({ quizId: q.id as string })), { quizId: "ai" }];
}

export default function Page({ params }: PageProps<"/host/[quizId]">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ quizId }) => (
        <HostStart quizId={quizId} />
      ))}
    </Suspense>
  );
}
