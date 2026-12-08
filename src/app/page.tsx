const CATEGORIES = ["All", "History", "Science", "Geography", "Film", "Sport"];
const ANSWERS = ["Jupiter", "Saturn", "Neptune", "Mars"];

// Static preview of the design system; game logic comes later.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <header className="flex min-h-[62px] items-center justify-between gap-2.5 px-4 pt-3.5 pb-2">
        <div className="brand">
          TRIVIA<small>Quiz night</small>
        </div>
        <div className="seg" role="tablist" aria-label="Mode">
          <button role="tab" aria-selected="true">
            Solo
          </button>
          <button role="tab" aria-selected="false">
            Friends
          </button>
        </div>
      </header>

      <nav className="flex gap-2 overflow-x-auto px-3.5 py-2 [scrollbar-width:none]">
        {CATEGORIES.map((c, i) => (
          <button key={c} className={`chip ${i === 2 ? "on" : ""}`}>
            {c}
          </button>
        ))}
      </nav>

      <div className="steps px-4 pt-3 pb-3">
        <div className="done">Q1</div>
        <div className="done">Q2</div>
        <div className="cur">Q3</div>
        <div>Q4</div>
        <div>Q5</div>
      </div>

      <section className="flex-1 px-4 pb-5">
        <div className="panel mb-3.5">
          <h2>Science · Question 3 of 5</h2>
          <p className="title mb-4 leading-snug">
            Which planet has the most known moons?
          </p>
          <div className="flex flex-col gap-2.5">
            {ANSWERS.map((a, i) => (
              <button key={a} className={`opt ${i === 1 ? "on" : ""}`}>
                <span className="radio" />
                <b className="flex-1 text-[15px]">{a}</b>
              </button>
            ))}
          </div>
        </div>

        <div className="panel">
          <h2>Score</h2>
          <div className="flex items-baseline justify-between text-[14.5px]">
            <span className="text-muted">2 of 2 correct</span>
            <span className="text-lg font-extrabold">200 pts</span>
          </div>
          <div className="bar mt-2">
            <i style={{ width: "40%" }} />
          </div>
        </div>
      </section>

      <footer className="foot sticky bottom-0">
        <button className="btn btn-primary btn-block">Lock in answer</button>
      </footer>
    </main>
  );
}
