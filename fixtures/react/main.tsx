import { Examples } from './examples.js';
import { useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';
import '@darkmatter-ui/react/styles.css';
import { App } from './app.js';

function Consumer() {
  useEffect(() => { document.body.dataset.ready = 'true'; }, []);
  return location.pathname === '/examples.html' ? <Examples /> : <App />;
}

hydrateRoot(document.getElementById('root')!, <Consumer />);
