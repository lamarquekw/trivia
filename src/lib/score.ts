"use client";

import { useSyncExternalStore } from "react";

export type AnswerRecord = { selected: string; correct: boolean };
export type Answers = Record<string, AnswerRecord>;

const KEY = "trivia-answers-v1";
const EMPTY: Answers = {};
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cached: Answers = EMPTY;

function read(): Answers {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = raw ? (JSON.parse(raw) as Answers) : EMPTY;
    } catch {
      cached = EMPTY;
    }
  }
  return cached;
}

function write(next: Answers) {
  const raw = JSON.stringify(next);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // storage full or blocked: keep it in memory for this visit
  }
  cachedRaw = raw;
  cached = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** All answers the player has submitted, keyed by question id. Empty during server rendering. */
export function useAnswers(): Answers {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function recordAnswer(id: string, selected: string, correct: boolean) {
  write({ ...read(), [id]: { selected, correct } });
}

export function clearAnswer(id: string) {
  const next = { ...read() };
  delete next[id];
  write(next);
}

export function resetAnswers() {
  write(EMPTY);
}
