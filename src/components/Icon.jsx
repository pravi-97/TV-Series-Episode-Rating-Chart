import PropTypes from 'prop-types';

const paths = {
  plot: 'M3 16l5-6 4 3 8-9 M15 4h5v5',
  search: 'M16 16l5 5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
  film: 'M3 7h18v13H3z M3 7l-1-4 18-2 1 4z M7 3l3 3 M13 2l3 3',
  star: 'M12 2.8l2.8 5.7 6.3.9-4.5 4.4 1.1 6.2-5.7-3-5.7 3 1.1-6.2L3 9.4l6.2-.9z',
  chart: 'M3 19h18 M4 14l5-5 4 3 7-8',
  list: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.1 M3 12h.1 M3 18h.1',
  chevron: 'M6 9l6 6 6-6',
  play: 'M9 5l11 7-11 7z',
  pause: 'M9 5v14 M15 5v14',
};

export default function Icon({ name, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={name === 'star' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
Icon.propTypes = { name: PropTypes.oneOf(Object.keys(paths)).isRequired, size: PropTypes.number };
