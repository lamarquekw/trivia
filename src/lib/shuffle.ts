import type { Question, Text } from "./questions";

// Deterministic shuffling: the same seed always gives the same order, so a
// host screen, every player's phone and the server agree without sending
// the order around. True/False keeps its natural order.

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRandom(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Options in display order for this seed, and where the correct one ended up. */
export function arrange(q: Question, seed: string): { options: Text[]; answer: number } {
  if (q.type === "truefalse") return { options: q.options, answer: q.answer };
  const order = shuffle(
    q.options.map((_, i) => i),
    seededRandom(`${seed}:${q.id}`),
  );
  return { options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}
