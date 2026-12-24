import { createRoot } from 'react-dom/client';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Landing } from './app/Landing';
import './styles/index.css';
const App = lazy(() => import('./app/App'));
function Start() {
  const [open, enter] = useState(
    !!location.hash && location.hash !== '#/welcome',
  );
  const [hi, set] = useState(() => localStorage.getItem('ht-ui') === 'hi');
  useEffect(() => {
    const route = () => {
      if (location.hash && location.hash !== '#/welcome') enter(true);
    };
    window.addEventListener('hashchange', route);
    return () => window.removeEventListener('hashchange', route);
  }, []);
  return open ? (
    <Suspense fallback={<main role="status">Loading HindiType…</main>}>
      <App />
    </Suspense>
  ) : (
    <Landing
      hi={hi}
      toggle={() => {
        localStorage.setItem('ht-ui', hi ? 'en' : 'hi');
        set(!hi);
      }}
    />
  );
}
createRoot(document.getElementById('root')!).render(<Start />);
