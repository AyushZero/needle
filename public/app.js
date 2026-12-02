import { parseYouTube, timestamp, formatTime } from './parsing.mjs';
const $ = id => document.getElementById(id);
const STEPS = [0.5, 2, 5, 10, 15, 30, 60], POINTS = [1000, 800, 600, 400, 250, 100, 50];
let player, ready = false, playing = false, ticker, clip, session, challengeId, state, busy = false, roundEnded = false, savedName = null;
let playerLoading = false, activePlayback = false;
async function api(path, data) {
  const response = await fetch(path, data === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  let result;
  try { result = await response.json(); } catch { throw new Error('The server is unavailable. Please try again.'); }
  if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again.');
  return result;
}
function remember(key, value) { try { sessionStorage.setItem(key, value); } catch {} }
function recall(key) { try { return sessionStorage.getItem(key); } catch { return null; } }
function setBusy(value) {
  busy = value;
  $('game-panel').setAttribute('aria-busy', String(value));
  $('guess-button').textContent = value ? 'Please wait…' : 'Guess';
  for (const el of document.querySelectorAll('#steps button, #guess-button, #reveal, #next, #play, #record-play')) el.disabled = value;
}
function report(error, target = 'play-error') { $(target).textContent = error.message || String(error); }
function addSong() {
  if ($('song-list').children.length >= 10) return;
  const node = $('song-template').content.firstElementChild.cloneNode(true);
  const answerInput = node.querySelector('.answer');
  const titleStatus = document.createElement('p');
  titleStatus.className = 'hint title-status'; titleStatus.setAttribute('role', 'status');
  titleStatus.textContent = 'Paste a link to suggest the title, then review it below.';
  node.querySelector('.song-fields').before(titleStatus);
  let titleTimer, requestVersion = 0, lastVideo = null, autoTitle = '';
  node.querySelector('.youtube').addEventListener('input', () => {
    clearTimeout(titleTimer); const version = ++requestVersion;
    try {
      const parsed = parseYouTube(node.querySelector('.youtube').value);
      if (parsed.start !== null) {
        node.querySelector('.start').value = formatTime(parsed.start);
        node.querySelector('.timestamp-hint').textContent = `Starting point detected: ${formatTime(parsed.start)}. You can adjust it below.`;
      } else node.querySelector('.timestamp-hint').textContent = 'Choose a starting point below.';
      if (lastVideo === parsed.id && autoTitle) return;
      if (lastVideo !== parsed.id) {
        
        if (autoTitle && answerInput.value === autoTitle) answerInput.value = '';
        autoTitle = ''; lastVideo = parsed.id;
      }
      titleStatus.textContent = 'Looking up the song title…';
      titleTimer = setTimeout(async () => {
        try {
          const result = await api(`/api/youtube-title?v=${encodeURIComponent(parsed.id)}`);
          if (version !== requestVersion || !node.isConnected) return;
          if (!answerInput.value.trim()) {
            answerInput.value = result.suggestedTitle; autoTitle = result.suggestedTitle;  invalidateShare();
          }
          titleStatus.textContent = `YouTube: ${result.videoTitle}. Edit the song title below if needed.`;
        } catch {
          if (version === requestVersion && node.isConnected) titleStatus.textContent = 'Could not fetch a title. Enter the song name below.';
        }
      }, 400);
    } catch {
      lastVideo = null; 
      node.querySelector('.timestamp-hint').textContent = 'Timestamped links fill the start time automatically.';
      titleStatus.textContent = 'Paste a valid link to suggest the title, or enter it yourself.';
    }
  });
  node.querySelector('.remove-song').onclick = () => { node.remove(); updateCount(); invalidateShare(); };
  node.querySelector('.preview-song').onclick = () => {
    try { const song = readSong(node, false); clip = { ...song, d: 5 }; $('player-title').textContent = `Preview · song ${Array.from($('song-list').children).indexOf(node) + 1}`; playClip(); } catch (e) { report(e, 'error'); }
  };
  node.addEventListener('input', invalidateShare);
  $('song-list').append(node); updateCount(); invalidateShare();
}
function invalidateShare() { $('share').hidden = true; }
function updateCount() {
  const cards = Array.from($('song-list').children);
  cards.forEach((card, i) => { card.querySelector('.song-number').textContent = i + 1; card.querySelector('.remove-song').hidden = cards.length === 1; });
  $('song-count').textContent = `${cards.length} / 10 songs`;
  $('add-song').disabled = cards.length >= 10;
}
function readSong(card, requireAnswer = true) {
  const parsed = parseYouTube(card.querySelector('.youtube').value), start = timestamp(card.querySelector('.start').value), answer = card.querySelector('.answer').value.trim();
  if (requireAnswer && (!answer || !answer.split('/').every(a => /[\p{L}\p{N}]/u.test(a)))) throw new Error('Add a song title for every accepted answer.');
  return { v: parsed.id, s: start, a: answer };
}
$('add-song').onclick = addSong;
$('create-form').onsubmit = async event => {
  event.preventDefault(); $('error').textContent = ''; $('create-button').disabled = true; $('create-button').textContent = 'Creating challenge…';
  try {
    const songs = Array.from($('song-list').children, card => readSong(card));
    const result = await api('/api/challenges', { songs });
    const link = `${location.origin}/?c=${result.id}`;
    $('leaderboard-url').value = `${link}&view=leaderboard`; $('view-board').href = $('leaderboard-url').value;
    $('share-url').value = link; $('try').href = link; $('share').hidden = false;
    $('share').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (e) { report(e, 'error'); } finally { $('create-button').disabled = false; $('create-button').textContent = 'Create challenge'; }
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('share-url').value); $('copy').textContent = 'Copied!'; setTimeout(() => $('copy').textContent = 'Copy link', 1800); }
  catch { $('share-url').select(); $('error').textContent = 'Select and copy the link above.'; }
};
$('copy-board').onclick = async () => {
  try { await navigator.clipboard.writeText($('leaderboard-url').value); $('copy-board').textContent = 'Copied!'; setTimeout(() => $('copy-board').textContent = 'Copy leaderboard link', 1800); }
  catch { $('leaderboard-url').select(); $('error').textContent = 'Select and copy the leaderboard link above.'; }
};
function syncPlaybackControls() {
  const label = `${playing ? 'Pause' : 'Play'} ${clip?.d === null ? 'song' : 'clip'}`;
  for (const id of ['play', 'record-play']) {
    $(id).innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${playing ? '<path d="M5 4h5v16H5zM14 4h5v16h-5z"/>' : '<path d="M6 3.5v17L21 12z"/>'}</svg>`;
    $(id).setAttribute('aria-label', label);
    $(id).title = label;
  }
}
function stop() {
  activePlayback = false; playing = false; clearInterval(ticker); player?.pauseVideo?.();
  $('record').classList.remove('playing'); $('play').textContent = '▶'; $('play').setAttribute('aria-label', 'Replay clip');
  $('finish-play').textContent = 'Play song'; syncPlaybackControls();
}
function loadPlayer() {
  if (playerLoading) return; playerLoading = true;
  const script = document.createElement('script'); script.src = 'https://www.youtube.com/iframe_api';
  script.onerror = () => { playerLoading = false; report(new Error('YouTube could not load. Check your connection and try again.')); };
  document.head.append(script);
}
function playClip(startAt = clip?.s) {
  if (!clip) { report(new Error('Choose Preview on a song first.')); return; }
  if (!ready) { loadPlayer(); report(new Error('YouTube is loading. Tap play again in a moment.')); return; }
  stop(); $('play-error').textContent = ''; $('elapsed').textContent = '0:00'; $('progress').style.width = '0';
  const fullSong = clip.d === null;
  $('duration').textContent = fullSong ? 'Full song' : formatTime(clip.d);
  $('clip-display').textContent = fullSong ? 'Full song' : clip.d; $('clip-unit').textContent = fullSong ? '' : ' second clip';
  activePlayback = true;
  player.loadVideoById({ videoId: clip.v, startSeconds: fullSong ? startAt : clip.s, ...(!fullSong ? { endSeconds: clip.s + clip.d } : {}) });
  $('play-label').textContent = fullSong ? 'Enjoy the song' : 'Listen closely';
}
window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player('youtube-player', { height: 210, width: 360, playerVars: { playsinline: 1, origin: location.origin }, events: {
    onReady: () => { ready = true; player.getIframe().setAttribute('tabindex', '-1'); player.getIframe().setAttribute('title', 'Song audio playback'); $('play-label').textContent = 'Ready when you are'; },
    onStateChange: event => {
      if (event.data === 1) {
        if (!activePlayback || !clip) { player.pauseVideo(); return; }
        playing = true; $('record').classList.add('playing'); $('play').textContent = 'Ⅱ'; $('play').setAttribute('aria-label', 'Pause clip');
        $('finish-play').textContent = 'Pause song'; syncPlaybackControls();
        clearInterval(ticker);
        ticker = setInterval(() => {
          const time = player.getCurrentTime(), elapsed = Math.max(0, time - clip.s);
          const duration = clip.d === null ? Math.max(0, player.getDuration() - clip.s) : clip.d;
          $('progress').style.width = `${duration ? Math.min(100, elapsed / duration * 100) : 0}%`; $('elapsed').textContent = formatTime(duration ? Math.min(duration, elapsed) : elapsed);
          if (clip.d === null && duration) $('duration').textContent = formatTime(duration);
          if (clip.d !== null && (time >= clip.s + clip.d || time < clip.s - 0.25)) { stop(); $('play-label').textContent = 'Replay this clip'; }
        }, 25);
      } else if (event.data === 0 || event.data === 2) {
        playing = false; clearInterval(ticker); $('record').classList.remove('playing'); $('play').textContent = '▶';
        $('finish-play').textContent = event.data === 0 ? 'Replay song' : 'Play song'; syncPlaybackControls();
      }
    },
    onAutoplayBlocked: () => { stop(); report(new Error('Your browser paused playback. Tap the play button to start the clip.')); },
    onError: event => {
      stop(); console.warn('YouTube playback error', event.data);
      report(new Error(event.data === 153 ? 'YouTube could not verify this browser. Open this challenge in Chrome, Edge, or Safari and try again.' : 'This video cannot play here. It may be restricted or have embedding disabled. You can reveal it and continue.'));
    },
  } });
};
async function listen(step) {
  if (busy || roundEnded) return;
  if (!ready) { loadPlayer(); report(new Error('YouTube is loading. Try the listening button again in a moment.')); return; }
  setBusy(true); stop();
  try {
    const result = await api('/api/session', { session, action: 'listen', step });
    state = result.state; clip = result.clip; renderSteps(); playClip();
  } catch (e) { report(e); } finally { setBusy(false); }
}
$('play').onclick = () => {
  if (busy) return;
  if (playing) { stop(); return; }
  if (roundEnded && clip?.d === null) {
    const position = player?.getCurrentTime?.() || clip.s, duration = player?.getDuration?.() || 0;
    playClip(position >= clip.s && position < duration - 0.2 ? position : clip.s); return;
  }
  if (clip) playClip(); else if (session) listen(state.step < 0 ? 0 : state.step); else playClip();
};
$('record-play').onclick = () => $('play').onclick();
$('finish-play').onclick = () => $('play').onclick();
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target.closest('input, textarea, select, button, a, [contenteditable], [role="textbox"]')) return;
  if ((!clip && !session) || ($('game-panel').hidden && $('finish-playback').hidden)) return;
  event.preventDefault();
  if (!event.repeat) $('play').onclick();
});
function renderSteps() {
  $('steps').replaceChildren();
  STEPS.forEach((seconds, index) => {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = `${seconds}s`;
    button.setAttribute('aria-label', `${seconds} seconds, ${Math.max(0, POINTS[Math.max(index, state.step)] - (state.wrongGuesses || 0) * 100)} points available`);
    button.setAttribute('aria-pressed', String(index === state.step)); button.classList.toggle('selected', index === state.step);
    button.onclick = () => listen(index); button.disabled = busy; $('steps').append(button);
  });
  $('points-available').textContent = `${state.availablePoints.toLocaleString()} points available · −100 per wrong guess. Longer clips cost points. Replays are free.`;
}
function renderRound() {
  $('game-panel').classList.remove('song-revealed');
  $('game-panel').style.removeProperty('--song-art');
  roundEnded = false; clip = null; stop(); $('clip-unit').textContent = ' second clip';
  $('guess-form').hidden = false; $('listening').hidden = false; $('round-result').hidden = true;
  $('guess').value = ''; $('feedback').textContent = ''; $('play-error').textContent = '';
  $('round-label').textContent = `Song ${state.round + 1} of ${state.total}`; $('score-total').textContent = `${state.points.toLocaleString()} pts`;
  $('player-title').textContent = 'Guess the song'; $('clip-display').textContent = STEPS[Math.max(0, state.step)];
  $('player-note').textContent = 'Start small. Unlock more if you need it.'; $('play-label').textContent = `Listen to ${STEPS[Math.max(0, state.step)]} seconds`;
  $('elapsed').textContent = '0:00'; $('duration').textContent = formatTime(STEPS[Math.max(0, state.step)]); $('progress').style.width = '0';
  renderSteps();
}
async function answer(action) {
  if (busy || roundEnded) return;
  setBusy(true); $('feedback').textContent = '';
  const previousVideo = clip?.v, previousPosition = player?.getCurrentTime?.() || clip?.s || 0;
  stop();
  try {
    const response = await api('/api/session', { session, action, guess: $('guess').value }); state = response.state;
    if (response.incorrect) {
      $('feedback').textContent = `Not quite. −100 points for this song; ${state.availablePoints} still available. Try again.`;
      renderSteps(); if (clip) playClip(); return;
    }
    roundEnded = true; $('guess-form').hidden = true; $('listening').hidden = true; $('round-result').hidden = false;
    $('score-total').textContent = `${state.points.toLocaleString()} pts`;
    $('result-text').textContent = `${response.result.correct ? 'You got it!' : 'The song was'} ${response.result.title} · +${response.result.points} points${response.result.wrongGuesses ? ` · ${response.result.wrongGuesses} wrong ${response.result.wrongGuesses === 1 ? 'guess' : 'guesses'}` : ''}`;
    $('next').textContent = state.complete ? 'See your score' : 'Next song';
    $('play-error').textContent = ''; $('player-title').textContent = response.result.title;
    $('player-note').textContent = 'Keep listening, or move on whenever you’re ready.';
    clip = { ...response.playback, d: null };
    $('game-panel').style.setProperty('--song-art', `url("https://i.ytimg.com/vi/${clip.v}/mqdefault.jpg")`);
    $('game-panel').classList.add('song-revealed');
    playClip(previousVideo === clip.v ? Math.max(clip.s, previousPosition) : clip.s);
  } catch (e) { report(e); } finally { setBusy(false); }
}
$('guess-form').onsubmit = event => { event.preventDefault(); answer('guess'); };
$('reveal').onclick = () => answer('reveal');
$('next').onclick = () => state.complete ? showFinish() : renderRound();
function showFinish() {
  $('game-panel').hidden = true; $('finish').hidden = false; $('leaderboard').hidden = false;
  $('finish-playback').hidden = clip?.d !== null;
  $('finish-track').textContent = clip?.d === null ? state.results.at(-1).title : '';
  $('finish-play').textContent = playing ? 'Pause song' : 'Play song';
  $('headline').textContent = 'Mixtape complete.'; $('subtitle').textContent = 'A few seconds. A lot of music memories.';
  $('final-score').textContent = `${state.points.toLocaleString()} pts`;
  $('final-detail').textContent = `${state.correct} of ${state.total} songs guessed · ${state.seconds}s unlocked in total · ${state.total * 1000} possible points`;
  $('results-list').replaceChildren();
  state.results.forEach(result => {
    const row = document.createElement('li'), title = document.createElement('span'), points = document.createElement('strong');
    title.textContent = `${result.title} · ${result.seconds}s${result.correct ? '' : ' · revealed'}`; points.textContent = `${result.points} pts`; row.append(title, points); $('results-list').append(row);
  });
  $('save-form').hidden = !!savedName;
  if (savedName) $('save-status').textContent = `Saved as ${savedName}.`;
  loadBoard();
}
async function loadBoard() {
  $('board-status').textContent = 'Loading scores…'; $('refresh-board').disabled = true;
  try {
    const { scores } = await api(`/api/challenges/${challengeId}/leaderboard`);
    $('board-rows').replaceChildren(); $('board-table').hidden = !scores.length;
    $('board-status').textContent = scores.length ? '' : 'No scores yet. Share the challenge and check back after your friends finish.';
    scores.forEach((score, index) => {
      const row = document.createElement('tr');
      for (const value of [index + 1, score.name, `${score.correct}/${score.total}`, score.points.toLocaleString()]) {
        const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
      }
      $('board-rows').append(row);
    });
  } catch (e) { report(e, 'board-status'); } finally { $('refresh-board').disabled = false; }
}
$('refresh-board').onclick = loadBoard;
$('save-form').onsubmit = async event => {
  event.preventDefault(); $('save-button').disabled = true; $('save-button').textContent = 'Saving…'; $('save-error').textContent = '';
  try {
    const result = await api('/api/session', { session, action: 'save', name: $('name').value }); savedName = result.savedName;
    $('save-form').hidden = true; $('save-status').textContent = `Saved as ${savedName}. Nicely played.`; await loadBoard();
  } catch (e) { report(e, 'save-error'); } finally { $('save-button').disabled = false; $('save-button').textContent = 'Save score'; }
};
async function boot() {
  addSong();
  const boardOnly = new URLSearchParams(location.search).get('view') === 'leaderboard';
  if (!boardOnly) loadPlayer();
  challengeId = new URLSearchParams(location.search).get('c');
  try {
    if (!challengeId && location.hash.startsWith('#play=')) {
      const raw = location.hash.slice(6); if (raw.length > 4000) throw new Error('Invalid challenge link.');
      const old = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))));
      const result = await api('/api/challenges', { songs: [{ v: old.v, s: old.s, a: old.a }] });
      challengeId = result.id; history.replaceState(null, '', `/?c=${challengeId}`);
    }
    if (!challengeId) return;
    document.body.classList.add('challenge'); $('creator').hidden = true; $('creator-rules').hidden = true; $('score-strip').hidden = false;
    $('headline').textContent = 'How quickly can you name them?'; $('subtitle').textContent = 'Unlock longer clips when you need them. Fewer seconds earn more points.';
    setBusy(true);
    const challenge = await api(`/api/challenges/${challengeId}`);
    if (boardOnly) {
      $('game-panel').hidden = true; $('leaderboard').hidden = false;
      $('headline').textContent = 'Your mixtape’s leaderboard';
      $('subtitle').textContent = `${challenge.total} ${challenge.total === 1 ? 'song' : 'songs'}. See who recognised them fastest.`;
      $('board-play').href = `/?c=${challengeId}`; $('board-play').hidden = false;
      await loadBoard(); return;
    }
    session = recall(`needle:${challengeId}`);
    if (session) {
      const result = await api('/api/session', { session, action: 'status' });
      if (result.challenge !== challengeId) throw new Error('This saved session belongs to another challenge.');
      state = result.state; savedName = result.savedName;
    } else {
      const result = await api(`/api/challenges/${challengeId}/sessions`, {}); session = result.session; state = result.state; remember(`needle:${challengeId}`, session);
    }
    if (state.complete) showFinish(); else renderRound();
  } catch (e) { report(e, 'page-error'); if (challengeId) $('game-panel').hidden = true; }
  finally { setBusy(false); }
}
syncPlaybackControls();
boot();
