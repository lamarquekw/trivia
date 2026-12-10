import { aiConfigured, AiError, DEFAULT_MODEL, generateQuiz } from "@/lib/server/ai";

// Writing an AI quiz on a free model can take a minute or more.
export const maxDuration = 300;

/** Whether AI quizzes are available, so the screens can hide the option when they aren't. */
export async function GET() {
  return Response.json(
    { configured: aiConfigured(), model: process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** A practice set: { topic, count? } -> { topic, questions, model }. */
export async function POST(request: Request) {
  try {
    const { topic, count } = (await request.json()) as { topic?: unknown; count?: unknown };
    return Response.json(await generateQuiz(topic, count));
  } catch (e) {
    if (e instanceof AiError) return Response.json({ error: e.message }, { status: e.status });
    if (e instanceof SyntaxError) return Response.json({ error: "Bad request" }, { status: 400 });
    console.error(e);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
