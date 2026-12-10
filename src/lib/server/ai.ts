import "server-only";

import { randomBytes } from "node:crypto";
import { categories, type CategoryId, type Difficulty, type Question, type Text } from "../questions";

// AI-written quizzes on any topic, via OpenRouter (https://openrouter.ai).
//   OPENROUTER_API_KEY          required
//   OPENROUTER_MODEL            default google/gemma-4-31b-it:free
//   OPENROUTER_FALLBACK_MODELS  comma list tried in order when the main model is busy;
//                               default DEFAULT_FALLBACKS ("none" to disable)

const API = "https://openrouter.ai/api/v1/chat/completions";
export const DEFAULT_MODEL = "google/gemma-4-31b-it:free";
// Free models that answered fastest with valid quiz JSON when tested; the
// openrouter/free router is last because it can pick slow reasoning models.
const DEFAULT_FALLBACKS = [
  "meta/muse-ember-1.1:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "openrouter/free",
];
const MAX_TOPIC = 80;
export const AI_MIN = 5;
export const AI_MAX = 15;

export class AiError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

export const aiConfigured = () => Boolean(process.env.OPENROUTER_API_KEY);

function models() {
  const main = process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL;
  const raw = process.env.OPENROUTER_FALLBACK_MODELS?.trim() || DEFAULT_FALLBACKS.join(",");
  const fallbacks = raw.toLowerCase() === "none" ? [] : raw.split(",").map((m) => m.trim()).filter(Boolean);
  return [main, ...fallbacks.filter((m) => m !== main)];
}

export const cleanTopic = (raw: unknown) =>
  String(raw ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/["`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TOPIC);

function prompt(topic: string, count: number) {
  const cats = categories.map((c) => c.id).join(", ");
  return `You write family-friendly trivia quizzes in English and Modern Standard Arabic.

Topic: "${topic}"

Write exactly ${count} multiple-choice questions about this topic. Rules:
- Every fact must be accurate and well established. Avoid questions whose answer changes over time.
- Each question has exactly 4 short options; exactly one is correct; the wrong ones are plausible.
- Mix difficulties: about a third each of "easy", "medium" and "hard".
- No two questions ask the same thing.
- "ar" is a natural Arabic translation of "en" (names and numbers may stay as they are).
- "category" is the closest of: ${cats}.
- "explanation" is one or two sentences on why the answer is right.
- If the topic is not suitable for a family quiz, use general knowledge questions instead.

Reply with JSON only, no other text, in this shape:
{"questions":[{"category":"science","difficulty":"easy","question":{"en":"...","ar":"..."},"options":[{"en":"...","ar":"..."},{"en":"...","ar":"..."},{"en":"...","ar":"..."},{"en":"...","ar":"..."}],"correct":0,"explanation":{"en":"...","ar":"..."}}]}`;
}

const isText = (v: unknown): v is Text =>
  !!v &&
  typeof (v as Text).en === "string" &&
  typeof (v as Text).ar === "string" &&
  (v as Text).en.trim() !== "" &&
  (v as Text).ar.trim() !== "";
const trimText = (v: Text, max: number): Text => ({ en: v.en.trim().slice(0, max), ar: v.ar.trim().slice(0, max) });

/** Pull the JSON object out of a reply that may be wrapped in a code fence or chatter. */
function parseReply(content: string): unknown {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) throw new AiError("The AI reply had no quiz in it");
  try {
    return JSON.parse(content.slice(start, end + 1));
  } catch {
    throw new AiError("The AI reply was not valid JSON");
  }
}

/** Keep only well-formed questions, in the app's Question shape. */
export function toQuestions(data: unknown, count: number): Question[] {
  const list = (data as { questions?: unknown[] })?.questions;
  if (!Array.isArray(list)) throw new AiError("The AI reply had no questions");
  const batch = randomBytes(4).toString("hex");
  const seen = new Set<string>();
  const out: Question[] = [];
  for (const raw of list) {
    const r = raw as Record<string, unknown>;
    if (!isText(r.question) || !Array.isArray(r.options) || r.options.length !== 4) continue;
    if (!r.options.every(isText)) continue;
    const options = (r.options as Text[]).map((o) => trimText(o, 120));
    if (new Set(options.map((o) => o.en.toLowerCase())).size !== 4) continue;
    const correct = Number(r.correct);
    if (!Number.isInteger(correct) || correct < 0 || correct > 3) continue;
    const question = trimText(r.question as Text, 300);
    const key = question.en.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const difficulty: Difficulty = ["easy", "medium", "hard"].includes(String(r.difficulty))
      ? (r.difficulty as Difficulty)
      : "medium";
    const category: CategoryId = categories.some((c) => c.id === r.category) ? (r.category as CategoryId) : "science";
    out.push({
      id: `ai-${batch}-${out.length}`,
      category,
      difficulty,
      type: "multiple",
      question,
      options,
      answer: correct,
      ...(isText(r.explanation) ? { explanation: trimText(r.explanation, 400) } : {}),
      source: "ai",
    });
    if (out.length >= count) break;
  }
  return out;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function ask(model: string, topic: string, count: number) {
  const res = await fetch(API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "X-Title": "Trivia",
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages: [{ role: "user", content: prompt(topic, count) }],
    }),
    // Leave time for the fallbacks within the route's limit.
    signal: AbortSignal.timeout(90_000),
  });
  const data = (await res.json().catch(() => null)) as {
    model?: string;
    error?: { message?: string };
    choices?: { message?: { content?: string } }[];
  } | null;
  if (!res.ok || data?.error) {
    // 429 = rate-limited: retrying soon rarely helps, so callers move to the next model.
    if (res.status === 429) throw new AiError("rate-limited", 429);
    const busy = res.status >= 500 || (data?.error && res.ok);
    throw new AiError(data?.error?.message ?? `OpenRouter error ${res.status}`, busy ? 503 : 502);
  }
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new AiError("The AI returned an empty reply", 503);
  return { content, model: data?.model ?? model };
}

/**
 * Writes `count` bilingual questions about `topic`. Tries the main model (with
 * a short retry when it is busy), then each fallback model.
 */
export async function generateQuiz(rawTopic: unknown, rawCount: unknown = 10) {
  if (!aiConfigured()) throw new AiError("AI quizzes are not set up (OPENROUTER_API_KEY is missing)", 501);
  const topic = cleanTopic(rawTopic);
  if (topic.length < 2) throw new AiError("Type a topic first", 400);
  const count = Math.min(AI_MAX, Math.max(AI_MIN, Math.round(Number(rawCount) || 10)));

  let last: unknown;
  for (const model of models()) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const started = Date.now();
        const reply = await ask(model, topic, count);
        console.info(`AI quiz: ${reply.model} answered in ${Math.round((Date.now() - started) / 1000)}s`);
        const questions = toQuestions(parseReply(reply.content), count);
        if (questions.length < Math.min(AI_MIN, count)) throw new AiError("The AI wrote too few usable questions", 503);
        return { topic, questions, model: reply.model };
      } catch (e) {
        last = e;
        console.warn(`AI quiz: ${model} attempt ${attempt + 1} failed: ${(e as Error).message}`);
        // Busy or malformed reply: retry once; rate-limited, timed out, bad key or unknown model: next model.
        if (!(e instanceof AiError) || e.status !== 503) break;
        await sleep(2000);
      }
    }
  }
  if (last instanceof AiError && (last.status === 503 || last.status === 429)) {
    throw new AiError("The AI is busy right now. Please try again in a minute.", 503);
  }
  console.error("AI quiz failed", last);
  throw new AiError("Could not write a quiz right now. Please try again.", 502);
}
