import { validateSongs, initialState, summary, act } from './game-core.mjs';
import { fetchYouTubeTitle } from './youtube-title.mjs';
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const idPattern = /^[a-f0-9]{32}$/;
async function body(request) {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new Error('Send JSON data.');
  const raw = await request.text();
  if (raw.length > 16000) throw new Error('Request is too large.');
  return JSON.parse(raw);
}
export async function handleAPI(request, db) {
  try {
    const url = new URL(request.url), path = url.pathname;
    if (path === '/api/youtube-title' && request.method === 'GET') {
      try { return json(await fetchYouTubeTitle(url.searchParams.get('v'))); }
      catch { return json({ error: 'Could not fetch the YouTube title. Enter and confirm the song name manually.' }, 422); }
    }
    if (!db) return json({ error: 'The leaderboard is temporarily unavailable. Please try again.' }, 503);
    if (request.method === 'POST' && request.headers.get('origin') && request.headers.get('origin') !== url.origin) return json({ error: 'Use this site to submit your game.' }, 403);
    if (path === '/api/challenges' && request.method === 'POST') {
      const songs = validateSongs((await body(request)).songs), encoded = JSON.stringify(songs);
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(encoded));
      const id = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
      await db.prepare('INSERT OR IGNORE INTO challenges (id, songs, created) VALUES (?, ?, ?)').bind(id, encoded, Date.now()).run();
      return json({ id, total: songs.length });
    }
    const match = path.match(/^\/api\/challenges\/([a-f0-9]{32})(?:\/(sessions|leaderboard))?$/);
    if (match) {
      const [, id, resource] = match;
      const challenge = await db.prepare('SELECT songs FROM challenges WHERE id = ?').bind(id).first();
      if (!challenge) return json({ error: 'Challenge not found. Check the link or ask your friend for a new one.' }, 404);
      const songs = JSON.parse(challenge.songs);
      if (!resource && request.method === 'GET') return json({ id, total: songs.length });
      if (resource === 'sessions' && request.method === 'POST') {
        const session = crypto.randomUUID().replaceAll('-', '');
        const state = initialState();
        await db.prepare('INSERT INTO sessions (id, challenge, state, revision, created) VALUES (?, ?, ?, 0, ?)').bind(session, id, JSON.stringify(state), Date.now()).run();
        return json({ session, state: summary(state, songs.length) });
      }
      if (resource === 'leaderboard' && request.method === 'GET') {
        const rows = await db.prepare('SELECT name, points, correct, total, seconds, created FROM scores WHERE challenge = ? ORDER BY points DESC, seconds ASC, created ASC LIMIT 50').bind(id).all();
        return json({ scores: rows.results });
      }
    }
    if (path === '/api/session' && request.method === 'POST') {
      const input = await body(request);
      if (typeof input.session !== 'string' || !idPattern.test(input.session)) throw new Error('Invalid game session.');
      const row = await db.prepare('SELECT s.*, c.songs FROM sessions s JOIN challenges c ON c.id = s.challenge WHERE s.id = ?').bind(input.session).first();
      if (!row) return json({ error: 'Game session not found. Start the challenge again.' }, 404);
      const state = JSON.parse(row.state), songs = JSON.parse(row.songs);
      if (input.action === 'status') {
        const saved = await db.prepare('SELECT name FROM scores WHERE session = ?').bind(input.session).first();
        return json({ challenge: row.challenge, state: summary(state, songs.length), savedName: saved?.name || null });
      }
      if (input.action === 'save') {
        if (state.round !== songs.length) throw new Error('Finish every song before saving your score.');
        const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
        if (name.length < 2 || name.length > 24 || /[\p{C}<>]/u.test(name)) throw new Error('Use a name of 2–24 letters, numbers, or ordinary symbols.');
        const result = summary(state, songs.length);
        await db.prepare('INSERT OR IGNORE INTO scores (session, challenge, name, points, correct, total, seconds, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(input.session, row.challenge, name, result.points, result.correct, result.total, result.seconds, Date.now()).run();
        const saved = await db.prepare('SELECT name FROM scores WHERE session = ?').bind(input.session).first();
        return json({ savedName: saved.name });
      }
      const result = act(state, songs, input.action, input.action === 'listen' ? input.step : input.guess);
      const update = await db.prepare('UPDATE sessions SET state = ?, revision = revision + 1 WHERE id = ? AND revision = ?')
        .bind(JSON.stringify(state), input.session, row.revision).run();
      if (!update.meta.changes) return json({ error: 'Your game changed in another tab. Reload to continue.' }, 409);
      return json({ ...result, state: summary(state, songs.length) });
    }
    return json({ error: 'Not found.' }, 404);
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: 'Invalid request data.' }, 400);
    if (error.message?.includes('D1_') || error.message?.includes('SQLITE')) {
      console.error('Game database request failed', error);
      return json({ error: 'Could not save your game. Please try again.' }, 503);
    }
    return json({ error: error.message || 'Something went wrong. Please try again.' }, 400);
  }
}
