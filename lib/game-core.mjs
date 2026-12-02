export const STEPS = [0.5, 2, 5, 10, 15, 30, 60];
export const POINTS = [1000, 800, 600, 400, 250, 100, 50];
export const WRONG_GUESS_PENALTY = 100;
export function normalize(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}
export function matchesAnswer(guess, answer) {
  const a = Array.from(normalize(guess)), b = Array.from(normalize(answer));
  if (a.join('') === b.join('')) return true;
  // Keep short titles exact. Longer titles allow a small edit budget, including transpositions.
  const longest = Math.max(a.length, b.length);
  const budget = longest >= 8 ? 2 : longest >= 5 ? 1 : 0;
  if (!budget || Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > budget) return false;
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
  }
  const distance = rows[a.length][b.length];
  return distance <= budget && distance / longest <= 0.25;
}
export function validateSongs(songs) {
  if (!Array.isArray(songs) || songs.length < 1 || songs.length > 10) throw new Error('Add between 1 and 10 songs.');
  return songs.map(s => {
    if (!s || !/^[\w-]{11}$/.test(s.v) || !Number.isFinite(s.s) || s.s < 0 || s.s > 86400 ||
      typeof s.a !== 'string' || s.a.length > 120 || !s.a.split('/').every(a => normalize(a))) {
      throw new Error('Every song needs a valid YouTube video, starting time, and answer.');
    }
    return { v: s.v, s: s.s, a: s.a.trim() };
  });
}
export function initialState() { return { round: 0, step: -1, results: [], attempts: 0 }; }
export function summary(state, total) {
  return { round: state.round, step: state.step, total, complete: state.round >= total,
    wrongGuesses: state.attempts, availablePoints: Math.max(0, POINTS[Math.max(0, state.step)] - state.attempts * WRONG_GUESS_PENALTY),
    points: state.results.reduce((n, r) => n + r.points, 0),
    correct: state.results.filter(r => r.correct).length,
    seconds: state.results.reduce((n, r) => n + r.seconds, 0), results: state.results };
}
export function act(state, songs, action, value) {
  if (state.round >= songs.length) throw new Error('This challenge is already finished.');
  const song = songs[state.round];
  if (action === 'listen') {
    if (!Number.isInteger(value) || value < 0 || value >= STEPS.length) throw new Error('Choose one of the listening steps.');
    state.step = Math.max(state.step, value);
    return { clip: { v: song.v, s: song.s, d: STEPS[value] } };
  }
  if (!['guess', 'reveal'].includes(action)) throw new Error('Unknown game action.');
  if (action === 'guess' && (typeof value !== 'string' || value.length > 120 || !normalize(value))) throw new Error('Enter a song title.');
  if (action === 'guess' && state.step < 0) throw new Error('Listen to the clip before guessing.');
  state.attempts++;
  const correct = action === 'guess' && song.a.split('/').some(a => matchesAnswer(value, a));
  if (!correct && action === 'guess') return { incorrect: true, penalty: WRONG_GUESS_PENALTY };
  const wrongGuesses = state.attempts - 1;
  const result = { title: song.a.split('/')[0].trim(), correct, points: correct ? Math.max(0, POINTS[state.step] - wrongGuesses * WRONG_GUESS_PENALTY) : 0, wrongGuesses,
    seconds: state.step < 0 ? 0 : STEPS[state.step], attempts: state.attempts };
  state.results.push(result); state.round++; state.step = -1; state.attempts = 0;
  return { result, playback: { v: song.v, s: song.s } };
}
