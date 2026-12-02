import { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import Icon from './Icon';
import { genreNames, savedRatings } from '../series';

function HeroSlide({ series, count, label, active = true }) {
  const name = series.name || series.original_name;
  const still = series.still || (series.backdrop_path && 'https://image.tmdb.org/t/p/w1280' + series.backdrop_path);
  const metadata = [series.first_air_date?.slice(0, 4), ...genreNames(series), count ? `${count} episodes` : null].filter(Boolean);

  return <div className="hero-slide" aria-hidden={!active} role={label ? 'group' : undefined}
    aria-roledescription={label ? 'slide' : undefined} aria-label={label ? name : undefined}>
    {still && <img className="hero-art" src={still} alt="" />}
    <div className="hero-copy">
      <div className="eyebrow"><Icon name="film" size={16} />{label || 'Series overview'}</div>
      <h1>{name}</h1>
      <div className="hero-meta">
        {series.vote_average > 0 && <span className="show-score" aria-label={`Series rating ${series.vote_average.toFixed(1)} out of 10`}><Icon name="star" size={14} />{series.vote_average.toFixed(1)}</span>}
        {metadata.map(item => <span key={item}>{item}</span>)}
      </div>
      {series.overview && <p>{series.overview}</p>}
    </div>
  </div>;
}
HeroSlide.propTypes = { series: PropTypes.object.isRequired, count: PropTypes.number, label: PropTypes.string, active: PropTypes.bool };

export default function SeriesHero({ series, count, carousel }) {
  const touchStart = useRef(null);
  const dots = useRef(null);
  const activeDot = useRef(null);
  const activeIndex = carousel?.index;

  useEffect(() => {
    const strip = dots.current;
    const button = activeDot.current;
    if (!strip || !button || strip.scrollWidth <= strip.clientWidth) return;

    const stripBounds = strip.getBoundingClientRect();
    const buttonBounds = button.getBoundingClientRect();
    if (buttonBounds.left < stripBounds.left) strip.scrollLeft += buttonBounds.left - stripBounds.left;
    if (buttonBounds.right > stripBounds.right) strip.scrollLeft += buttonBounds.right - stripBounds.right;
  }, [activeIndex, series.id]);

  if (!carousel) {
    return <section className="hero" aria-label={series.name || series.original_name}><HeroSlide series={series} count={count} /></section>;
  }

  const { shows, index: featuredIndex, onSelect, label, autoRotate, onToggleRotation } = carousel;

  function step(direction) {
    onSelect((featuredIndex + direction + shows.length) % shows.length);
  }

  function handleKeys(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  }

  function finishSwipe(event) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }

  return <section className="hero featured-carousel" aria-label={label} aria-roledescription="carousel"
    onKeyDown={handleKeys}
    onTouchStart={event => { touchStart.current = event.touches.length === 1 && !event.target.closest('.carousel-controls') ? event.touches[0] : null; }}
    onTouchEnd={finishSwipe} onTouchCancel={() => { touchStart.current = null; }}>
    {shows.map((show, index) => <HeroSlide key={show.id} series={show} label={label} active={index === featuredIndex}
      count={index === featuredIndex ? count : savedRatings[show.id]?.length} />)}
    {shows.length > 1 && <div className="carousel-controls">
      <div className="carousel-dots" ref={dots} role="group" aria-label="Choose featured series">
        {shows.map((show, index) => <button type="button" key={show.id} aria-label={`Show ${show.name || show.original_name}`}
          ref={index === featuredIndex ? activeDot : null}
          aria-current={index === featuredIndex ? 'true' : undefined} title={show.name || show.original_name} onClick={() => onSelect(index)} />)}
      </div>
      <div className="carousel-stepper">
        <button type="button" aria-label={autoRotate ? 'Pause carousel' : 'Play carousel'} onClick={onToggleRotation}><Icon name={autoRotate ? 'pause' : 'play'} /></button>
        <button className="carousel-previous" type="button" aria-label="Previous featured series" onClick={() => step(-1)}><Icon name="chevron" /></button>
        <button className="carousel-next" type="button" aria-label="Next featured series" onClick={() => step(1)}><Icon name="chevron" /></button>
      </div>
    </div>}
    <span className="carousel-status" aria-live={autoRotate ? 'off' : 'polite'} aria-atomic="true">{series.name || series.original_name}, {featuredIndex + 1} of {shows.length}</span>
  </section>;
}
SeriesHero.propTypes = { series: PropTypes.object.isRequired, count: PropTypes.number, carousel: PropTypes.object };
