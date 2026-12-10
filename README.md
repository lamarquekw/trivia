# Trivia

A bilingual (English / Arabic) trivia game built with [Next.js](https://nextjs.org) (App Router, TypeScript, Tailwind CSS).

## Features

**Live games**
- The host picks a ready-made quiz (Quick 10, Science & Technology, History & Geography, Culture & Sport, or the Grand Challenge with every question).
- Players join on their phones with a 6-digit PIN or by scanning a QR code.
- Points depend on speed. The three fastest correct answers to each question get a bonus, and harder questions are worth more.
- Optional team mode: the host names 2–4 teams and players pick one when they join. A team's score is the average of its players' scores.
- Host controls: a time limit of 10, 20 or 30 seconds per question, pause and resume, skip a question, and remove a player.
- End-of-game report for the host: the hardest questions, average answer time, and a CSV download.

**Practice**
- Browse and search all questions, with filters for subject, difficulty and type.
- 10-question sessions.
- Optional 20-second timer that awards speed points.
- Daily challenge: the same 5 questions for everyone each day, with a streak.
- "Review my mistakes" replays the questions you got wrong.
- Share your result with the share sheet or by copying it.
- Extra English geography questions from [Open Trivia DB](https://opentdb.com), for practice only.

Practice progress is stored in the browser (localStorage).

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Locally, live games are kept in memory, so they work without any setup but are lost when the server restarts.

## Deploying live games (Vercel)

Live games need shared storage on Vercel, because each request can run on a different server instance. The app uses Upstash Redis through its REST API:

1. In the Vercel project, open **Storage** and add **Upstash for Redis** (from the Marketplace). Connect it to the project.
2. Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` to the project. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also work.
3. Redeploy.

Optional: set `NEXT_PUBLIC_SITE_URL` (for example `https://your-app.vercel.app`) so join links and QR codes always point at your main domain instead of a preview URL.

## AI quizzes (OpenRouter)

Hosts and players can type any topic and get an AI-written quiz in English and Arabic, for live games or practice. The questions are written on the server through [OpenRouter](https://openrouter.ai), so the API key never reaches the browser.

| Variable | Purpose |
|---|---|
| `OPENROUTER_API_KEY` | Required. Without it the AI options are hidden. |
| `OPENROUTER_MODEL` | Model to use. Default `google/gemma-4-31b-it:free`. |
| `OPENROUTER_FALLBACK_MODELS` | Comma-separated models to try, in order, when the main one is busy. Default: `meta/muse-ember-1.1:free`, `nvidia/nemotron-3.5-super-vl:free`, `nvidia/nemotron-3.5-lightning:free`, `openrouter/free`. Set `none` to turn fallbacks off. |

Locally, put the key in `.env.local`, which git ignores. On Vercel, add it under **Settings → Environment Variables**. Free models are rate-limited and can take a minute or more to write a quiz.

## Scripts

- `npm run dev`: start the development server
- `npm run build`: build for production
- `npm start`: run the production build
- `npm run lint`: run ESLint
