import type { NextRequest } from "next/server";
import {
  advance,
  endGame,
  GameError,
  joinGame,
  kickPlayer,
  setPaused,
  skipQuestion,
  submitAnswer,
  view,
} from "@/lib/server/game";
import type { Phase } from "@/lib/game-types";

// Identity travels in headers, never in the URL.
const ids = (req: NextRequest) => ({
  playerId: req.headers.get("x-player-id") ?? undefined,
  hostKey: req.headers.get("x-host-key") ?? undefined,
});

export async function GET(req: NextRequest, ctx: RouteContext<"/api/games/[pin]">) {
  try {
    const { pin } = await ctx.params;
    return Response.json(await view(pin, ids(req)), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}

type Body =
  | { action: "join"; name: string; team?: string }
  | { action: "answer"; choice: number }
  | { action: "advance"; from: Phase; qIndex: number }
  | { action: "pause"; paused: boolean }
  | { action: "skip"; qIndex: number }
  | { action: "kick"; playerId: string }
  | { action: "end" };

export async function POST(req: NextRequest, ctx: RouteContext<"/api/games/[pin]">) {
  try {
    const { pin } = await ctx.params;
    const body = (await req.json()) as Body;
    const { playerId, hostKey } = ids(req);
    if (body.action === "join") {
      return Response.json(await joinGame(pin, String(body.name ?? ""), body.team ? String(body.team) : undefined), {
        status: 201,
      });
    }
    if (body.action === "answer") {
      if (!playerId) throw new GameError("Join the game first", 403);
      return Response.json(await submitAnswer(pin, playerId, Number(body.choice)));
    }
    // Everything else is a host control.
    if (!hostKey) throw new GameError("Only the host can do that", 403);
    switch (body.action) {
      case "advance":
        await advance(pin, hostKey, body.from, Number(body.qIndex));
        break;
      case "pause":
        await setPaused(pin, hostKey, Boolean(body.paused));
        break;
      case "skip":
        await skipQuestion(pin, hostKey, Number(body.qIndex));
        break;
      case "kick":
        await kickPlayer(pin, hostKey, String(body.playerId ?? ""));
        break;
      case "end":
        await endGame(pin, hostKey);
        break;
      default:
        throw new GameError("Unknown action");
    }
    return Response.json(await view(pin, { hostKey }));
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
