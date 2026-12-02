# Needle — Guess the song

Create a challenge of 1–10 YouTube songs, each with its own starting point. Friends unlock 0.5–60 seconds of each song, guess the title, and save their total to a shared leaderboard.

## Run locally

Requires Node.js 22.13 or newer (Node 24 recommended for the SQLite-backed tests).

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_flimsy_quicksilver.sql
npm run dev
```

Apply each migration once to a new local database. Open the local URL printed by the dev server. Local game data stays separate from the hosted database.

## Playing and scoring

| Clip unlocked | Points for a correct answer |
| --- | --- |
| 0.5 seconds | 1,000 |
| 2 seconds | 800 |
| 5 seconds | 600 |
| 10 seconds | 400 |
| 15 seconds | 250 |
| 30 seconds | 100 |
| 60 seconds | 50 |

The longest clip unlocked sets the score. Replays are free, incorrect guesses do not advance the round, and revealing a song earns zero. The server calculates totals; the browser cannot submit a points value. Each completed game can save one named leaderboard entry. Equal scores are ordered by fewer seconds unlocked, then earlier submission.

Timestamp detection supports `t`, `start`, `time_continue`, and `#t=` with seconds, `1m30s`, or colon-separated times. Creators can still adjust the starting point manually.

Answers ignore case, spacing, punctuation, and accents. Minor spelling mistakes and adjacent letter swaps are accepted with a bounded edit distance. For example, `dolby wala` and `doldy wala` match `Dolby Walya`. Short titles stay stricter. Use `/` to add explicit alternatives.

Old `#play=` links are imported into the new challenge format. Identical song lists share the same challenge ID and leaderboard. Refreshing a game in the same tab restores its server-side progress.

## Source map

- `public/`: HTML, styles, browser game logic, and timestamp parsing.
- `lib/game-core.mjs`: answer matching and scoring rules.
- `lib/game-api.mjs`: persistent challenges, sessions, and leaderboard endpoints.
- `app/`: Vinext routes.
- `db/schema.ts` and `drizzle/`: schema and versioned migrations.
- `.openai/hosting.json`: Sites identity and D1 database binding.
- `DESIGN.md`: visual design system and the user's 21 design preferences.
- `AGENTS.md`: instructions for future work in this repository.

## Validate and publish

```sh
npm test
npm run build
```

Hosting uses a Cloudflare Worker and D1 through Sites. This version needs a server and database; static-only hosts cannot run the leaderboard API. The Sites build integration must be preserved. Generated `dist`, local databases, dependencies, and credentials are not committed.

This is a casual game, not a cheat-proof competition: a YouTube player can expose a video's identity, and players can start another session. Embedded videos must allow playback. Timing uses the YouTube player clock and a 25ms stop check; network buffering and browser scheduling can affect very short clips. YouTube errors and browser autoplay blocks have recovery messages.

Tests cover parsing, fuzzy answers, all scoring tiers, ten-round progression, score validation, duplicate saves, and challenge-specific leaderboards. The local browser flow has been verified through creation, guessing, completion, saving, and restoring a score. Actual playback depends on YouTube and browser restrictions.
