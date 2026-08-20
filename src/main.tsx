import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Force clear stale cache from older versions
const APP_VERSION = '2.1.0';
try {
  const lastVersion = localStorage.getItem('gv_version');
  if (lastVersion !== APP_VERSION) {
    localStorage.setItem('gv_version', APP_VERSION);
    if ('caches' in window) {
      caches.keys().then((names) => {
        for (const name of names) caches.delete(name);
      });
    }
  }
} catch (e) {
  // Ignore storage errors
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
