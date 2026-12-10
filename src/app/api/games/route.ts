import { createGame, GameError } from "@/lib/server/game";

export async function POST(request: Request) {
  try {
    const { quizId, seen, seconds, teams } = (await request.json()) as {
      quizId?: string;
      seen?: unknown;
      seconds?: unknown;
      teams?: unknown;
    };
    // `seen`: questions this host has already played, so new games avoid repeats.
    const game = await createGame(String(quizId ?? ""), Array.isArray(seen) ? (seen as string[]) : [], {
      seconds: Number(seconds),
      teams: Array.isArray(teams) ? teams.map(String) : [],
    });
    return Response.json(game, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}

function errorResponse(e: unknown) {
  if (e instanceof GameError) return Response.json({ error: e.message }, { status: e.status });
  if (e instanceof SyntaxError) return Response.json({ error: "Bad request" }, { status: 400 });
  console.error(e);
  return Response.json({ error: "Server error" }, { status: 500 });
}
