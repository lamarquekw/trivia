import { TYPE_LABEL, type Question } from "@/lib/questions";

export default function QuestionMeta({ q }: { q: Question }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="pill">{q.category}</span>
      <span className={`pill pill-${q.difficulty} capitalize`}>{q.difficulty}</span>
      <span className="pill bg-transparent! border border-line">{TYPE_LABEL[q.type]}</span>
      {q.source === "opentdb" && (
        <span className="pill bg-transparent! text-muted" title="Loaded from opentdb.com">
          Open Trivia DB
        </span>
      )}
    </div>
  );
}
