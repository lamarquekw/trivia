import QuestionList from "@/components/QuestionList";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <header className="flex min-h-[62px] items-center px-4 pt-3.5 pb-2">
        <div className="brand">
          TRIVIA<small>Question bank</small>
        </div>
      </header>
      <QuestionList />
    </main>
  );
}
