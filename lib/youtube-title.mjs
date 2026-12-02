// Suggestions only: creators review the result before publishing a challenge.
export function suggestSongTitle(videoTitle) {
  let title = videoTitle.trim();
  title = title.replace(/\s*[([][^)\]]*(?:official|music video|lyric video|lyrics|visuali[sz]er|remaster|\b4k\b|\bhd\b)[^)\]]*[)\]]/gi, '');
  // Artist — Song is a common convention, but not a guarantee.
  const parts = title.split(/\s+[-–—]\s+/);
  if (parts.length === 2) title = parts[1];
  title = title.replace(/\s*[|]\s*(?:official|lyrics|lyric video|music video|audio).*$/i, '').trim();
  return (title || videoTitle.trim()).slice(0, 120);
}
export async function fetchYouTubeTitle(id, fetcher = fetch) {
  if (!/^[\w-]{11}$/.test(id || '')) throw new Error('Invalid YouTube video.');
  const url = new URL('https://www.youtube.com/oembed');
  url.searchParams.set('url', `https://www.youtube.com/watch?v=${id}`);
  url.searchParams.set('format', 'json');
  const response = await fetcher(url.toString(), { signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw new Error('YouTube could not provide a title. Enter the song name manually.');
  const data = await response.json();
  if (typeof data.title !== 'string' || !data.title.trim()) throw new Error('No title was available. Enter the song name manually.');
  const title = data.title.slice(0, 500);
  return { videoTitle: title, suggestedTitle: suggestSongTitle(title) };
}
