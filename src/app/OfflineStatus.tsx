import { useEffect, useState } from 'react';
export function OfflineStatus() {
  const [install, offer] = useState<
    (Event & { prompt: () => Promise<void> }) | null
  >(null);
  useEffect(() => {
    const receive = (e: Event) => {
      e.preventDefault();
      offer(e as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener('beforeinstallprompt', receive);
    return () => window.removeEventListener('beforeinstallprompt', receive);
  }, []);
  const [online, setOnline] = useState(navigator.onLine);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [status, setStatus] = useState('Offline setup pending');
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    let active = true;
    const controlled = () => {
      if (active && navigator.serviceWorker.controller)
        setStatus('Offline assets ready');
    };
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      void navigator.serviceWorker
        .register(new URL('sw.js', document.baseURI))
        .then((reg) => {
          if (!active) return;
          const inspect = () => {
            if (reg.waiting) setWaiting(reg.waiting);
          };
          inspect();
          reg.addEventListener('updatefound', () => {
            reg.installing?.addEventListener('statechange', inspect);
          });
          return navigator.serviceWorker.ready.then(() => {
            if (!active) return;
            navigator.serviceWorker.addEventListener(
              'controllerchange',
              controlled,
            );
            setStatus('Reload once online to finish offline setup');
            controlled();
          });
        })
        .catch(() => {
          if (active) setStatus('Offline setup failed');
        });
    } else setStatus('Offline installation unavailable in this mode');
    return () => {
      active = false;
      navigator.serviceWorker?.removeEventListener(
        'controllerchange',
        controlled,
      );
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  return (
    <div className="offline-status" role="status">
      {online ? 'Online' : 'Offline'} · {status}
      {install && (
        <button
          className="tool"
          onClick={() => {
            void install.prompt();
            offer(null);
          }}
        >
          Install HindiType
        </button>
      )}
      {waiting && (
        <button
          className="tool"
          onClick={() => {
            if (
              !confirm(
                'Save all open documents and workspace text before updating. Continue?',
              )
            )
              return;
            navigator.serviceWorker.addEventListener(
              'controllerchange',
              () => location.reload(),
              { once: true },
            );
            waiting.postMessage('ACTIVATE_UPDATE');
          }}
        >
          Update available
        </button>
      )}
    </div>
  );
}
