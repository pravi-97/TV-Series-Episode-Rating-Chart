import { useEffect } from 'react';
import PropTypes from 'prop-types';

export default function PageTitle({ label }) {
  useEffect(() => {
    document.title = label ? `${label} · Plotline` : 'Plotline · TV episode ratings';
  }, [label]);
  return null;
}

PageTitle.propTypes = { label: PropTypes.string };
