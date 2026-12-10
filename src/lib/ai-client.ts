"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Question } from "./questions";

/** Whether the server has an OpenRouter key (null while checking). */
export function useAiAvailable() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let stop = false;
    fetch("/api/ai/quiz", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => !stop && setOk(Boolean(d.configured)))
      .catch(() => !stop && setOk(false));
    return () => {
      stop = true;
    };
  }, []);
  return ok;
}

// ---- the practice set written by AI, kept in this browser ----
export type AiSet = { topic: string; questions: Question[]; model?: string };
const KEY = "trivia:ai-set";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: AiSet | null } | null = null;

function read(): AiSet | null {
  const raw = localStorage.getItem(KEY);
  if (!cache || cache.raw !== raw) {
    let value: AiSet | null = null;
    try {
      value = raw ? (JSON.parse(raw) as AiSet) : null;
    } catch {}
    cache = { raw, value };
  }
  return cache.value;
}

function write(v: AiSet | null) {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export const useAiSet = () => useSyncExternalStore(subscribe, read, () => null);
export const clearAiSet = () => write(null);

/** Asks the server to write a practice set and keeps it in this browser. */
export async function generatePracticeSet(topic: string, count: number): Promise<AiSet> {
  const res = await fetch("/api/ai/quiz", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, count }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not write the quiz");
  write(data as AiSet);
  return data as AiSet;
}
