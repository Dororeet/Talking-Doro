import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'title' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'title' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const label = isInstallable
    ? 'Install App'
    : isIOS
    ? 'Add to iPhone'
    : 'Play Offline';

  const buttonClass =
    variant === 'title'
      ? 'doro-btn font-display flex min-h-[52px] items-center gap-2 rounded-2xl border-[2.5px] border-[#2b1b2e] bg-[#fffafd] px-5 py-3 text-base font-bold text-[#2b1b2e] shadow-[0_5px_0_#2b1b2e] hover:bg-[#f7eaf4] cursor-pointer'
      : 'doro-btn flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#2b1b2e] bg-[#fff4cf] py-2.5 text-sm font-extrabold text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer';

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => void handleClick()}
        className={buttonClass}
      >
        {isIOS ? <Smartphone className="h-4 w-4 shrink-0" /> : <Download className="h-4 w-4 shrink-0" />}
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1b2e]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Install Talking Doro for offline play"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="doro-card relative w-full max-w-sm rounded-3xl p-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install guide"
              className="doro-btn absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-display pr-9 text-xl font-bold text-[#2b1b2e]">
              Install for Offline Play
            </h3>
            <p className="mt-1 text-xs font-bold text-[#6e5478]">
              Play without internet on your phone or PC. Everything stays privately on your device.
            </p>

            <div className="mt-4 flex flex-col gap-2.5 text-xs font-bold text-[#3f2c45]">
              <div className="rounded-2xl border-2 border-[#2b1b2e]/15 bg-[#fff5fa] p-3">
                <div className="mb-1 flex items-center gap-1.5 font-extrabold text-[#b53d73]">
                  <Share className="h-3.5 w-3.5" />
                  <span>iPhone / iPad (Safari)</span>
                </div>
                <p>1. Open this link in Safari.</p>
                <p>2. Tap <strong>Share</strong> in the bottom bar.</p>
                <p>3. Tap <strong>Add to Home Screen</strong>.</p>
              </div>

              <div className="rounded-2xl border-2 border-[#2b1b2e]/15 bg-[#f4f1fc] p-3">
                <div className="mb-1 flex items-center gap-1.5 font-extrabold text-[#5749a3]">
                  <Download className="h-3.5 w-3.5" />
                  <span>PC / Android (Chrome or Edge)</span>
                </div>
                <p>1. Click the <strong>Install</strong> icon in the address bar (or browser menu → Install app).</p>
                <p>2. Launch Talking Doro right from your desktop or home screen—even offline!</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="doro-btn font-display mt-4 w-full rounded-xl border-2 border-[#2b1b2e] bg-[#f7b3d6] py-2.5 text-sm font-bold text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </>
  );
};
