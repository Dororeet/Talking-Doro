import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-1.5 rounded-xl border-2 border-[#2b1b2e] bg-[#ffe48a] px-3 py-1.5 text-xs font-extrabold text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e]"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline Mode — Playing locally</span>
    </div>
  );
};
