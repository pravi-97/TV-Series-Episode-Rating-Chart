import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { chartUrl } from '../series';
import placeholder from '../images/No-Image-Placeholder.png';

const formatDate = new Intl.DateTimeFormat(undefined, {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
});

export function RecentReleases({ feed, currentId }) {
  const today = new Date().toISOString().slice(0, 10);
  const earliest = new Date(Date.parse(today) - 89 * 86400000).toISOString().slice(0, 10);
  const picks = (feed.data?.shows || [])
    .filter(show => String(show.id) !== String(currentId) &&
      show.first_air_date >= earliest && show.first_air_date <= today && Number.isFinite(Date.parse(show.first_air_date)))
    .sort((a, b) => b.first_air_date.localeCompare(a.first_air_date))
    .slice(0, 3);

  return <section className="discover" id="discover">
    <h2>Recent trending premieres</h2>
    {picks.length ? <div className="picks">{picks.map(show => {
      const image = show.backdrop_path || show.poster_path;
      return <Link key={show.id} className="pick" to={chartUrl(show)} state={{ series: show }}>
        <img src={image ? 'https://image.tmdb.org/t/p/w780' + image : placeholder}
          alt="" loading="lazy" onError={event => { if (event.currentTarget.getAttribute('src') !== placeholder) event.currentTarget.src = placeholder; }} />
        <div className="pick-caption">
          <time dateTime={show.first_air_date}>{formatDate.format(new Date(show.first_air_date))}</time>
          <h3>{show.name || show.original_name}</h3>
        </div>
      </Link>;
    })}</div> : feed.loading ? <p role="status">Loading trending series…</p> :
      feed.error ? <p className="feed-status" role="status">Trending series are unavailable. <button onClick={feed.retry}>Retry</button></p> :
      <p>No recent premieres in this week’s trending list.</p>}
  </section>;
}
RecentReleases.propTypes = { feed: PropTypes.object.isRequired, currentId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]) };
