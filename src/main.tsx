import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppDialogProvider } from './components/ui/AppDialogProvider';
import './index.css';

// Kelola Service Worker: di localhost tetap aktif untuk Web Push tanpa caching aset (diatur di sw.js)
const isLocalOrigin =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

if (typeof window !== 'undefined' && isLocalOrigin && 'caches' in window) {
  caches.keys().then((names) => {
    for (const name of names) {
      caches.delete(name);
    }
  });
}

if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || isLocalOrigin)
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .catch((err) => {
        console.warn('PWA ServiceWorker notice:', err);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <AppDialogProvider>
    <App />
  </AppDialogProvider>
);

// Hilangkan boot splash PWA secara halus setelah React selesai mount pertama kali
if (typeof document !== 'undefined') {
  const bootSplash = document.getElementById('pwa-boot-splash');
  if (bootSplash) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        bootSplash.classList.add('is-ready');
        window.setTimeout(() => {
          bootSplash.remove();
        }, 240);
      });
    });
  }
}
