import { QuestionList } from "@/components/QuestionList";
import { QuizPicker } from "@/components/live/QuizPicker";

export default function Home() {
  return (
    <>
      <QuestionList before={<QuizPicker />} />
    </>
  );
}
