import { useState } from 'react';
import { Award, Crown, Sparkles, Star, TrendingUp, X, Zap } from 'lucide-react';
import {
  ACHIEVEMENTS,
  RPG_ATTRIBUTES,
  RPG_UPGRADES,
  getAscensionGain,
  getDoroRankTitle,
  getUpgradeCost,
  type RpgAttributeId,
  type RpgUpgradeId,
} from '../game/rpgLogic';
import {
  getMood,
  getSaveRpgMultipliers,
  type DoroPose,
  type PetSaveData,
} from '../game/petLogic';

interface RpgPanelModalProps {
  save: PetSaveData;
  activeSwarmCount: number;
  pose?: DoroPose;
  onAllocateAttr: (attr: RpgAttributeId) => void;
  onBuyUpgrade: (id: RpgUpgradeId) => void;
  onAscend: () => void;
  onClose: () => void;
}

type RpgTab = 'build' | 'upgrades' | 'achievements';

export function RpgPanelModal({
  save,
  activeSwarmCount,
  pose = 'chill',
  onAllocateAttr,
  onBuyUpgrade,
  onAscend,
  onClose,
}: RpgPanelModalProps) {
  const [tab, setTab] = useState<RpgTab>('build');

  const mood = getMood(save.stats, pose);
  const mults = getSaveRpgMultipliers(save, activeSwarmCount, pose);
  const rankTitle = getDoroRankTitle(save.level, save.rpg.ascensions);
  const ascensionGain = getAscensionGain(save.level);
  const decorCount = save.room.unlockedDecor.length;
  const moodNames: Record<typeof mood, string> = {
    ecstatic: 'Ecstatic',
    happy: 'Happy',
    chill: 'Chill',
    hungry: 'Hungry',
    sleepy: 'Sleepy',
    grumpy: 'Needs Care',
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#2b1b2e]/50 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Doro RPG Progression"
    >
      <div className="doro-card flex max-h-[88vh] w-full max-w-[700px] flex-col gap-3 rounded-3xl p-4 sm:p-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-[#ffe48a]">
              <Crown className="h-5 w-5 text-[#2b1b2e]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-tight text-[#2b1b2e]">
                Lv {save.level} · {rankTitle}
              </h2>
              <p className="text-xs font-bold text-[#6e5478] tabular-nums">
                {save.rpg.skillPoints} SP · +{mults.idleCoinsPerSec.toFixed(1)}c/s · +{mults.idleXpPerSec.toFixed(1)} XP/s
                {save.rpg.starEssence > 0 && ` · ★${save.rpg.starEssence} Essence`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close RPG panel"
            className="doro-btn flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Multiplier Summary Row */}
        <div className="grid grid-cols-4 gap-2 rounded-2xl border-2 border-[#2b1b2e]/15 bg-[#faf1f6] px-3 py-2 text-center tabular-nums">
          <div>
            <div className="text-[10px] font-extrabold uppercase text-[#6e5478]">Coin Mult</div>
            <div className="font-display text-base font-bold text-[#2b1b2e]">
              {mults.coinMult.toFixed(2)}x
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-[#6e5478]">XP Mult</div>
            <div className="font-display text-base font-bold text-[#2b1b2e]">
              {mults.xpMult.toFixed(2)}x
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-[#6e5478]">Crit Rate</div>
            <div className="font-display text-base font-bold text-[#c44583]">
              {Math.round(mults.critChance * 100)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-[#6e5478]">Game Mult</div>
            <div className="font-display text-base font-bold text-[#4a6fd6]">
              {mults.minigameMult.toFixed(2)}x
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'build' as const, label: `Attributes (${save.rpg.skillPoints} SP)` },
            { id: 'upgrades' as const, label: 'Upgrades (8)' },
            {
              id: 'achievements' as const,
              label: `Badges (${save.rpg.unlockedAchievements.length}/${ACHIEVEMENTS.length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`rpg-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`doro-btn rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                tab === t.id
                  ? 'border-[#2b1b2e] bg-[#d8d0ff] shadow-[0_2px_0_#2b1b2e]'
                  : 'border-[#2b1b2e]/35 bg-white text-[#523c5c]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pr-1">
          {tab === 'build' && (
            <div className="flex flex-col gap-3 pb-1">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {RPG_ATTRIBUTES.map((attr) => {
                  const val = save.rpg.attributes[attr.id] ?? 0;
                  const canSpend = save.rpg.skillPoints > 0;
                  return (
                    <div
                      key={attr.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#2b1b2e]/20 bg-white p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2b1b2e] font-display text-base font-bold text-[#2b1b2e] tabular-nums"
                          style={{ backgroundColor: attr.accent }}
                        >
                          {val}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-[#2b1b2e]">
                            {attr.label}
                          </div>
                          <div className="text-[11px] font-bold text-[#6e5478]">
                            {attr.shortDesc}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid={`attr-up-${attr.id}`}
                        disabled={!canSpend}
                        onClick={() => onAllocateAttr(attr.id)}
                        className="doro-btn rounded-xl border-2 border-[#2b1b2e] bg-[#f7b3d6] px-3 py-1.5 text-xs font-extrabold text-[#2b1b2e] shadow-[0_2px_0_#2b1b2e] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +1 SP
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Active Synergies Breakdown */}
              <div className="rounded-2xl border-2 border-[#2b1b2e]/15 bg-[#faf1f6] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#6b5075]">
                    Active Synergies
                  </span>
                  <span className="text-[11px] font-bold text-[#6e5478]">
                    Everything connects to boost Doro
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-xl border border-[#2b1b2e]/15 bg-white px-2.5 py-2">
                    <div className="text-[10px] font-bold uppercase text-[#6e5478]">Room Decor</div>
                    <div className="font-bold text-[#2b1b2e] tabular-nums">
                      +{mults.decorBonusPct}%c · +{decorCount * 2}% XP
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#2b1b2e]/15 bg-white px-2.5 py-2">
                    <div className="text-[10px] font-bold uppercase text-[#6e5478]">Wardrobe</div>
                    <div className="font-bold text-[#2b1b2e] tabular-nums">
                      +{mults.styleBonusPct}% Coins
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#2b1b2e]/15 bg-white px-2.5 py-2">
                    <div className="text-[10px] font-bold uppercase text-[#6e5478]">Room Themes</div>
                    <div className="font-bold text-[#2b1b2e] tabular-nums">
                      +{mults.themeBonusPct}% XP
                    </div>
                  </div>
                  <div
                    className={`rounded-xl border px-2.5 py-2 ${
                      mults.styledSetBonus
                        ? 'border-[#c44583]/45 bg-[#fff0f7]'
                        : 'border-[#2b1b2e]/15 bg-white'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase text-[#6e5478]">Styled Set</div>
                    <div className="font-bold text-[#2b1b2e] tabular-nums">
                      {mults.styledSetBonus ? '+10% All Active' : 'Hat + Bow = +10%'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#2b1b2e]/15 bg-white px-2.5 py-2">
                    <div className="text-[10px] font-bold uppercase text-[#6e5478]">Mood ({moodNames[mood]})</div>
                    <div
                      className={`font-bold tabular-nums ${
                        mults.moodMult > 1
                          ? 'text-[#287d4e]'
                          : mults.moodMult < 1
                          ? 'text-[#b5405c]'
                          : 'text-[#2b1b2e]'
                      }`}
                    >
                      {mults.moodMult.toFixed(2)}x All
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#2b1b2e]/15 bg-white px-2.5 py-2">
                    <div className="text-[10px] font-bold uppercase text-[#6e5478]">Super Purr / Nap</div>
                    <div className="font-bold text-[#2b1b2e] tabular-nums">
                      {Math.round(mults.superPurrChance * 100)}% Purr · +{mults.napRegenBonus.toFixed(1)}/s
                    </div>
                  </div>
                </div>
              </div>

              {/* Golden Doro Ascension Prestige Card */}
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-[#2b1b2e] bg-gradient-to-r from-[#fff3c4] via-[#ffe4f2] to-[#e6deff] p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#2b1b2e] bg-[#ffd24c]">
                    <Star className="h-6 w-6 fill-[#2b1b2e] text-[#2b1b2e]" />
                  </div>
                  <div>
                    <div className="font-display text-base font-bold text-[#2b1b2e]">
                      Golden Doro Ascension
                    </div>
                    <p className="text-xs font-bold text-[#523c5c]">
                      {ascensionGain > 0
                        ? `Reset to Lv 1 for +${ascensionGain} Star Essence (+${ascensionGain * 25}% ALL income) & bonus SP! Keep all decor & hats.`
                        : `Reach Level 10 to unlock Ascension. (${save.rpg.ascensions} completed · ${save.rpg.starEssence} Essence)`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={ascensionGain <= 0}
                  onClick={onAscend}
                  className="doro-btn font-display flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#2b1b2e] bg-[#ffd24c] px-4 py-2 text-sm font-bold text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Ascend</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 gap-2.5 pb-1 sm:grid-cols-2">
              {RPG_UPGRADES.map((up) => {
                const rank = save.rpg.upgrades[up.id] ?? 0;
                const cost = getUpgradeCost(up, rank);
                const maxed = rank >= up.maxLevel;
                const affordable = save.coins >= cost && !maxed;
                return (
                  <div
                    key={up.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#2b1b2e]/20 bg-white p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2b1b2e]"
                        style={{ backgroundColor: up.accent }}
                      >
                        <TrendingUp className="h-4 w-4 text-[#2b1b2e]" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-bold text-[#2b1b2e]">
                          {up.label} <span className="text-[#6e5478] tabular-nums">Lv {rank}</span>
                        </div>
                        <div className="text-[11px] font-bold text-[#6e5478]">{up.desc}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`upgrade-buy-${up.id}`}
                      disabled={!affordable}
                      onClick={() => onBuyUpgrade(up.id)}
                      className={`doro-btn shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold tabular-nums cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                        affordable
                          ? 'border-[#2b1b2e] bg-[#ffe699] text-[#2b1b2e] shadow-[0_2px_0_#2b1b2e]'
                          : 'border-[#2b1b2e]/25 bg-[#ede8f2] text-[#6e5478]'
                      }`}
                    >
                      {maxed ? 'MAX' : `${cost}c`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="grid grid-cols-1 gap-2 pb-1 sm:grid-cols-2">
              {ACHIEVEMENTS.map((a) => {
                const done = save.rpg.unlockedAchievements.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className={`flex items-center gap-2.5 rounded-2xl border-2 p-3 ${
                      done ? 'border-[#2b1b2e] bg-[#fff3c4]' : 'border-[#2b1b2e]/15 bg-white opacity-70'
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2b1b2e] ${
                        done ? 'bg-[#ffd24c]' : 'bg-[#ede8f2]'
                      }`}
                    >
                      {done ? <Award className="h-4 w-4 text-[#2b1b2e]" /> : <Zap className="h-4 w-4 text-[#8c7a94]" />}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-bold text-[#2b1b2e]">
                        {a.label}
                      </div>
                      <div className="text-[11px] font-bold text-[#6e5478]">
                        {a.desc} · +{a.spReward} SP, +{a.coinReward}c
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
