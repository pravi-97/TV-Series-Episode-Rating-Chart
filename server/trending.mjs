const CACHE_MS = 60 * 60 * 1000;
let shows;
let expiresAt = 0;

export async function trendingResponse(headers, authorization) {
  const responseHeaders = { ...headers, 'Content-Type': 'application/json' };
  if (Date.now() < expiresAt) {
    return { statusCode: 200, headers: responseHeaders, body: JSON.stringify({ shows, stale: false }) };
  }

  try {
    if (!authorization) throw new Error('Missing TMDB authorization');
    const response = await fetch('https://api.themoviedb.org/3/trending/tv/week?language=en-US', {
      headers: { Authorization: authorization, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('TMDB request failed');
    const { results } = await response.json();
    const ranked = results.filter(show => Number.isSafeInteger(show?.id) && show.id > 0 && typeof show.name === 'string' && show.name.trim());
    if (!ranked.length) throw new Error('Empty trending feed');

    shows = ranked;
    expiresAt = Date.now() + CACHE_MS;
    return { statusCode: 200, headers: responseHeaders, body: JSON.stringify({ shows, stale: false }) };
  } catch {
    if (shows) return { statusCode: 200, headers: responseHeaders, body: JSON.stringify({ shows, stale: true }) };
    return { statusCode: 503, headers: responseHeaders, body: JSON.stringify({ error: 'Trending series unavailable' }) };
  }
}
