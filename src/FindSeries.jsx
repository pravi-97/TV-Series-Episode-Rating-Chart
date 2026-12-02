import PropTypes from 'prop-types';
import { Link, useSearchParams } from 'react-router-dom';
import { catalog, chartUrl, readSeries, useSeriesRequest } from './series';
import Icon from './components/Icon';
import placeholder from './images/No-Image-Placeholder.png';
import PageTitle from './components/PageTitle';

export default function FindSeries() {
  const [params] = useSearchParams();
  const title = params.get('value')?.trim();
  return <>
    <PageTitle label={title ? `Search results for “${title}”` : 'Search for a series'} />
    {title ? <Results title={title} /> : <div className="notice"><h1>Search for a series</h1><p>Enter a TV series title in the search field above.</p></div>}
  </>;
}

function Results({ title }) {
  const { data, loading, error, retry } = useSeriesRequest('search', title, readSeries);
  return <section className="results">
    <div className="eyebrow"><Icon name="search" size={15} /> Series search</div>
    <h1>Results for “{title}”</h1>
    {loading ? <p className="notice" role="status">Searching for series…</p> :
      error ? <div className="notice" role="status"><p>Search is unavailable right now.</p><button className="button" onClick={retry}>Try again</button></div> :
      data.length === 0 ? <div className="notice"><h2>No series found</h2><p>Try another title or a shorter search.</p></div> :
      <><p className="muted">{data.length} {data.length === 1 ? 'series matches' : 'series match'} your search</p>
        <div className="result-grid">{data.map(show => {
          const series = catalog.find(entry => entry.id === show.id);
          return <Link key={show.id} className="result-card" to={chartUrl(show)} state={{ series: { ...series, ...show } }}>
            <img src={show.poster_path ? 'https://image.tmdb.org/t/p/w342' + show.poster_path : placeholder} onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = placeholder; }} alt="" loading="lazy" />
            <div><span className="meta">{show.first_air_date?.slice(0, 4) || 'Year unavailable'}</span><h3>{show.name || show.original_name}</h3>{show.overview && <p>{show.overview}</p>}</div>
          </Link>;
        })}</div></>}
  </section>;
}
Results.propTypes = { title: PropTypes.string.isRequired };
