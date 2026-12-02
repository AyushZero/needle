# Needle — Guess the song

A minimal song guessing game. Pick a YouTube video, set a timestamp and clip length, enter the accepted song title, and share a challenge link with friends.

## Run locally

Requires Python 3:

```sh
python -m http.server 5173 --directory dist
```

Open http://localhost:5173. No build step or package installation is needed.

## How it works

- YouTube's iframe player plays the selected snippet.
- Challenge data travels in the URL fragment; no database is required.
- Answers ignore capitalization, punctuation, spaces, and accents. Separate alternative answers with `/`.
- This is a casual game: challenge data is encoded, not encrypted, and the YouTube player can reveal the song.
- Videos must allow embedding. YouTube restrictions and browser playback policies can affect playback.

## Project files

- `dist/index.html`: page structure
- `dist/style.css`: responsive styles
- `dist/app.js`: playback, challenge links, and guessing
- `.openai/hosting.json`: existing Sites deployment configuration

Deploy `dist` with any static web host. GitHub repository visibility does not change the existing Sites website's access settings.

## Validation

```sh
node --check dist/app.js
```

JavaScript syntax and core parsing/link logic have been checked. End-to-end YouTube playback has not yet been verified in a browser.
