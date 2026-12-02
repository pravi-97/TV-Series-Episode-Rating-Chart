import { useEffect, useState, useSyncExternalStore } from 'react';
import catalog from './data/catalog.json';
import featuredEpisodes from './data/severance-episodes.json';
import otherFeaturedEpisodes from './data/featured-episodes.json';

export { catalog };
export const savedRatings = Object.fromEntries(
  Object.entries({ 95396: featuredEpisodes, ...otherFeaturedEpisodes })
    .map(([id, data]) => [id, readEpisodes(data)])
);

const genres = {
  18: 'Drama', 35: 'Comedy', 80: 'Crime', 9648: 'Mystery', 10765: 'Sci-Fi & Fantasy',
  10759: 'Action & Adventure', 16: 'Animation', 99: 'Documentary', 10751: 'Family',
  10762: 'Kids', 10763: 'News', 10764: 'Reality', 10766: 'Soap', 10767: 'Talk',
  10768: 'War & Politics', 37: 'Western',
};

export function genreNames(series) {
  return (series.genre_ids || []).map(id => genres[id]).filter(Boolean).slice(0, 2);
}

export function chartUrl(series) {
  const query = new URLSearchParams({ value: series.id, api: 'tmdb', title: series.name || series.original_name });
  return '/chart?' + query;
}

export function readEpisodes(data) {
  if (!Array.isArray(data?.ratingArray) || !Array.isArray(data.nameArray) ||
      data.ratingArray.length !== data.nameArray.length) {
    throw new Error('Episode ratings are unavailable.');
  }
  return data.ratingArray.map((value, index) => {
    const score = Number(value);
    return {
      number: index + 1,
      title: data.nameArray[index] || `Episode ${index + 1}`,
      overview: data.overViewArray?.[index] || '',
      score: Number.isFinite(score) && score > 0 && score <= 10 ? score : null,
    };
  });
}

export function readSeries(data) {
  if (!Array.isArray(data)) throw new Error('Search results are unavailable.');
  return data.filter(series => series && series.id && (series.name || series.original_name));
}

function seriesUrl(action, value) {
  const query = new URLSearchParams({ param1: action });
  if (value != null) query.set('param2', value);
  return 'https://evnybizsck.execute-api.ap-south-1.amazonaws.com/prod?' + query;
}

export function useSeriesRequest(action, value, parse, fallback = null) {
  return useJsonRequest(action ? seriesUrl(action, value) : null, parse, fallback);
}

const episodeCache = new Map();
const episodeListeners = new Set();

function subscribeEpisodes(listener) {
  episodeListeners.add(listener);
  return () => episodeListeners.delete(listener);
}

function updateEpisodes(id, entry) {
  episodeCache.set(id, entry);
  episodeListeners.forEach(listener => listener());
}

export async function preloadEpisodes(seriesId, retry = false) {
  if (seriesId == null) return;
  const id = String(seriesId);
  const previous = episodeCache.get(id);
  if (previous && !(retry && previous.error)) return;

  const fallback = savedRatings[id] || null;
  updateEpisodes(id, { data: fallback, loading: !fallback, error: false });
  try {
    const response = await fetch(seriesUrl('tmdb', id));
    if (!response.ok) throw new Error('Episode ratings unavailable');
    const data = readEpisodes(await response.json());
    updateEpisodes(id, { data, loading: false, error: false });
  } catch {
    updateEpisodes(id, { data: fallback, loading: false, error: true });
  }
}

export function useEpisodeRatings(seriesId) {
  const id = seriesId == null ? null : String(seriesId);
  const entry = useSyncExternalStore(subscribeEpisodes, () => episodeCache.get(id));
  useEffect(() => { void preloadEpisodes(id); }, [id]);
  const fallback = savedRatings[id] || null;
  return {
    ...(entry || { data: fallback, loading: !fallback, error: false }),
    retry: () => preloadEpisodes(id, true),
  };
}

export function useJsonRequest(url, parse, fallback = null) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('Request failed');
        const data = parse(await response.json());
        if (!controller.signal.aborted) setResult({ url, attempt, data, error: false, loading: false });
      } catch {
        if (!controller.signal.aborted) setResult({ url, attempt, data: fallback, error: true, loading: false });
      }
    }
    load();
    return () => controller.abort();
  }, [url, parse, fallback, attempt]);
  const current = result && result.url === url && result.attempt === attempt
    ? result : { data: fallback, error: false, loading: !fallback };
  return { ...current, retry: () => setAttempt(n => n + 1) };
}
