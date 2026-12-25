import { useState } from 'react';
import { Check, Home, Sparkles, X } from 'lucide-react';
import {
  ROOM_DECOR_ITEMS,
  ROOM_FLOORS,
  ROOM_RUGS,
  ROOM_SKIES,
  ROOM_WALLS,
  type RoomDecorCategory,
  type RoomDecorId,
  type RoomFloorId,
  type RoomRugId,
  type RoomSkyId,
  type RoomState,
  type RoomWallId,
} from '../game/roomDecor';

interface RoomDecorModalProps {
  room: RoomState;
  coins: number;
  decorSynergyRank?: number;
  onSelectTheme: (
    category: 'wall' | 'floor' | 'rug' | 'sky',
    id: RoomWallId | RoomFloorId | RoomRugId | RoomSkyId
  ) => void;
  onToggleDecor: (id: RoomDecorId) => void;
  onSelectVariant: (id: RoomDecorId, variantIdx: number) => void;
  onClose: () => void;
}

type ModalTab = 'themes' | RoomDecorCategory;

export function RoomDecorModal({
  room,
  coins,
  decorSynergyRank = 0,
  onSelectTheme,
  onToggleDecor,
  onSelectVariant,
  onClose,
}: RoomDecorModalProps) {
  const [tab, setTab] = useState<ModalTab>('holiday');

  const totalDecor = ROOM_DECOR_ITEMS.length;
  const tabs: Array<{ id: ModalTab; label: string }> = [
    { id: 'themes', label: 'Themes' },
    { id: 'holiday', label: 'Holiday' },
    { id: 'furniture', label: 'Furniture' },
    { id: 'props', label: 'Props' },
    { id: 'wall', label: 'Wall & Air' },
    { id: 'all', label: `All (${totalDecor})` },
  ];

  const visibleDecor =
    tab === 'themes'
      ? []
      : tab === 'all'
      ? ROOM_DECOR_ITEMS
      : ROOM_DECOR_ITEMS.filter((item) => item.category === tab);

  const activeCount = ROOM_DECOR_ITEMS.filter((d) => room.activeDecor[d.id]).length;
  const unlockedCount = room.unlockedDecor.length;
  const decorCoinBonusPct = (2 + decorSynergyRank * 5) * unlockedCount;
  const decorXpBonusPct = unlockedCount * 2;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#2b1b2e]/50 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Room Decor Studio"
    >
      <div className="doro-card flex max-h-[88vh] w-full max-w-[740px] flex-col gap-3 rounded-3xl p-4 sm:p-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-[#f7d5e8]">
              <Home className="h-5 w-5 text-[#2b1b2e]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-tight text-[#2b1b2e]">
                Room Decor Studio
              </h2>
              <p className="text-xs font-bold text-[#6e5478] tabular-nums">
                {activeCount}/{totalDecor} placed · {unlockedCount}/{totalDecor} owned · +{decorCoinBonusPct}%c / +{decorXpBonusPct}% XP · {Math.round(coins)}c
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close room studio"
            className="doro-btn flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`decor-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`doro-btn rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'border-[#2b1b2e] bg-[#f7b3d6] shadow-[0_2px_0_#2b1b2e]'
                  : 'border-[#2b1b2e]/35 bg-white text-[#523c5c]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pr-1">
          {tab === 'themes' ? (
            <div className="flex flex-col gap-3.5 pb-1">
              {[
                { key: 'wall' as const, title: 'Wallpaper', list: ROOM_WALLS, current: room.wall },
                { key: 'floor' as const, title: 'Flooring', list: ROOM_FLOORS, current: room.floor },
                { key: 'rug' as const, title: 'Plush Rug', list: ROOM_RUGS, current: room.rug },
                { key: 'sky' as const, title: 'Window View', list: ROOM_SKIES, current: room.sky },
              ].map((sec) => (
                <div key={sec.key} className="rounded-2xl border-2 border-[#2b1b2e]/15 bg-[#faf1f6] p-3">
                  <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#6b5075]">
                    {sec.title}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {sec.list.map((opt) => {
                      const owned = room.unlockedThemes.includes(`${sec.key}:${opt.id}`);
                      const active = sec.current === opt.id;
                      const affordable = coins >= opt.cost;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectTheme(sec.key, opt.id)}
                          className={`doro-btn flex items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-left cursor-pointer ${
                            active
                              ? 'border-[#2b1b2e] bg-[#f7d9eb] shadow-[0_2px_0_#2b1b2e]'
                              : owned
                              ? 'border-[#2b1b2e]/35 bg-white'
                              : affordable
                              ? 'border-[#2b1b2e]/30 bg-white'
                              : 'border-[#2b1b2e]/20 bg-[#efe9ef] opacity-65'
                          }`}
                        >
                          <span
                            className="h-6 w-6 shrink-0 rounded-lg border-2 border-[#2b1b2e]"
                            style={{ backgroundColor: opt.swatch }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold text-[#2b1b2e]">
                              {opt.label}
                            </div>
                            <div className="text-[11px] font-bold text-[#6e5478] tabular-nums">
                              {active ? 'Equipped' : owned ? 'Owned' : `${opt.cost}c`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 pb-1 sm:grid-cols-2">
              {visibleDecor.map((item) => {
                const owned = room.unlockedDecor.includes(item.id);
                const active = Boolean(room.activeDecor[item.id]);
                const variantIdx = room.decorVariants[item.id] ?? 0;
                const affordable = coins >= item.cost;

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col gap-2 rounded-2xl border-2 p-3 transition-colors ${
                      active
                        ? 'border-[#2b1b2e] bg-[#fff3fa]'
                        : 'border-[#2b1b2e]/20 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-7 w-7 shrink-0 rounded-lg border-2 border-[#2b1b2e]"
                          style={{
                            background: `linear-gradient(135deg, ${item.variants[variantIdx].swatch} 55%, ${item.variants[variantIdx].accent} 55%)`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="truncate font-display text-sm font-bold text-[#2b1b2e]">
                            {item.label}
                          </div>
                          <div className="text-[11px] font-bold text-[#6e5478]">
                            {item.variants[variantIdx].label}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`decor-toggle-${item.id}`}
                        onClick={() => onToggleDecor(item.id)}
                        className={`doro-btn flex shrink-0 items-center gap-1 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                          active
                            ? 'border-[#2b1b2e] bg-[#9be0b5] text-[#1c3827] shadow-[0_2px_0_#2b1b2e]'
                            : owned
                            ? 'border-[#2b1b2e] bg-[#ede8f2] text-[#2b1b2e]'
                            : affordable
                            ? 'border-[#2b1b2e] bg-[#ffe699] text-[#2b1b2e] shadow-[0_2px_0_#2b1b2e]'
                            : 'border-[#2b1b2e]/30 bg-[#ece6ee] text-[#7a6882] opacity-75'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                        <span>
                          {owned ? (active ? 'Placed' : 'Place') : `${item.cost}c`}
                        </span>
                      </button>
                    </div>

                    {/* 3 Style / Color Variants */}
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-3 w-3 shrink-0 text-[#9b8ee0]" />
                      <span className="text-[11px] font-bold text-[#6e5478]">Style</span>
                      <div className="ml-auto flex gap-1.5">
                        {item.variants.map((v, idx) => (
                          <button
                            key={v.label}
                            type="button"
                            disabled={!owned}
                            title={v.label}
                            onClick={() => onSelectVariant(item.id, idx)}
                            className={`flex items-center gap-1 rounded-lg border-2 px-1.5 py-0.5 text-[10px] font-extrabold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
                              variantIdx === idx
                                ? 'border-[#2b1b2e] bg-[#f7e6f2]'
                                : 'border-[#2b1b2e]/25 bg-white'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-[#2b1b2e]"
                              style={{ backgroundColor: v.swatch }}
                            />
                            <span className="hidden sm:inline">{v.label.split(' ')[0]}</span>
                          </button>
                        ))}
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
