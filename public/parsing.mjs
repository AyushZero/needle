export function timestamp(value) {
  const text = String(value).trim();
  let seconds;
  if (/^\d+(?:\.\d+)?$/.test(text)) seconds = Number(text);
  else if (/^\d+(?::[0-5]\d){1,2}(?:\.\d+)?$/.test(text)) seconds = text.split(':').reduce((n, part) => n * 60 + Number(part), 0);
  else {
    const match = text.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?$/i);
    if (match && match[0]) seconds = Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
  }
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 86400) throw new Error('Use a start time like 0:30, 1:25, or 90 seconds.');
  return seconds;
}
export function parseYouTube(value) {
  let url;
  try { url = new URL(value.trim()); } catch { throw new Error('Paste a valid YouTube video link.'); }
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Paste a valid YouTube video link.');
  let id;
  if (url.hostname === 'youtu.be' || url.hostname === 'www.youtu.be') id = url.pathname.split('/')[1];
  else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname))
    id = url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  if (!/^[\w-]{11}$/.test(id || '')) throw new Error('Paste a valid YouTube video link.');
  const hash = new URLSearchParams(url.hash.slice(1));
  const start = url.searchParams.get('t') ?? url.searchParams.get('start') ?? url.searchParams.get('time_continue') ?? hash.get('t') ?? hash.get('start');
  return { id, start: start === null ? null : timestamp(start) };
}
export function formatTime(seconds) {
  const remainder = Math.round((seconds % 60) * 10) / 10;
  return `${Math.floor(seconds / 60)}:${String(remainder).padStart(remainder < 10 ? (String(remainder).includes('.') ? 4 : 2) : 1, '0')}`;
}
