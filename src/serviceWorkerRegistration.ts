// Registers src/service-worker.ts (production builds only) and reports what the
// UI should tell the player: the app is now usable offline, or a newer version is
// waiting to take over.

export type ServiceWorkerStatus = 'idle' | 'offline-ready' | 'update-available';

type Listener = (status: ServiceWorkerStatus) => void;

let status: ServiceWorkerStatus = 'idle';
let waitingWorker: ServiceWorker | null = null;
const listeners = new Set<Listener>();

const setStatus = (next: ServiceWorkerStatus): void => {
  status = next;
  listeners.forEach((listener) => listener(next));
};

export const getServiceWorkerStatus = (): ServiceWorkerStatus => status;

export const subscribeToServiceWorker = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const dismissServiceWorkerStatus = (): void => setStatus('idle');

/** Activates the waiting version; the page reloads once it has taken control. */
export const applyUpdate = (): void => {
  if (!waitingWorker) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
    once: true,
  });
  waitingWorker.postMessage({ type: 'SKIP_WAITING' });
};

const trackInstalling = (registration: ServiceWorkerRegistration): void => {
  const worker = registration.installing;
  if (!worker) return;
  worker.addEventListener('statechange', () => {
    if (worker.state !== 'installed') return;
    if (navigator.serviceWorker.controller) {
      // An older version is running this page.
      waitingWorker = worker;
      setStatus('update-available');
    } else {
      setStatus('offline-ready');
    }
  });
};

export const register = (): void => {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${process.env.PUBLIC_URL}/service-worker.js`)
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          waitingWorker = registration.waiting;
          setStatus('update-available');
        }
        registration.addEventListener('updatefound', () => trackInstalling(registration));

        // Installed apps can stay open for days; look for a new version when the
        // player comes back to it.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && navigator.onLine) {
            registration.update().catch(() => undefined);
          }
        });
      })
      .catch((error) => console.error('Service worker registration failed:', error));
  });
};
