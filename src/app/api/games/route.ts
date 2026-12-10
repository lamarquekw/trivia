import { createGame, GameError } from "@/lib/server/game";
import { AiError, generateQuiz } from "@/lib/server/ai";

// Writing an AI quiz on a free model can take a minute or more.
export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const { quizId, seen, seconds, teams, ai } = (await request.json()) as {
      quizId?: string;
      seen?: unknown;
      seconds?: unknown;
      teams?: unknown;
      ai?: { topic?: unknown; count?: unknown };
    };
    // AI quiz: the server writes the questions itself; clients never send question content.
    const custom = quizId === "ai" ? await generateQuiz(ai?.topic, ai?.count) : null;
    // `seen`: questions this host has already played, so new games avoid repeats.
    const game = await createGame(String(quizId ?? ""), Array.isArray(seen) ? (seen as string[]) : [], {
      seconds: Number(seconds),
      teams: Array.isArray(teams) ? teams.map(String) : [],
      ...(custom ? { ai: { topic: custom.topic, questions: custom.questions } } : {}),
    });
    return Response.json({ ...game, model: custom?.model }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}

function errorResponse(e: unknown) {
  if (e instanceof GameError || e instanceof AiError) return Response.json({ error: e.message }, { status: e.status });
  if (e instanceof SyntaxError) return Response.json({ error: "Bad request" }, { status: 400 });
  console.error(e);
  return Response.json({ error: "Server error" }, { status: 500 });
}
