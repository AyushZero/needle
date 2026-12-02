import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
test('Auto tracks system changes, explicit themes persist, and invalid preferences fall back', () => {
  const code = readFileSync(new URL('../public/appearance.js', import.meta.url), 'utf8');
  function boot(saved, dark) {
    const dataset = {}, events = {}, media = { matches: dark, addEventListener: (_, fn) => events.system = fn };
    runInNewContext(code, {
      localStorage: { getItem: () => saved }, matchMedia: () => media,
      document: { documentElement: { dataset }, getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} },
      addEventListener: (type, fn) => events[type] = fn,
    });
    return { dataset, media, events };
  }
  const auto = boot(null, true);
  assert.equal(auto.dataset.theme, 'dark');
  auto.media.matches = false; auto.events.system(); assert.equal(auto.dataset.theme, 'light');
  for (const mode of ['light', 'dark', 'gta-light', 'gta-dark']) {
    const explicit = boot(mode, true); explicit.media.matches = false; explicit.events.system(); assert.equal(explicit.dataset.theme, mode);
  }
  assert.equal(boot('invalid', false).dataset.themePreference, 'auto');
  auto.events.storage({ key: 'needle-theme', newValue: 'gta-dark' }); assert.equal(auto.dataset.theme, 'gta-dark');
});
import { parseYouTube, timestamp } from '../public/parsing.mjs';
import { act, initialState, STEPS, POINTS, validateSongs, matchesAnswer, summary } from '../lib/game-core.mjs';
import { handleAPI } from '../lib/game-api.mjs';
import { suggestSongTitle, fetchYouTubeTitle } from '../lib/youtube-title.mjs';
test('YouTube titles become editable suggestions without stripping meaningful subtitles', async () => {
  assert.equal(suggestSongTitle('Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)'), 'Never Gonna Give You Up');
  assert.equal(suggestSongTitle('Artist — Song Name [Official Audio]'), 'Song Name');
  assert.equal(suggestSongTitle('Song (Part II)'), 'Song (Part II)');
  assert.equal(suggestSongTitle('Dolby Walya | Official Music Video'), 'Dolby Walya');
  let requested;
  const result = await fetchYouTubeTitle('dQw4w9WgXcQ', async url => {
    requested = new URL(url); return Response.json({title:'Artist - Song (Official Video)'});
  });
  assert.equal(requested.hostname, 'www.youtube.com');
  assert.equal(requested.searchParams.get('url'), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(result.suggestedTitle, 'Song');
  await assert.rejects(fetchYouTubeTitle('https://example.com', () => { throw Error('must not fetch'); }), /Invalid YouTube/);
  await assert.rejects(fetchYouTubeTitle('dQw4w9WgXcQ', async () => new Response('', {status:404})), /manually/);
});
const song = { v: 'dQw4w9WgXcQ', s: 30, a: 'Héy Jude / Beatles Hey Jude' };
test('minor spelling, spacing, capitalization, accents, and transpositions are accepted', () => {
  for (const guess of ['dolby wala', 'doldy wala', 'DOLBY  WALYA', 'dolbywalya', 'dolby wlay a']) assert.equal(matchesAnswer(guess, 'Dolby Walya'), true, guess);
  assert.equal(matchesAnswer('HÉY, JUDE!', 'hey jude'), true);
  assert.equal(matchesAnswer('Hello', 'Halo'), false);
  assert.equal(matchesAnswer('one', 'on'), false);
  assert.equal(matchesAnswer('completely different', 'Dolby Walya'), false);
  assert.equal(matchesAnswer('dolby', 'Dolby Walya'), false);
});
test('YouTube copied timestamp formats, zero, and invalid hosts', () => {
  for (const [link, expected] of [
    ['https://youtu.be/dQw4w9WgXcQ?t=90', 90],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s', 90],
    ['https://youtube.com/watch?v=dQw4w9WgXcQ#t=1:30', 90],
    ['https://youtube.com/embed/dQw4w9WgXcQ?start=0', 0],
    ['https://youtube.com/shorts/dQw4w9WgXcQ?t=0.5', 0.5],
    ['https://youtu.be/dQw4w9WgXcQ?t=1h2m3s', 3723],
    ['https://youtu.be/dQw4w9WgXcQ', null],
  ]) assert.equal(parseYouTube(link).start, expected);
  assert.throws(() => parseYouTube('https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ'));
  assert.throws(() => timestamp('1:90'));
  assert.throws(() => timestamp('-2'));
  assert.equal(timestamp('1:30.5'), 90.5);
});
test('all listening levels score correctly; replay cannot restore points', () => {
  STEPS.forEach((_, index) => {
    const state = initialState();
    act(state, [song], 'listen', index);
    act(state, [song], 'listen', 0);
    const result = act(state, [song], 'guess', 'HEY, JUDE!');
    assert.equal(result.result.points, POINTS[index]);
    assert.equal(result.result.seconds, STEPS[index]);
    assert.throws(() => act(state, [song], 'guess', 'hey jude'));
  });
});
test('wrong guesses reduce the current song score, persist through replay, and never go below zero', () => {
  const state = initialState();
  act(state, [song], 'listen', 0);
  assert.throws(() => act(state, [song], 'guess', '   '));
  assert.equal(summary(state, 1).availablePoints, 1000);
  const wrong = act(state, [song], 'guess', 'wrong title');
  assert.equal(wrong.penalty, 100); assert.equal(wrong.playback, undefined);
  assert.equal(summary(state, 1).availablePoints, 900);
  act(state, [song], 'listen', 2); act(state, [song], 'listen', 0);
  assert.equal(summary(state, 1).availablePoints, 500);
  for (let i = 0; i < 8; i++) act(state, [song], 'guess', 'another wrong title');
  assert.equal(summary(state, 1).availablePoints, 0);
  const result = act(state, [song], 'guess', 'Hey Jude');
  assert.equal(result.result.points, 0); assert.equal(result.result.wrongGuesses, 9);
  assert.deepEqual(result.playback, { v: song.v, s: song.s });
  const revealed = act(initialState(), [song], 'reveal');
  assert.equal(revealed.result.points, 0); assert.deepEqual(revealed.playback, { v: song.v, s: song.s });
});
test('ten rounds, wrong answers, reveals, and boundaries', () => {
  const songs = validateSongs(Array.from({ length: 10 }, () => song));
  assert.throws(() => validateSongs([...songs, song]));
  assert.throws(() => validateSongs([]));
  const state = initialState();
  assert.throws(() => act(state, songs, 'guess', 'hey jude'));
  act(state, songs, 'listen', 0);
  assert.equal(act(state, songs, 'guess', 'wrong').incorrect, true);
  assert.equal(state.round, 0);
  const result = act(state, songs, 'reveal');
  assert.equal(result.result.points, 0);
  for (let i = 1; i < 10; i++) { act(state, songs, 'listen', 1); act(state, songs, 'guess', 'Beatles Hey Jude'); }
  assert.equal(state.round, 10); assert.equal(state.results.reduce((sum, r) => sum + r.points, 0), 7200);
});
function testDB() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../drizzle/0000_flimsy_quicksilver.sql', import.meta.url), 'utf8'));
  return { prepare(sql) {
    const statement = sqlite.prepare(sql);
    const bound = (args = []) => ({
      bind(...values) { return bound(values); },
      async first() { return statement.get(...args) ?? null; },
      async all() { return { results: statement.all(...args) }; },
      async run() { return { meta: { changes: Number(statement.run(...args).changes) } }; },
    });
    return bound();
  }, close: () => sqlite.close() };
}
test('shared leaderboard persists server-calculated scores and saves idempotently', async () => {
  const db = testDB();
  const call = async (path, data) => {
    const response = await handleAPI(new Request(`https://needle.test${path}`, data === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://needle.test' }, body: JSON.stringify(data),
    }), db);
    return { status: response.status, data: await response.json() };
  };
  try {
    const created = await call('/api/challenges', { songs: [song, { ...song, a: 'Second Song' }] });
    assert.equal(created.status, 200); const id = created.data.id;
    const info = await call(`/api/challenges/${id}`); assert.equal(info.data.songs, undefined);
    const session = (await call(`/api/challenges/${id}/sessions`, {})).data.session;
    const action = data => call('/api/session', { session, ...data });
    assert.equal((await action({ action: 'save', name: 'Too early', points: 999999 })).status, 400);
    await action({ action: 'listen', step: 2 });
    await action({ action: 'listen', step: 0 });
    const resumed = await action({ action: 'status' });
    assert.equal(resumed.data.state.step, 2, 'reload retains the longest unlocked clip');
    assert.equal((await action({ action: 'guess', guess: 'Wrong title' })).data.incorrect, true);
    assert.equal((await action({ action: 'status' })).data.state.round, 0, 'wrong guesses do not advance');
    await action({ action: 'guess', guess: 'Hey Jude', points: 999999 });
    const next = await action({ action: 'status' });
    assert.equal(next.data.state.round, 1);
    assert.equal(next.data.state.step, -1, 'new songs reset listening duration');
    assert.equal(next.data.state.points, 500, 'short replays cannot restore listening or wrong-guess penalties');
    assert.equal(next.data.state.availablePoints, 1000, 'new songs reset wrong-guess penalties');
    await action({ action: 'reveal' });
    assert.equal((await action({ action: 'reveal' })).status, 400, 'completed games cannot advance again');
    assert.equal((await action({ action: 'save', name: '<script>' })).status, 400);
    const concurrentSaves = await Promise.all([
      action({ action: 'save', name: 'Music fan', points: 999999 }),
      action({ action: 'save', name: 'Music fan', points: 999999 }),
    ]);
    assert.deepEqual(concurrentSaves.map(r => r.status), [200, 200]);
    await action({ action: 'save', name: 'Duplicate' });
    const board = (await call(`/api/challenges/${id}/leaderboard`)).data.scores;
    assert.equal(board.length, 1); assert.equal(board[0].name, 'Music fan'); assert.equal(board[0].points, 500);
    assert.equal(board[0].correct, 1); assert.equal(board[0].total, 2);
    const restored = await action({ action: 'status' }); assert.equal(restored.data.state.complete, true); assert.equal(restored.data.savedName, 'Music fan');
    const second = (await call('/api/challenges', { songs: [song] })).data.id;
    assert.equal((await call(`/api/challenges/${second}/leaderboard`)).data.scores.length, 0);
  } finally { db.close(); }
});
