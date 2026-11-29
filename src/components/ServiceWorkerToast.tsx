import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  applyUpdate,
  dismissServiceWorkerStatus,
  getServiceWorkerStatus,
  subscribeToServiceWorker,
  ServiceWorkerStatus,
} from '../serviceWorkerRegistration';

const OFFLINE_READY_MS = 6000;

export const ServiceWorkerToast: React.FC = () => {
  const [status, setStatus] = useState<ServiceWorkerStatus>(getServiceWorkerStatus);

  useEffect(() => subscribeToServiceWorker(setStatus), []);

  useEffect(() => {
    if (status !== 'offline-ready') return;
    const timer = setTimeout(dismissServiceWorkerStatus, OFFLINE_READY_MS);
    return () => clearTimeout(timer);
  }, [status]);

  if (status === 'idle') return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 sm:bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm"
    >
      <div className="ui-panel ui-modal flex items-center gap-3 bg-white dark:bg-gray-800 dark:text-white rounded shadow-lg px-4 py-3 text-sm">
        <p className="flex-1">
          {status === 'update-available'
            ? 'A new version of the app is available.'
            : 'Ready to play offline.'}
        </p>
        {status === 'update-available' && (
          <button
            onClick={applyUpdate}
            className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 transition-colors"
          >
            Reload
          </button>
        )}
        <button
          onClick={dismissServiceWorkerStatus}
          aria-label="Dismiss"
          className="p-1 rounded text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
