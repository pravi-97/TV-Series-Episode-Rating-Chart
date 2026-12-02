import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import SearchBar from './SearchBar';
import FindSeries from './FindSeries';
import LineChart from './components/LineChart';
import Icon from './components/Icon';
import PageTitle from './components/PageTitle';
import { catalog, preloadEpisodes, readSeries, useEpisodeRatings, useSeriesRequest } from './series';
import { RecentReleases } from './components/RecentReleases';

const SLIDE_DURATION_MS = 2000;

function readTrending(feed) {
  const shows = readSeries(feed?.shows);
  if (!shows.length) throw new Error('Empty trending feed');
  return { shows, stale: feed.stale === true };
}

function Layout() {
  const [selectedId, setSelectedId] = useState(null);
  const [lastShownId, setLastShownId] = useState(null);
  const [autoRotate, setAutoRotate] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const dashboard = useRef(null);
  const { pathname, search, hash } = useLocation();
  const value = new URLSearchParams(search).get('value');
  const home = pathname === '/';
  const feed = useSeriesRequest('trending', null, readTrending);
  const shows = feed.data?.shows || catalog;
  const selectedIndex = Math.max(0, shows.findIndex(show => show.id === selectedId));
  const targetId = shows[selectedIndex].id;
  const targetChart = useEpisodeRatings(home && !feed.loading ? targetId : null);
  const lastIndex = shows.findIndex(show => show.id === lastShownId);
  const index = targetChart.loading && lastIndex >= 0 ? lastIndex : selectedIndex;
  useEffect(() => {
    if (home && !feed.loading && !targetChart.loading) setLastShownId(targetId);
  }, [home, feed.loading, targetId, targetChart.loading]);
  useEffect(() => {
    if (home && !feed.loading && shows.length > 1) {
      void preloadEpisodes(shows[(index + 1) % shows.length].id);
    }
  }, [home, feed.loading, shows, index]);
  const carousel = {
    shows, index, label: feed.data ? 'Trending this week on TMDB' : 'Featured picks',
    onSelect: next => setSelectedId(shows[next].id),
    autoRotate,
    onToggleRotation: () => setAutoRotate(enabled => !enabled),
  };
  useEffect(() => {
    if (hash === '#discover') document.getElementById('discover')?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, search, hash]);
  useEffect(() => {
    if (!home || feed.loading || targetChart.loading || !autoRotate || shows.length < 2) return;
    const timer = window.setInterval(() => {
      if (document.hidden || dashboard.current?.querySelector('.hero-slide:hover, .ratings:hover, .ratings:focus-within')) return;
      setSelectedId(shows[(index + 1) % shows.length].id);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [home, feed.loading, targetChart.loading, autoRotate, shows, index]);

  return <>
    <SearchBar key={pathname + search} />
    <main className="shell">
      <Routes>
        <Route path="/" element={feed.loading ? <><PageTitle /><p className="notice" role="status">Loading trending series…</p></> : <>
          {(feed.error || feed.data?.stale) && <p className="feed-status" role="status">
            {feed.error ? 'Trending is unavailable. Showing featured picks.' : 'Showing the last available TMDB trending list.'}
            {' '}<button onClick={feed.retry}>Retry</button>
          </p>}
          <div ref={dashboard}><LineChart carousel={carousel} /></div>
        </>} />
        <Route path="/chart" element={<LineChart key={search} />} />
        <Route path="/find" element={<FindSeries key={search} />} />
        <Route path="*" element={<div className="notice"><PageTitle label="Page unavailable" /><h1>Page unavailable</h1><Link to="/">Browse series</Link></div>} />
      </Routes>
      <RecentReleases feed={feed} currentId={pathname === '/chart' ? value : null} />
    </main>
    <footer className="shell"><span className="footer-mark"><Icon name="plot" /> Plotline</span><span>Ratings and imagery from TMDB</span><a href="#top">Back to top</a></footer>
  </>;
}

export default function App() {
  return <BrowserRouter><Layout /></BrowserRouter>;
}
