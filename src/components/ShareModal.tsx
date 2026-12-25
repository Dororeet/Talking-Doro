import React, { useState } from 'react';
import { Check, Copy, Crown, Gamepad2, Home, Sparkles, Star, X } from 'lucide-react';
import { getDoroRankTitle } from '../game/rpgLogic';
import {
  BOW_COLORS,
  HATS,
  getSaveRpgMultipliers,
  type PetSaveData,
} from '../game/petLogic';
import { ROOM_DECOR_ITEMS } from '../game/roomDecor';

interface ShareModalProps {
  save: PetSaveData;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ save, onClose }) => {
  const [copied, setCopied] = useState(false);

  const title = getDoroRankTitle(save.level, save.rpg.ascensions);
  const hatItem = HATS.find((h) => h.id === save.style.hat);
  const bowItem = BOW_COLORS.find((b) => b.id === save.style.bowColor);
  const hatLabel = hatItem?.label ?? 'None';
  const bowLabel = bowItem?.label ?? 'Lavender';
  const decorCount = save.room.unlockedDecor.length;
  const totalDecor = ROOM_DECOR_ITEMS.length;
  const mults = getSaveRpgMultipliers(save);

  const appUrl =
    typeof window !== 'undefined' && window.location.href
      ? window.location.href.split('?')[0]
      : 'https://ais-pre-ijwiaxwkw2etr4mwjiapsu-200956251191.asia-east1.run.app';

  const bragText = [
    `Talking Doro Passport — Lv ${save.level} (${title})`,
    `Outfit: ${hatLabel} + ${bowLabel} Bow${mults.styledSetBonus ? ' (Styled Set +10%!)' : ''}`,
    `Room: ${decorCount}/${totalDecor} decor unlocked (+${mults.decorBonusPct}% coin synergy)`,
    `Care: ${save.totalPets} pets · ${save.totalFeeds} snacks · ${save.totalTalks} talks`,
    `Arcade: Flappy ${save.flappyBest} · Catch ${save.catchBest}`,
    `Play with Doro: ${appUrl}`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(bragText);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = bragText;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1b2e]/55 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Share Doro Passport"
      onClick={onClose}
    >
      <div
        className="doro-card relative w-full max-w-md overflow-hidden rounded-3xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 right-0 left-0 h-2.5 bg-gradient-to-r from-[#f7b3d6] via-[#ffd27d] to-[#9be0ca]" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close passport"
          className="doro-btn absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-white text-[#2b1b2e] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="mt-1 mb-4 text-center">
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#2b1b2e] bg-[#fdf2f8] px-3 py-0.5 text-[11px] font-extrabold tracking-wider text-[#b53d73] uppercase">
            <Sparkles className="h-3 w-3" />
            Official Doro Passport
          </span>
          <h2 className="font-display mt-2 text-2xl font-bold text-[#2b1b2e]">
            Share Your Doro
          </h2>
          <p className="mt-0.5 text-xs font-bold text-[#6e5478]">
            Copy your showcase card and invite friends to play.
          </p>
        </div>

        {/* Identity Card */}
        <div className="mb-4 rounded-2xl border-2 border-[#2b1b2e] bg-gradient-to-b from-[#fff5fa] to-[#f4edfb] p-4">
          <div className="flex items-center justify-between border-b-2 border-dashed border-[#dfd0e3] pb-3">
            <div>
              <div className="text-[10px] font-extrabold tracking-wide text-[#7c6582] uppercase">
                Rank Title
              </div>
              <div className="font-display flex items-center gap-1.5 text-lg font-bold text-[#b53d73]">
                <Crown className="h-4 w-4 text-[#c98b10]" />
                <span>{title}</span>
              </div>
            </div>
            <div className="rounded-xl border-2 border-[#2b1b2e] bg-[#ffe699] px-3 py-1 text-center shadow-[0_2px_0_#2b1b2e]">
              <div className="text-[9px] font-extrabold text-[#7d5a12] uppercase">Level</div>
              <div className="font-display text-base font-bold leading-tight text-[#2b1b2e] tabular-nums">
                {save.level}
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-[#2b1b2e]/15 bg-white/90 p-2.5">
              <div className="text-[10px] font-extrabold text-[#7c6582] uppercase">Outfit</div>
              <div className="mt-0.5 truncate font-bold text-[#2b1b2e]">{hatLabel}</div>
              <div className="truncate text-[11px] font-bold text-[#b53d73]">
                {bowLabel} Bow{mults.styledSetBonus ? ' · +10%' : ''}
              </div>
            </div>

            <div className="rounded-xl border border-[#2b1b2e]/15 bg-white/90 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-extrabold text-[#7c6582] uppercase">
                <Home className="h-3 w-3" />
                <span>Room</span>
              </div>
              <div className="mt-0.5 font-bold text-[#2b1b2e] tabular-nums">
                {decorCount}/{totalDecor} Unlocked
              </div>
              <div className="text-[11px] font-bold text-[#287d4e] tabular-nums">
                +{mults.decorBonusPct}%c · +{decorCount * 2}% XP
              </div>
            </div>

            <div className="rounded-xl border border-[#2b1b2e]/15 bg-white/90 p-2.5">
              <div className="text-[10px] font-extrabold text-[#7c6582] uppercase">Income & Care</div>
              <div className="mt-0.5 font-bold text-[#2b1b2e] tabular-nums">
                +{mults.idleCoinsPerSec.toFixed(1)}c/s · {mults.coinMult.toFixed(2)}x
              </div>
              <div className="text-[11px] font-bold text-[#6e5478] tabular-nums">
                {save.totalPets} pets · {save.totalFeeds} treats
              </div>
            </div>

            <div className="rounded-xl border border-[#2b1b2e]/15 bg-white/90 p-2.5">
              <div className="flex items-center gap-1 text-[10px] font-extrabold text-[#7c6582] uppercase">
                <Gamepad2 className="h-3 w-3" />
                <span>Arcade Bests</span>
              </div>
              <div className="mt-0.5 font-bold text-[#2b1b2e] tabular-nums">
                Flappy: {save.flappyBest}
              </div>
              <div className="text-[11px] font-bold text-[#4a6fd6] tabular-nums">
                Catch: {save.catchBest}
              </div>
            </div>
          </div>

          {save.rpg.ascensions > 0 && (
            <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#2b1b2e] bg-gradient-to-r from-[#ffe082] to-[#ffefb3] px-3 py-1.5 text-xs font-extrabold text-[#4f3700] tabular-nums">
              <Star className="h-3.5 w-3.5 fill-[#4f3700]" />
              <span>
                Ascended {save.rpg.ascensions}x · {save.rpg.starEssence} Essence (+{save.rpg.starEssence * 25}% All)
              </span>
            </div>
          )}
        </div>

        {/* Shareable Text Preview */}
        <div className="mb-4 rounded-xl border-2 border-[#2b1b2e]/20 bg-[#fbf8fd] p-3 text-[11px] font-semibold leading-relaxed text-[#4a394d] select-all">
          <div className="font-bold text-[#b53d73]">
            Talking Doro Passport — Lv {save.level} ({title})
          </div>
          <div>
            Outfit: {hatLabel} + {bowLabel} · Room: {decorCount}/{totalDecor} · Flappy {save.flappyBest} / Catch {save.catchBest}
          </div>
          <div className="mt-0.5 truncate font-mono text-[10px] text-[#7c6582]">{appUrl}</div>
        </div>

        <button
          type="button"
          data-testid="share-copy-btn"
          onClick={() => void handleCopy()}
          className={`doro-btn font-display flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#2b1b2e] px-5 py-3 text-base font-bold shadow-[0_4px_0_#2b1b2e] cursor-pointer ${
            copied
              ? 'bg-[#9be0b5] text-[#1c3827]'
              : 'bg-[#f7b3d6] text-[#2b1b2e] hover:bg-[#ffc4e2]'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-5 w-5" />
              <span>Copied to Clipboard!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>Copy Brag Card & Link</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
