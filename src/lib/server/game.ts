import "server-only";

import { randomBytes, randomInt } from "node:crypto";
import { getQuestion, type Question, type Text } from "../questions";
import { drawQuestions, getQuiz, POINTS_MULTIPLIER, QUESTION_SECONDS, TIMER_CHOICES } from "../quizzes";
import { arrange } from "../shuffle";
import type { GameView, Phase, PlayerReport, QuestionReport, RankedPlayer, RankedTeam } from "../game-types";
import { hashToObject, kv } from "./kv";

// Key layout (all keys expire after TTL):
//   g:{pin}            game state JSON, written by the host only
//   g:{pin}:p          hash playerId -> {id,name,team}
//   g:{pin}:n          hash lower-case name -> playerId (keeps nicknames unique)
//   g:{pin}:a:{i}      hash playerId -> {choice,correct,points,ms} for question i
//   g:{pin}:h          host heartbeat
// Players only ever add hash fields (HSETNX), so concurrent answers never overwrite each other.

const TTL = 6 * 60 * 60; // seconds
const GRACE_MS = 1500; // network allowance after the timer ends
const MAX_PLAYERS = 200;
export const MAX_TEAMS = 4;
// The host screen refreshes a heartbeat key on every poll. If the host is gone
// this long (closed the tab, lost connection), the game ends for everyone.
const HOST_GONE_SEC = 5 * 60;

type State = {
  pin: string;
  quizId: string;
  hostKey: string;
  /** This game's questions, drawn at random when it was created. */
  questionIds: string[];
  phase: Phase;
  qIndex: number;
  questionStartedAt: number;
  timeLimitMs: number;
  /** Team names; empty = everyone plays for themselves. */
  teams: string[];
  /** Set while the host has paused the current question. */
  pausedAt: number | null;
  /** Question indexes the host skipped: not scored. */
  skipped: number[];
  /** AI-written questions for this game only (quizId "ai"). */
  custom?: Question[];
  title?: Text;
  /** Ended by the host's End button or because the host left, not by finishing all questions. */
  endedEarly?: boolean;
};

type Player = { id: string; name: string; team?: string };
/** `ms` = time taken to answer; `points` = speed points before any bonus. */
type Answer = { choice: number; correct: boolean; points: number; ms?: number };

/** Extra points for the 1st, 2nd and 3rd fastest correct answers to each question. */
export const SPEED_BONUS = [300, 200, 100];

/** Speed points: 1000 for an instant correct answer, falling to 200 at the buzzer. */
function speedPoints(elapsed: number, limit: number) {
  const ratio = Math.min(1, Math.max(0, elapsed / limit));
  return Math.round(1000 - 800 * ratio);
}

/** Each player's total for one question (speed points + fastest bonus), and the fastest players. */
function scoreQuestion(answers: Record<string, Answer>, multiplier = 1) {
  const fastest = Object.entries(answers)
    .filter(([, a]) => a.correct)
    .sort(([, a], [, b]) => (a.ms ?? Infinity) - (b.ms ?? Infinity))
    .slice(0, SPEED_BONUS.length);
  const bonus = new Map(fastest.map(([pid], i) => [pid, Math.round(SPEED_BONUS[i] * multiplier)]));
  const totals = new Map(Object.entries(answers).map(([pid, a]) => [pid, a.points + (bonus.get(pid) ?? 0)]));
  return { totals, bonus, fastest: fastest.map(([pid, a]) => ({ pid, ms: a.ms ?? 0 })) };
}

export class GameError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

const key = (pin: string, ...parts: (string | number)[]) => ["g", pin, ...parts].join(":");

async function load(pin: string): Promise<State> {
  if (!/^\d{6}$/.test(pin)) throw new GameError("Game not found", 404);
  const [raw] = await kv.run([["GET", key(pin)]]);
  if (!raw) throw new GameError("Game not found", 404);
  const s = JSON.parse(raw as string) as State;
  s.teams ??= [];
  s.pausedAt ??= null;
  s.skipped ??= [];
  return s;
}

async function loadAsHost(pin: string, hostKey: string) {
  const s = await load(pin);
  if (s.hostKey !== hostKey) throw new GameError("Only the host can do that", 403);
  return s;
}

async function save(s: State) {
  await kv.run([["SET", key(s.pin), JSON.stringify(s), "EX", TTL]]);
}

const cleanName = (raw: string, max = 20) => raw.replace(/\s+/g, " ").trim().slice(0, max);

export async function createGame(
  quizId: string,
  seen: string[] = [],
  opts: { seconds?: number; teams?: string[]; ai?: { topic: string; questions: Question[] } } = {},
) {
  const quiz = getQuiz(quizId);
  if (!quiz && !opts.ai) throw new GameError("Unknown quiz");
  const seconds = (TIMER_CHOICES as readonly number[]).includes(Number(opts.seconds))
    ? Number(opts.seconds)
    : QUESTION_SECONDS;
  const teams: string[] = [];
  for (const raw of opts.teams ?? []) {
    const name = cleanName(String(raw));
    if (name && !teams.some((t) => t.toLowerCase() === name.toLowerCase())) teams.push(name);
  }
  if (teams.length > MAX_TEAMS) throw new GameError(`At most ${MAX_TEAMS} teams`);
  if (teams.length === 1) throw new GameError("Add at least 2 teams");

  const hostKey = randomBytes(16).toString("hex");
  const questionIds = opts.ai
    ? opts.ai.questions.map((q) => q.id)
    : drawQuestions(quiz!, new Set(seen.filter((x) => typeof x === "string").slice(0, 500)));
  for (let attempt = 0; attempt < 10; attempt++) {
    const pin = String(randomInt(100000, 1000000));
    const state: State = {
      pin,
      quizId: opts.ai ? "ai" : quizId,
      hostKey,
      ...(opts.ai ? { custom: opts.ai.questions, title: { en: opts.ai.topic, ar: opts.ai.topic } } : {}),
      phase: "lobby",
      qIndex: -1,
      questionIds,
      questionStartedAt: 0,
      timeLimitMs: seconds * 1000,
      teams,
      pausedAt: null,
      skipped: [],
    };
    const [ok] = await kv.run([["SET", key(pin), JSON.stringify(state), "NX", "EX", TTL]]);
    if (ok) {
      await kv.run([["SET", key(pin, "h"), "1", "EX", HOST_GONE_SEC]]);
      return { pin, hostKey, questionIds };
    }
  }
  throw new GameError("Could not allocate a PIN, try again", 503);
}

export async function joinGame(pin: string, rawName: string, rawTeam?: string) {
  const s = await load(pin);
  if (s.phase === "finished") throw new GameError("This game has ended", 409);
  const name = cleanName(rawName);
  if (name.length < 2) throw new GameError("Nickname must be at least 2 characters");
  let team: string | undefined;
  if (s.teams.length) {
    team = s.teams.find((t) => t === rawTeam);
    if (!team) throw new GameError("Choose your team");
  }
  const [count] = await kv.run([["HLEN", key(pin, "p")]]);
  if (Number(count) >= MAX_PLAYERS) throw new GameError("This game is full", 409);

  const id = randomBytes(8).toString("hex");
  const [claimed] = await kv.run([["HSETNX", key(pin, "n"), name.toLowerCase(), id]]);
  if (!claimed) throw new GameError("That nickname is taken in this game", 409);
  await kv.run([
    ["HSETNX", key(pin, "p"), id, JSON.stringify({ id, name, team } satisfies Player)],
    ["EXPIRE", key(pin, "p"), TTL],
    ["EXPIRE", key(pin, "n"), TTL],
  ]);
  return { playerId: id, name, team };
}

/** Host control: remove a player. Their answers stop counting and their nickname is freed. */
export async function kickPlayer(pin: string, hostKey: string, playerId: string) {
  await loadAsHost(pin, hostKey);
  const [raw] = await kv.run([["HGETALL", key(pin, "p")]]);
  const entry = hashToObject(raw)[playerId];
  if (!entry) return;
  const p = JSON.parse(entry) as Player;
  await kv.run([
    ["HDEL", key(pin, "p"), playerId],
    ["HDEL", key(pin, "n"), p.name.toLowerCase()],
  ]);
}

/** Host control: pause or resume the running question (the timer stops while paused). */
export async function setPaused(pin: string, hostKey: string, paused: boolean) {
  const s = await loadAsHost(pin, hostKey);
  if (s.phase !== "question") return;
  const now = Date.now();
  if (paused && !s.pausedAt) {
    if (now >= s.questionStartedAt + s.timeLimitMs) return; // already over
    s.pausedAt = now;
  } else if (!paused && s.pausedAt) {
    s.questionStartedAt += now - s.pausedAt;
    s.pausedAt = null;
  } else return;
  await save(s);
}

function moveOn(s: State) {
  s.pausedAt = null;
  if (s.qIndex + 1 >= s.questionIds.length) {
    s.phase = "finished";
  } else {
    s.qIndex += 1;
    s.phase = "question";
    s.questionStartedAt = Date.now();
  }
}

/** Host control: skip the current question (not scored) and go straight to the next one. */
export async function skipQuestion(pin: string, hostKey: string, qIndex: number) {
  const s = await loadAsHost(pin, hostKey);
  if (s.qIndex !== qIndex || s.phase !== "question") return;
  s.skipped = [...new Set([...s.skipped, s.qIndex])];
  moveOn(s);
  await save(s);
}

/** A question of this game: its own AI questions first, then the built-in bank. */
const lookup = (s: State, id: string | undefined) =>
  id ? s.custom?.find((q) => q.id === id) ?? getQuestion(id) ?? null : null;

function questionFor(s: State) {
  return lookup(s, s.questionIds[s.qIndex]);
}

export async function submitAnswer(pin: string, playerId: string, choice: number) {
  const s = await load(pin);
  if (s.phase !== "question") throw new GameError("Not accepting answers now", 409);
  if (s.pausedAt) throw new GameError("The game is paused", 409);
  const elapsed = Date.now() - s.questionStartedAt;
  if (elapsed > s.timeLimitMs + GRACE_MS) throw new GameError("Time is up", 409);
  const [rawPlayer] = await kv.run([["HGETALL", key(pin, "p")]]);
  if (!hashToObject(rawPlayer)[playerId]) throw new GameError("Unknown player", 403);
  const q = questionFor(s);
  if (!q || !Number.isInteger(choice) || choice < 0 || choice >= q.options.length)
    throw new GameError("Invalid choice");

  // Options are shown shuffled (seeded by the PIN), so compare in display order.
  const correct = choice === arrange(q, s.pin).answer;
  // The faster the correct answer, the more points (plus a bonus for the 3 fastest, added when scored).
  const points = correct ? Math.round(speedPoints(elapsed, s.timeLimitMs) * POINTS_MULTIPLIER[q.difficulty]) : 0;
  const answer: Answer = { choice, correct, points, ms: Math.max(0, elapsed) };
  const aKey = key(pin, "a", s.qIndex);
  const [stored] = await kv.run([
    ["HSETNX", aKey, playerId, JSON.stringify(answer)],
    ["EXPIRE", aKey, TTL],
  ]);
  if (!stored) throw new GameError("You already answered", 409);
  return { ok: true };
}

/** Host control: end the game now for everyone; players see the final results. */
export async function endGame(pin: string, hostKey: string) {
  const s = await loadAsHost(pin, hostKey);
  if (s.phase === "finished") return;
  s.phase = "finished";
  s.pausedAt = null;
  s.endedEarly = true;
  await save(s);
}

/** Host control: start, reveal early, next question, finish. */
// `from` and `qIndex` are what the host screen showed when the button was pressed,
// so a double click cannot skip a question, and a question that already closed
// itself (timer / everyone answered) moves straight on.
export async function advance(pin: string, hostKey: string, from: Phase, qIndex: number) {
  const s = await loadAsHost(pin, hostKey);
  if (s.qIndex !== qIndex) return;
  if (s.phase === "question" && from !== "reveal") {
    s.phase = "reveal";
    s.pausedAt = null;
  } else if (s.phase !== "finished") {
    moveOn(s);
  }
  await save(s);
}

function rankPlayers(players: Player[], scores: Map<string, number>): RankedPlayer[] {
  const ranked = players
    .map((p) => ({ id: p.id, name: p.name, team: p.team, score: scores.get(p.id) ?? 0, rank: 0 }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  ranked.forEach((p, i) => (p.rank = i > 0 && p.score === ranked[i - 1].score ? ranked[i - 1].rank : i + 1));
  return ranked;
}

/** Team score = average of its members' scores, so bigger teams don't win just by size. */
function rankTeams(teams: string[], ranked: RankedPlayer[]): RankedTeam[] {
  const out = teams
    .map((name) => {
      const members = ranked.filter((p) => p.team === name);
      const score = members.length ? Math.round(members.reduce((n, p) => n + p.score, 0) / members.length) : 0;
      return { name, score, members: members.length, rank: 0 };
    })
    .sort((a, b) => b.score - a.score || b.members - a.members);
  out.forEach((t, i) => (t.rank = i > 0 && t.score === out[i - 1].score ? out[i - 1].rank : i + 1));
  return out;
}

/** Everything a host or player screen needs, in one read. */
export async function view(pin: string, opts: { playerId?: string; hostKey?: string }): Promise<GameView> {
  const s = await load(pin);
  const now = Date.now();
  const isHost = Boolean(opts.hostKey && opts.hostKey === s.hostKey);
  const answerKeys = Array.from({ length: Math.max(0, s.qIndex + 1) }, (_, i) => key(pin, "a", i));
  const [hostAlive, rawPlayers, ...rawAnswers] = await kv.run([
    // The host's own poll keeps the heartbeat alive; everyone else just reads it.
    isHost ? ["SET", key(pin, "h"), "1", "EX", HOST_GONE_SEC] : ["GET", key(pin, "h")],
    ["HGETALL", key(pin, "p")],
    ...answerKeys.map((k) => ["HGETALL", k]),
  ]);
  // Host gone for HOST_GONE_SEC: end the game so players aren't left waiting.
  if (!hostAlive && s.phase !== "finished") {
    s.phase = "finished";
    s.endedEarly = true;
    s.pausedAt = null;
    await save(s);
  }

  const players = Object.values(hashToObject(rawPlayers)).map((v) => JSON.parse(v) as Player);
  const inGame = new Set(players.map((p) => p.id));
  // Answers from removed players no longer count.
  const answersByQ = rawAnswers.map((r) => {
    const o = hashToObject(r);
    return Object.fromEntries(
      Object.entries(o)
        .filter(([pid]) => inGame.has(pid))
        .map(([k, v]) => [k, JSON.parse(v) as Answer]),
    );
  });
  const current = s.qIndex >= 0 ? answersByQ[s.qIndex] ?? {} : {};
  const answeredCount = Object.keys(current).length;
  const skipped = new Set(s.skipped);

  // Lazily close the question when time runs out or everyone has answered (never while paused).
  let phase = s.phase;
  if (
    phase === "question" &&
    !s.pausedAt &&
    (now > s.questionStartedAt + s.timeLimitMs || (players.length > 0 && answeredCount >= players.length))
  ) {
    phase = "reveal";
  }
  const showResults = phase === "reveal" || phase === "finished";

  // Scores count the current question only once it has been revealed; skipped questions never count.
  const counted = showResults ? answersByQ : answersByQ.slice(0, Math.max(0, s.qIndex));
  const scores = new Map(players.map((p) => [p.id, 0]));
  const correctCount = new Map(players.map((p) => [p.id, 0]));
  const answeredBy = new Map(players.map((p) => [p.id, 0]));
  const multiplierAt = (i: number) => {
    const qq = lookup(s, s.questionIds[i]);
    return qq ? POINTS_MULTIPLIER[qq.difficulty] : 1;
  };
  counted.forEach((qa, i) => {
    if (skipped.has(i)) return;
    for (const [pid, pts] of scoreQuestion(qa, multiplierAt(i)).totals) scores.set(pid, (scores.get(pid) ?? 0) + pts);
    for (const [pid, a] of Object.entries(qa)) {
      answeredBy.set(pid, (answeredBy.get(pid) ?? 0) + 1);
      if (a.correct) correctCount.set(pid, (correctCount.get(pid) ?? 0) + 1);
    }
  });
  const currentSkipped = skipped.has(s.qIndex);
  const currentScore = scoreQuestion(currentSkipped ? {} : current, s.qIndex >= 0 ? multiplierAt(s.qIndex) : 1);
  const names = new Map(players.map((p) => [p.id, p.name]));

  const ranked = rankPlayers(players, scores);
  const teams = s.teams.length ? rankTeams(s.teams, ranked) : [];

  const q = questionFor(s);
  let distribution: number[] | null = null;
  if (showResults && q && s.qIndex >= 0) {
    distribution = q.options.map(() => 0);
    for (const a of Object.values(current)) distribution[a.choice] += 1;
  }

  const me = opts.playerId ? ranked.find((p) => p.id === opts.playerId) : undefined;
  const myAnswer = me ? current[me.id] : undefined;

  let report: GameView["report"] = null;
  if (isHost && phase === "finished") {
    // Questions that were actually asked (a game ended early stops part-way).
    const questions: QuestionReport[] = s.questionIds.slice(0, answersByQ.length).map((questionId, i) => {
      const qa = Object.values(answersByQ[i] ?? {});
      const times = qa.map((a) => a.ms).filter((ms): ms is number => typeof ms === "number");
      return {
        qIndex: i,
        questionId,
        text: lookup(s, questionId)?.question ?? { en: questionId, ar: questionId },
        skipped: skipped.has(i),
        answered: qa.length,
        correct: qa.filter((a) => a.correct).length,
        avgMs: times.length ? Math.round(times.reduce((n, ms) => n + ms, 0) / times.length) : null,
      };
    });
    const playerRows: PlayerReport[] = ranked.map((p) => ({
      name: p.name,
      team: p.team,
      score: p.score,
      correct: correctCount.get(p.id) ?? 0,
      answered: answeredBy.get(p.id) ?? 0,
    }));
    report = { questions, players: playerRows };
  }

  return {
    pin,
    quizId: s.quizId,
    title: s.title ?? null,
    phase,
    qIndex: s.qIndex,
    total: s.questionIds.length,
    questionId: q?.id ?? null,
    current: q
      ? {
          question: q.question,
          options: arrange(q, s.pin).options,
          difficulty: q.difficulty,
          type: q.type,
          explanation: showResults ? q.explanation ?? null : null,
        }
      : null,
    serverNow: now,
    questionStartedAt: s.questionStartedAt,
    timeLimitMs: s.timeLimitMs,
    pausedAt: phase === "question" ? s.pausedAt : null,
    skipped: currentSkipped,
    playerCount: players.length,
    answeredCount,
    players: phase === "lobby" ? ranked : showResults ? ranked.slice(0, 10) : [],
    teamNames: s.teams,
    teams,
    distribution,
    answer: showResults && q ? arrange(q, s.pin).answer : null,
    fastest: showResults
      ? currentScore.fastest.map((f) => ({ name: names.get(f.pid) ?? "?", ms: f.ms, bonus: currentScore.bonus.get(f.pid) ?? 0 }))
      : [],
    you: me
      ? {
          id: me.id,
          name: me.name,
          team: me.team,
          score: me.score,
          rank: me.rank,
          answered: Boolean(myAnswer),
          correctCount: correctCount.get(me.id) ?? 0,
          last:
            showResults && myAnswer && !currentSkipped
              ? {
                  choice: myAnswer.choice,
                  correct: myAnswer.correct,
                  points: currentScore.totals.get(me.id) ?? 0,
                  bonus: currentScore.bonus.get(me.id) ?? 0,
                  ms: myAnswer.ms ?? null,
                }
              : null,
        }
      : null,
    isHost,
    endedEarly: Boolean(s.endedEarly),
    report,
  };
}
