import { categories, questions, type CategoryId, type Difficulty, type Text } from "./questions";
import { shuffle } from "./shuffle";

export type QuizId = "quick" | "science-tech" | "history-geo" | "culture" | "all";

export type Quiz = {
  id: QuizId;
  name: Text;
  blurb: Text;
  icon: string;
  /** Question pools; `perGroup` questions are drawn from each. */
  groups: string[][];
  perGroup: number;
};

const idsOf = (...cats: CategoryId[]) => questions.filter((q) => cats.includes(q.category)).map((q) => q.id);

// Ready-made quizzes for live games and practice.
export const quizzes: Quiz[] = [
  {
    id: "quick",
    icon: "⚡",
    name: { en: "Quick 10", ar: "عشرة سريعة" },
    blurb: { en: "Ten random questions from every subject.", ar: "عشرة أسئلة عشوائية من كل المواضيع." },
    groups: [questions.map((q) => q.id)],
    perGroup: 10,
  },
  {
    id: "science-tech",
    icon: "🔬",
    name: { en: "Science & Technology", ar: "العلوم والتكنولوجيا" },
    blurb: { en: "Planets, elements, the web and code.", ar: "الكواكب والعناصر والإنترنت والبرمجة." },
    groups: [idsOf("science"), idsOf("technology")],
    perGroup: 99,
  },
  {
    id: "history-geo",
    icon: "🌍",
    name: { en: "History & Geography", ar: "التاريخ والجغرافيا" },
    blurb: { en: "Empires, wonders, capitals and rivers.", ar: "الإمبراطوريات والعجائب والعواصم والأنهار." },
    groups: [idsOf("history"), idsOf("geography")],
    perGroup: 99,
  },
  {
    id: "culture",
    icon: "🎬",
    name: { en: "Culture & Sport", ar: "الثقافة والرياضة" },
    blurb: { en: "Film, music, books and sport.", ar: "السينما والموسيقى والكتب والرياضة." },
    groups: [idsOf("film"), idsOf("music"), idsOf("literature"), idsOf("sport")],
    perGroup: 3,
  },
  {
    // Grand Challenge: every question in one game, asked in rounds of one
    // question per subject so no subject dominates any part of the game.
    id: "all",
    icon: "🏆",
    name: { en: "Grand Challenge", ar: "التحدي الكبير" },
    blurb: {
      en: "Every question in one game, mixed in rounds across all subjects.",
      ar: "جميع الأسئلة في لعبة واحدة، موزعة على جولات من كل المواضيع.",
    },
    groups: categories.map((c) => idsOf(c.id)),
    perGroup: 99,
  },
];

/** Quizzes listed with the other ready-made games (the Grand Challenge has its own section). */
export const standardQuizzes = quizzes.filter((q) => q.id !== "all");

export const getQuiz = (id: string) => quizzes.find((q) => q.id === id);
export const quizLength = (q: Quiz) => q.groups.reduce((n, g) => n + Math.min(q.perGroup, g.length), 0);
export const poolSize = (q: Quiz) => q.groups.reduce((n, g) => n + g.length, 0);

/**
 * Random questions for one game, using questions not in `seen` first so a
 * returning host (and their room) doesn't get repeats until the pool runs out.
 */
export function drawQuestions(quiz: Quiz, seen: ReadonlySet<string>, rand: () => number = Math.random) {
  const picked = quiz.groups.map((group) => {
    const mixed = shuffle(group, rand);
    const fresh = mixed.filter((id) => !seen.has(id));
    const old = mixed.filter((id) => seen.has(id));
    return [...fresh, ...old].slice(0, quiz.perGroup);
  });
  if (picked.length === 1) return picked[0];
  // Several subjects: ask in rounds of one question per subject (subject order
  // shuffled each round), so every subject is spread evenly through the game.
  const rounds = Math.max(...picked.map((g) => g.length));
  const order: string[] = [];
  for (let r = 0; r < rounds; r++) {
    for (const g of shuffle(picked, rand)) if (g[r]) order.push(g[r]);
  }
  return order;
}

/** Answer time choices the host can pick from, in seconds. */
export const TIMER_CHOICES = [10, 20, 30] as const;
/** Default seconds a player gets to answer one question in a live game. */
export const QUESTION_SECONDS = 20;

/** Harder questions are worth more in live games (speed points and the fastest bonus). */
export const POINTS_MULTIPLIER: Record<Difficulty, number> = { easy: 1, medium: 1.5, hard: 2 };
