"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { GameView } from "./game-types";

const POLL_MS = 1000;

export type Ids = { playerId?: string; hostKey?: string };

function headers(ids: Ids): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (ids.playerId) h["x-player-id"] = ids.playerId;
  if (ids.hostKey) h["x-host-key"] = ids.hostKey;
  return h;
}

export async function api<T>(pin: string, ids: Ids, body?: object): Promise<T> {
  const res = await fetch(`/api/games/${pin}`, {
    method: body ? "POST" : "GET",
    headers: headers(ids),
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Request failed");
  return data as T;
}

/** Polls the game once a second. `offset` = server clock minus this device's clock. */
export function useGame(pin: string, ids: Ids | null) {
  const [game, setGame] = useState<GameView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const offset = useRef(0);
  const idKey = ids ? `${ids.playerId ?? ""}|${ids.hostKey ?? ""}` : null;

  const apply = useCallback((g: GameView) => {
    offset.current = g.serverNow - Date.now();
    setGame(g);
    setError(null);
  }, []);

  useEffect(() => {
    if (idKey === null) return;
    const [playerId, hostKey] = idKey.split("|");
    const me = { playerId: playerId || undefined, hostKey: hostKey || undefined };
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const g = await api<GameView>(pin, me);
        if (!stop) apply(g);
      } catch (e) {
        if (!stop) setError((e as Error).message);
      }
      if (!stop) timer = setTimeout(tick, POLL_MS);
    };
    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [pin, idKey, apply]);

  return { game, error, apply, offset };
}

/** Seconds left on the current question, updated 4× a second. */
export function useCountdown(game: GameView | null, offset: { current: number }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  if (!game || game.phase !== "question" || now === 0) return null;
  // While paused the clock stands still at the moment the host paused.
  const at = game.pausedAt ?? now + offset.current;
  const left = game.questionStartedAt + game.timeLimitMs - at;
  return Math.max(0, Math.ceil(left / 1000));
}

// ---- identity kept in localStorage per game ----
const noop = () => () => {};
export function useStored(key: string): string | null | undefined {
  // undefined = not read yet (server render), null = nothing stored
  return useSyncExternalStore(
    noop,
    () => localStorage.getItem(key),
    () => undefined,
  );
}
export const hostKeyFor = (pin: string) => `trivia-live:host:${pin}`;
export const playerKeyFor = (pin: string) => `trivia-live:player:${pin}`;

// Public address players should use. Vercel deployment links (the "Visit" button,
// preview URLs) are behind Vercel's login, so a QR code made on one of them sent
// players to a Vercel sign-in page. Order: NEXT_PUBLIC_SITE_URL if set, then the
// production domain Vercel exposes at build time, otherwise the current address.
const PUBLIC_SITE =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`
    : "");

function joinOrigin() {
  const here = window.location.origin;
  // Local testing keeps its own address; any Vercel address uses the public site.
  if (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(here)) return here;
  if (here.endsWith(".vercel.app")) return (PUBLIC_SITE || here).replace(/\/$/, "");
  return here; // a custom domain is already public
}

/** Origin for the join link and QR code: always an address players can open without a login. */
export function useOrigin() {
  return useSyncExternalStore(noop, joinOrigin, () => "");
}
