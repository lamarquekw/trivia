"use client";

import { useSyncExternalStore } from "react";
import { QUESTIONS, type Difficulty, type Question, type QuestionType } from "./questions";

// Medium Geography (category 22) multiple-choice questions.
// encode=url3986 returns every string URL-encoded, so there are no HTML entities to unpick.
const API_URL =
  "https://opentdb.com/api.php?amount=10&category=22&difficulty=medium&type=multiple&encode=url3986";

type ApiQuestion = {
  type: string;
  difficulty: string;
  category: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
};

export type RemoteState = {
  status: "idle" | "loading" | "ready" | "error";
  questions: Question[];
  error?: string;
};

const KEY = "trivia-opentdb-v1";
const INITIAL: RemoteState = { status: "idle", questions: [] };
// While the server renders and the page hydrates, storage hasn't been read yet.
const SERVER: RemoteState = { status: "loading", questions: [] };
const listeners = new Set<() => void>();
let state: RemoteState | null = null; // null until read from storage

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

// Small stable string hash (djb2) for ids and a fixed answer order.
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

function shuffle<T>(items: T[], seed: number) {
  const out = items.slice();
  let x = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    const j = x % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function toQuestion(q: ApiQuestion): Question {
  const question = decode(q.question);
  const answer = decode(q.correct_answer);
  const h = hash(question);
  return {
    id: `otdb-${h.toString(36)}`,
    category: decode(q.category).replace(/^.*?:\s*/, ""), // "Entertainment: Film" -> "Film"
    difficulty: (["easy", "medium", "hard"].includes(q.difficulty) ? q.difficulty : "medium") as Difficulty,
    type: (q.type === "boolean" ? "boolean" : "multiple") as QuestionType,
    question,
    options: q.type === "boolean" ? ["True", "False"] : shuffle([answer, ...q.incorrect_answers.map(decode)], h),
    answer,
    source: "opentdb",
  };
}

function read(): RemoteState {
  if (state) return state;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Question[] | null;
    state = saved?.length ? { status: "ready", questions: saved } : INITIAL;
  } catch {
    state = INITIAL;
  }
  return state;
}

function set(next: RemoteState) {
  state = next;
  if (next.status === "ready") {
    try {
      localStorage.setItem(KEY, JSON.stringify(next.questions));
    } catch {
      // storage blocked: keep the set for this visit only
    }
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/**
 * Downloads a new set of questions. The set is kept in this browser so question
 * links and scores stay stable until the player asks for new questions.
 */
export async function loadOpenTdb({ replace = false } = {}) {
  const cur = read();
  if (cur.status === "loading" || (!replace && cur.status === "ready")) return;
  set({ ...cur, status: "loading", error: undefined });
  try {
    let res = await fetch(API_URL, { cache: "no-store" });
    if (res.status === 429) {
      // Open Trivia DB allows one request per IP every 5 seconds.
      await new Promise((r) => setTimeout(r, 5500));
      res = await fetch(API_URL, { cache: "no-store" });
    }
    if (!res.ok) throw new Error(res.status === 429 ? "Too many requests, try again shortly." : `HTTP ${res.status}`);
    const data = (await res.json()) as { response_code: number; results: ApiQuestion[] };
    if (data.response_code !== 0) throw new Error(`Open Trivia DB returned code ${data.response_code}.`);
    const bundled = new Set(QUESTIONS.map((q) => q.id));
    const seen = new Set<string>();
    const questions = data.results
      .map(toQuestion)
      .filter((q) => !bundled.has(q.id) && !seen.has(q.id) && !!seen.add(q.id));
    set({ status: "ready", questions });
  } catch (err) {
    set({ ...cur, status: cur.questions.length ? "ready" : "error", error: err instanceof Error ? err.message : "Could not load questions." });
  }
}

export function useOpenTdb(): RemoteState {
  return useSyncExternalStore(subscribe, read, () => SERVER);
}

/** Built-in questions followed by this browser's Open Trivia DB set. */
export function useAllQuestions(): Question[] {
  const { questions } = useOpenTdb();
  return questions.length ? [...QUESTIONS, ...questions] : QUESTIONS;
}
