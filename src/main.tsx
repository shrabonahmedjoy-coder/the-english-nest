import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Prevent stale index.html, JS bundles, or Firestore/API responses from older Service Workers or Cache Storage
if (typeof window !== 'undefined') {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((registration) => {
          if (registration.waiting) {
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
          registration.unregister().catch(() => {
            // ignore unregister errors
          });
        });
      })
      .catch(() => {
        // ignore SW lookup errors
      });
  }

  if ('caches' in window) {
    window.caches
      .keys()
      .then((keys) => {
        keys.forEach((key) => {
          window.caches.delete(key).catch(() => {
            // ignore cache delete errors
          });
        });
      })
      .catch(() => {
        // ignore cache keys errors
      });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
