"use client";

import { useSyncExternalStore } from "react";
import { questions, type Lang } from "./questions";
import { seededRandom, shuffle } from "./shuffle";

// Tiny localStorage-backed stores shared across tabs and components.

function createStore<T>(key: string, fallback: T) {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: T } | null = null;

  const read = (): T => {
    const raw = localStorage.getItem(key);
    if (!cache || cache.raw !== raw) {
      let value = fallback;
      try {
        if (raw) value = JSON.parse(raw) as T;
      } catch {}
      cache = { raw, value };
    }
    return cache.value;
  };

  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => e.key === key && cb();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };

  const write = (value: T) => {
    localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((l) => l());
  };

  const useValue = () => useSyncExternalStore(subscribe, read, () => fallback);

  return { read, write, useValue };
}

// ---- language ----
const langStore = createStore<Lang>("trivia:lang", "en");
export const useLang = langStore.useValue;
export const setLang = (l: Lang) => langStore.write(l);

// ---- score ----
/** points: speed points earned with the timer on (absent when the timer was off). */
export type Results = Record<string, { correct: boolean; choice: number; points?: number }>;
const EMPTY: Results = {};
const scoreStore = createStore<Results>("trivia:results", EMPTY);
export const useResults = scoreStore.useValue;
export const recordResult = (id: string, choice: number, correct: boolean, points?: number) =>
  scoreStore.write({ ...scoreStore.read(), [id]: { correct, choice, ...(points === undefined ? {} : { points }) } });
export const resetResults = () => scoreStore.write({});

// ---- practice sessions ----
// A session is a fixed list of questions. Unanswered questions are picked
// first, so a user never sees a repeat until they have answered everything.
/** daily: the date (YYYY-MM-DD) when this is the daily challenge. */
export type Session = { ids: string[]; seed: string; daily?: string };

/** Questions in a normal practice session. */
export const SESSION_SIZE = 10;
const sessionStore = createStore<Session | null>("trivia:session", null);
export const useSession = sessionStore.useValue;

export function startSession(allIds: string[], size: number = SESSION_SIZE): Session {
  const done = scoreStore.read();
  const shuffled = shuffle(allIds);
  const fresh = shuffled.filter((id) => !done[id]);
  const old = shuffled.filter((id) => done[id]);
  const session = { ids: [...fresh, ...old].slice(0, size), seed: Math.random().toString(36).slice(2) };
  sessionStore.write(session);
  return session;
}

/** A random question this user hasn't answered yet, or null when all are done. */
export function randomUnanswered(allIds: string[], exclude?: string) {
  const done = scoreStore.read();
  const left = allIds.filter((id) => !done[id] && id !== exclude);
  return left.length ? left[Math.floor(Math.random() * left.length)] : null;
}

/** A session of the questions this user got wrong, to try them again. */
export function startMistakesSession(allIds: string[]): Session | null {
  const done = scoreStore.read();
  const wrong = shuffle(allIds.filter((id) => done[id] && !done[id].correct)).slice(0, SESSION_SIZE);
  if (!wrong.length) return null;
  const session = { ids: wrong, seed: Math.random().toString(36).slice(2) };
  sessionStore.write(session);
  return session;
}

// ---- timer mode (practice) ----
const timerStore = createStore<boolean>("trivia:timer", false);
export const useTimerMode = timerStore.useValue;
export const setTimerMode = (on: boolean) => timerStore.write(on);
/** Seconds per question in practice with the timer on. */
export const PRACTICE_SECONDS = 20;

// ---- daily challenge ----
// Everyone gets the same 5 built-in questions on the same (local) day.
export const DAILY_SIZE = 5;
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function dailyIds(date: string) {
  const rand = seededRandom(`daily:${date}`);
  return shuffle(
    questions.map((q) => q.id),
    rand,
  ).slice(0, DAILY_SIZE);
}

/** answers: question id -> correct, for one day's challenge. */
type Daily = { date: string; answers: Record<string, boolean> };
/** last: the last date a daily challenge was finished; count: days in a row. */
type Streak = { last: string | null; count: number };
const dailyStore = createStore<Daily | null>("trivia:daily", null);
const streakStore = createStore<Streak>("trivia:streak", { last: null, count: 0 });
export const useDaily = dailyStore.useValue;
export const useStreak = streakStore.useValue;

const dayBefore = (date: string) => {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() - 1);
  return today(d);
};

/** The player's local date; null while the server renders (its day may differ). */
export const useToday = () => useSyncExternalStore(noop, today, () => null);
const noop = () => () => {};

/** The streak as it stands on `date`: it lapses once a whole day is missed. */
export function currentStreak(s: Streak, date: string | null) {
  if (!s.last || !date) return 0;
  return s.last === date || s.last === dayBefore(date) ? s.count : 0;
}

export function startDaily(): { session: Session; first: string } {
  const date = today();
  const cur = dailyStore.read();
  if (cur?.date !== date) dailyStore.write({ date, answers: {} });
  const ids = dailyIds(date);
  const answers = dailyStore.read()?.answers ?? {};
  const session = { ids, seed: `daily:${date}`, daily: date };
  sessionStore.write(session);
  // Resume at the first unanswered question.
  return { session, first: ids.find((id) => !(id in answers)) ?? ids[0] };
}

export function recordDaily(date: string, id: string, correct: boolean) {
  const cur = dailyStore.read();
  const answers = { ...(cur?.date === date ? cur.answers : {}), [id]: correct };
  dailyStore.write({ date, answers });
  const ids = dailyIds(date);
  if (ids.every((q) => q in answers)) {
    const s = streakStore.read();
    if (s.last !== date) streakStore.write({ last: date, count: s.last === dayBefore(date) ? s.count + 1 : 1 });
  }
}
