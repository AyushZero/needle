# Needle — Guess the song

Create a challenge of 1–10 YouTube songs, each with its own starting point. Friends unlock 0.5–60 seconds of each song, guess the title, and save their total to a shared leaderboard.

[Play Needle](https://needle-song-challenge.glossyghat.chatgpt.site/) · [Visual design guide](DESIGN.md)

## Screenshots

### Build a challenge

Add songs, detect timestamps from pasted YouTube links, and preview each starting point. The original sage/lime palette, DM Sans and Manrope typography, vinyl logo, and spinning record are preserved.

![Needle challenge builder with song inputs and vinyl record preview](docs/screenshots/challenge-builder.jpg)

### Guess the songs

Start with half a second, unlock longer clips when needed, and earn more points for recognizing songs sooner.

![Needle guessing screen with listening lengths, score, vinyl record, and answer input](docs/screenshots/guessing-game.jpg)

Screenshots show the published application, captured on December 2, 2026.

## How to play

Use the header's appearance button for **Light**, **Dark**, or **Auto** (follows your system, including changes while the page is open). Hover over or click **GTAVI** to reveal its pastel-sunset Light and neon-night Dark variants to the right. Your selection is saved on this browser and carries across challenge links.

1. Paste a YouTube video link. If it includes a timestamp, the start time fills automatically.
2. Review the suggested song title from YouTube, and edit it if needed. You can add alternative answers separated by `/`. If lookup fails, enter the title yourself.
3. Add up to 10 songs, preview them, and create a challenge link.
4. Share the link. Players choose how much of each song to hear, then guess or reveal it.
5. Finish all songs and save a name and score to that challenge's leaderboard.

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

The longest clip unlocked sets the base score. Each wrong guess subtracts **100 points from that song**, down to zero. Replays are free; incorrect guesses replay the unlocked clip without advancing the round. Revealing a song earns zero. The server calculates totals; the browser cannot submit a points value. Each completed game can save one named leaderboard entry. Equal scores are ordered by fewer seconds unlocked, then earlier submission.

After a correct answer or reveal, the song continues from the listening position without the clip limit. Pause or resume it, or move to the next song whenever you want. The final song can keep playing on the results screen. There is no visible YouTube-player toggle. Browser autoplay restrictions may require another tap on Play.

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

Tests cover timestamp parsing, fuzzy answers, all scoring tiers, ten-round progression, and challenge-specific leaderboards. They also verify that shorter replays cannot restore points after a reload, each new song resets the listening limit, unfinished games cannot submit a score, and simultaneous saves create only one entry per completed game.

The browser flow has been verified through creation, guessing, completion, saving, and restoring a score. Published YouTube playback was checked at a selected timestamp and stopped after the selected five-second preview. Video availability and browser playback restrictions still depend on YouTube and the browser.

After creating a challenge, use **View leaderboard** or copy its separate leaderboard link. The `?c=…&view=leaderboard` page shows scores without starting a game; use Refresh to fetch the latest entries.
