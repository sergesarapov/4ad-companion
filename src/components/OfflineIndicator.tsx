import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

const isOnline = (): boolean => (typeof navigator === 'undefined' ? true : navigator.onLine);

export const useOnlineStatus = (): boolean => {
  const [online, setOnline] = useState<boolean>(isOnline);

  useEffect(() => {
    const update = (): void => setOnline(isOnline());
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return online;
};

/** A small badge under the title while the device has no connection. */
export const OfflineIndicator: React.FC = () => {
  const online = useOnlineStatus();

  // The live region stays mounted so screen readers announce the change.
  return (
    <div role="status" aria-live="polite">
      {!online && (
        <span
          className="ui-offline inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
          title="No connection. Everything still works and is saved on this device."
        >
          <WifiOff size={12} aria-hidden="true" />
          Offline
        </span>
      )}
    </div>
  );
};
