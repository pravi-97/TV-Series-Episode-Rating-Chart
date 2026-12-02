import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import Icon from './Icon';
import { catalog, useEpisodeRatings } from '../series';
import SeriesHero from './SeriesHero';
import PageTitle from './PageTitle';

const episodeType = PropTypes.shape({
  number: PropTypes.number.isRequired, title: PropTypes.string.isRequired,
  overview: PropTypes.string, score: PropTypes.number,
});
const scoreText = score => score == null ? 'Unrated' : score.toFixed(1);
const episodeNumber = number => String(number).padStart(2, '0');

export default function LineChart({ carousel }) {
  const { state, hash } = useLocation();
  const [params] = useSearchParams();
  const featured = carousel?.shows[carousel.index];
  const id = featured ? String(featured.id) : params.get('value');
  if (!id || !/^\d+$/.test(id) || (!featured && params.get('api') && params.get('api') !== 'tmdb')) {
    return <div className="notice"><PageTitle label="Series unavailable" /><h1>Series unavailable</h1><Link to="/">Browse featured series</Link></div>;
  }
  const series = featured || state?.series || catalog.find(show => String(show.id) === id);
  const name = series?.name || series?.original_name || params.get('title');
  const label = name ? `${name} episode ratings` : 'Series ratings';
  return <>
    <PageTitle label={hash === '#discover' ? 'Discover series' : label} />
    <SeriesDashboard id={id} series={series || { name: name || 'Series ratings' }} carousel={carousel} />
  </>;
}

LineChart.propTypes = { carousel: PropTypes.object };

function SeriesDashboard({ id, series, carousel }) {
  const { data, loading, error, retry } = useEpisodeRatings(id);
  return <>
    <SeriesHero series={series} count={data?.length} carousel={carousel} />
    {error && data && <p className="offline" role="status">Showing saved ratings. <button onClick={retry}>Refresh</button></p>}
    {loading ? <div className="notice" role="status">Loading episode ratings…</div> :
      error && !data ? <div className="notice" role="status"><h2>Episode ratings couldn’t load</h2><button className="button" onClick={retry}>Try again</button></div> :
      !data?.length ? <div className="notice"><h2>No episodes available yet</h2></div> :
      <Ratings key={`${id}-${data.length}`} episodes={data} />}
  </>;
}
SeriesDashboard.propTypes = { id: PropTypes.string.isRequired, series: PropTypes.object.isRequired, carousel: PropTypes.object };

function Ratings({ episodes }) {
  const rated = episodes.filter(ep => ep.score !== null);
  const best = rated.reduce((top, ep) => !top || ep.score > top.score ? ep : top, null);
  const average = rated.length ? rated.reduce((sum, ep) => sum + ep.score, 0) / rated.length : null;
  const [selected, setSelected] = useState((best?.number || 1) - 1);
  const [view, setView] = useState('chart');
  const [scale, setScale] = useState('auto');
  const episode = episodes[selected];

  return <section className="ratings" aria-label="Episode ratings">
    <div className="rating-card">
      <div className="chart-head">
        <h2>Episode ratings</h2>
        <div className="switcher" aria-label="Display mode">
          {['chart', 'list'].map(mode => <button key={mode} aria-pressed={mode === view} onClick={() => setView(mode)}><Icon name={mode} size={15} />{mode === 'chart' ? 'Chart' : 'List'}</button>)}
        </div>
      </div>
      {view === 'chart' && rated.length ? <>
        <div className="chart-controls">
          <div className="legend"><span><i />Episode score</span><span><i className="average-line" />Avg {scoreText(average)}</span></div>
          <label className="select-wrap scale"><select aria-label="Rating axis scale" value={scale} onChange={event => setScale(event.target.value)}><option value="auto">Auto scale</option><option value="full">0–10 scale</option></select><Icon name="chevron" size={13} /></label>
        </div>
        <Plot episodes={episodes} average={average} selected={selected} onSelect={setSelected} fullScale={scale === 'full'} />
      </> : view === 'chart' ? <p className="notice">These episodes haven’t been rated yet.</p> :
        <div className="table-scroll"><table><thead><tr><th>Episode</th><th>Title</th><th>Score</th></tr></thead>
          <tbody>{episodes.map((ep, index) => <tr key={ep.number} className={index === selected ? 'selected-row' : ''}><td>{episodeNumber(ep.number)}</td><td><button onClick={() => setSelected(index)}>{ep.title}</button></td><td>{scoreText(ep.score)}</td></tr>)}</tbody>
        </table></div>}
    </div>
    <aside className="detail">
      <div className="eyebrow"><Icon name="film" size={16} />Episode detail</div>
      <label className="select-wrap episode-select"><select aria-label="Choose episode" value={selected} onChange={event => setSelected(Number(event.target.value))}>{episodes.map((ep, index) => <option key={ep.number} value={index}>Episode {episodeNumber(ep.number)}</option>)}</select><Icon name="chevron" size={14} /></label>
      <h2>{episode.title}</h2>
      <div className="detail-score"><Icon name="star" size={22} /><strong>{scoreText(episode.score)}</strong>{episode.score !== null && <span>/ 10</span>}</div>
      {episode.overview && <EpisodeSynopsis key={episode.number} text={episode.overview} />}
      <div className="detail-foot">{best?.number === episode.number ? 'Highest-rated episode' : 'TMDB episode rating'}</div>
    </aside>
  </section>;
}
Ratings.propTypes = { episodes: PropTypes.arrayOf(episodeType).isRequired };

function EpisodeSynopsis({ text }) {
  const id = useId();
  const measure = useRef(null);
  const [overflows, setOverflows] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useLayoutEffect(() => {
    const paragraph = measure.current;
    function checkFit() {
      const style = getComputedStyle(paragraph);
      const limit = parseFloat(style.lineHeight) * Number(style.getPropertyValue('--preview-lines'));
      const tooTall = paragraph.getBoundingClientRect().height > limit + 1;
      setOverflows(tooTall);
      if (!tooTall) setExpanded(false);
    }
    checkFit();
    const observer = new ResizeObserver(checkFit);
    observer.observe(paragraph);
    return () => observer.disconnect();
  }, [text]);

  return <div className="synopsis" data-expanded={expanded}>
    <p className="synopsis-measure" ref={measure} aria-hidden="true">{text}</p>
    <p id={id} className="synopsis-text">{text}</p>
    {overflows && <button type="button" className="synopsis-toggle" aria-controls={id}
      aria-expanded={expanded} aria-label={expanded ? 'Collapse synopsis' : 'Expand synopsis'}
      onClick={() => setExpanded(open => !open)}>{expanded ? 'Show less' : '…'}</button>}
  </div>;
}
EpisodeSynopsis.propTypes = { text: PropTypes.string.isRequired };

function Plot({ episodes, average, selected, onSelect, fullScale }) {
  const container = useRef(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(160, entry.contentRect.width)));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  const left = 34, right = width - 12, top = 17, bottom = 185;
  const scores = episodes.filter(ep => ep.score !== null).map(ep => ep.score);
  const min = fullScale ? 0 : Math.max(0, Math.min(9, Math.floor(Math.min(...scores))));
  const max = fullScale ? 10 : Math.max(min + 1, Math.ceil(Math.max(...scores)));
  const x = index => episodes.length === 1 ? (left + right) / 2 : left + (right - left) * index / (episodes.length - 1);
  const y = score => bottom - (bottom - top) * (score - min) / (max - min);
  const points = [];
  let segment;
  episodes.forEach((ep, index) => {
    if (ep.score === null) { segment = null; return; }
    if (!segment) { segment = []; points.push(segment); }
    segment.push([x(index), y(ep.score)]);
  });
  const tickCount = Math.min(episodes.length, width < 470 ? 4 : 7);
  const xTicks = Array.from({ length: tickCount }, (_, i) => Math.round(i * (episodes.length - 1) / Math.max(1, tickCount - 1)));
  const ySteps = fullScale ? 5 : (max - min <= 2 ? (max - min) * 2 : Math.min(5, max - min));
  const yTicks = Array.from({ length: ySteps + 1 }, (_, i) => min + i * (max - min) / ySteps);
  const episode = episodes[selected];
  const labelX = Math.max(left, Math.min(right - 38, x(selected) - 19));
  const labelY = episode.score === null ? top : (y(episode.score) < top + 24 ? y(episode.score) + 12 : y(episode.score) - 30);
  function pick(event) {
    const pointer = event.clientX - container.current.getBoundingClientRect().left;
    onSelect(Math.max(0, Math.min(episodes.length - 1, Math.round((pointer - left) / (right - left) * (episodes.length - 1)))));
  }
  return <div className="plot" ref={container}>
    <svg viewBox={`0 0 ${width} 214`} role="img" aria-label={`Episode ratings range from ${scoreText(Math.min(...scores))} to ${scoreText(Math.max(...scores))}. Average ${scoreText(average)}. Use Choose episode or List for individual ratings.`} onPointerMove={event => { if (event.pointerType === 'mouse') pick(event); }} onClick={pick}>
      <defs><linearGradient id="score-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity=".26" /><stop offset="100%" stopColor="var(--accent)" stopOpacity=".015" /></linearGradient></defs>
      {yTicks.map(tick => <g key={tick}><line className="grid-line" x1={left} x2={right} y1={y(tick)} y2={y(tick)} /><text x={left - 10} y={y(tick) + 4} textAnchor="end">{Number(tick.toFixed(1))}</text></g>)}
      {points.map((part, i) => <g key={i}><path d={`M${part[0][0]},${bottom} L${part.join(' L')} L${part[part.length - 1][0]},${bottom} Z`} fill="url(#score-fill)" /><polyline points={part.join(' ')} className="score-line" /></g>)}
      <line className="mean" x1={left} x2={right} y1={y(average)} y2={y(average)} />
      {points.flatMap(part => part.length === 1 || episodes.length <= 45 ? part.map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="3" className="dot" />) : [])}
      <line className="cursor" x1={x(selected)} x2={x(selected)} y1={top} y2={bottom} />
      {episode.score !== null && <g>
        <circle cx={x(selected)} cy={y(episode.score)} r="9" className="halo" />
        <circle cx={x(selected)} cy={y(episode.score)} r="4.5" className="active-dot" />
        <rect x={labelX} y={labelY} width="38" height="20" rx="5" fill="var(--accent)" />
        <text className="score-label" x={labelX + 19} y={labelY + 14} textAnchor="middle">{scoreText(episode.score)}</text>
      </g>}
      {xTicks.map(index => <text key={index} x={x(index)} y="207" textAnchor="middle">{episodes[index].number}</text>)}
    </svg>
    <div className="axis-title">Episode</div>
  </div>;
}
Plot.propTypes = { episodes: PropTypes.arrayOf(episodeType).isRequired, average: PropTypes.number.isRequired, selected: PropTypes.number.isRequired, onSelect: PropTypes.func.isRequired, fullScale: PropTypes.bool.isRequired };
