"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useAiSet } from "./ai-client";
import { questions as BUILT_IN, type Difficulty, type Question } from "./questions";

// Medium Geography (category 22) multiple-choice questions, for practice only
// (live games run on the server with the built-in bilingual questions).
// encode=url3986 returns every string URL-encoded, so there are no HTML entities to unpick.
const API_URL =
  "https://opentdb.com/api.php?amount=10&category=22&difficulty=medium&type=multiple&encode=url3986";

type ApiQuestion = {
  type: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
};

export type RemoteState = {
  status: "idle" | "loading" | "ready" | "error";
  questions: Question[];
  error?: string;
};

const KEY = "trivia:opentdb-v2";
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

// Small stable string hash (djb2) for ids.
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

// English only: the Arabic text is the English text (the screen notes it).
const same = (s: string) => ({ en: s, ar: s });

function toQuestion(q: ApiQuestion): Question {
  const question = decode(q.question);
  const isTf = q.type === "boolean";
  const correct = decode(q.correct_answer);
  const options = isTf ? ["True", "False"] : [correct, ...q.incorrect_answers.map(decode)];
  return {
    id: `otdb-${hash(question).toString(36)}`,
    category: "geography",
    difficulty: (["easy", "medium", "hard"].includes(q.difficulty) ? q.difficulty : "medium") as Difficulty,
    type: isTf ? "truefalse" : "multiple",
    question: same(question),
    options: options.map(same),
    // Options are shuffled when shown, so storing the right one first is fine.
    answer: isTf ? (correct === "True" ? 0 : 1) : 0,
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
 * Downloads a set of questions. The set is kept in this browser so question
 * links and scores stay stable until the player asks for a new set.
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
    const seen = new Set(BUILT_IN.map((q) => q.id));
    const questions = data.results.map(toQuestion).filter((q) => !seen.has(q.id) && !!seen.add(q.id));
    set({ status: "ready", questions });
  } catch (err) {
    set({
      ...cur,
      status: cur.questions.length ? "ready" : "error",
      error: err instanceof Error ? err.message : "Could not load questions.",
    });
  }
}

export function useOpenTdb(): RemoteState {
  return useSyncExternalStore(subscribe, read, () => SERVER);
}

const NONE: Question[] = [];

/** This browser's AI practice set, then built-in questions, then its Open Trivia DB set. */
export function useAllQuestions(): Question[] {
  const { questions } = useOpenTdb();
  const ai = useAiSet()?.questions ?? NONE;
  return useMemo(
    () => (questions.length || ai.length ? [...ai, ...BUILT_IN, ...questions] : BUILT_IN),
    [questions, ai],
  );
}
