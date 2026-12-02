import { useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import Icon from './components/Icon';

export default function SearchBar() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const [title, setTitle] = useState(pathname === '/find' ? params.get('value') || '' : '');
  const navigate = useNavigate();
  function submit(event) {
    event.preventDefault();
    if (title.trim()) navigate('/find?' + new URLSearchParams({ value: title.trim() }));
  }
  return <header className="masthead" id="top">
    <div className="shell nav">
      <Link className="brand" to="/" aria-label="Plotline home"><span className="brand-icon"><Icon name="plot" size={23} /></span>Plotline</Link>
      <div className="nav-actions">
        <Link className="discover-link" to="/#discover">Discover</Link>
        <form className="search" role="search" onSubmit={submit}>
          <button type="submit" aria-label="Search series"><Icon name="search" size={18} /></button>
          <input type="search" aria-label="Search TV series" placeholder="Search TV series…" required value={title} onChange={event => setTitle(event.target.value)} />
        </form>
      </div>
    </div>
  </header>;
}
