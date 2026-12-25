import {
  ROOM_DECOR_ITEMS,
  ROOM_FLOORS,
  ROOM_RUGS,
  ROOM_SKIES,
  ROOM_WALLS,
  createInitialRoomState,
  sanitizeRoomState,
  type RoomDecorId,
  type RoomFloorId,
  type RoomRugId,
  type RoomSkyId,
  type RoomState,
  type RoomWallId,
} from './roomDecor';
import {
  allocateAttribute,
  buyRpgUpgrade,
  computeRpgMultipliers,
  createInitialRpgState,
  evaluateNewAchievements,
  getAscensionGain,
  sanitizeRpgState,
  type RpgAttributeId,
  type RpgState,
  type RpgUpgradeId,
} from './rpgLogic';

export type GameScreenState = 'title' | 'playing' | 'paused';

export type DoroPose = 'chill' | 'idle' | 'dance' | 'sleep';

export type DoroReaction =
  | 'none'
  | 'pet'
  | 'boop'
  | 'tickle'
  | 'hop'
  | 'eat'
  | 'bath'
  | 'play'
  | 'talk'
  | 'listen';

export type FoodId = 'orange' | 'cake' | 'milk' | 'cookie';

export type HatId =
  | 'none'
  | 'sprout'
  | 'santa'
  | 'antlers'
  | 'elf'
  | 'wreath'
  | 'halo'
  | 'sunglasses'
  | 'headphones'
  | 'crown'
  | 'witch'
  | 'chef'
  | 'cowboy'
  | 'party'
  | 'sakura'
  | 'beret';

export type BowColorId =
  | 'lavender'
  | 'sakura'
  | 'holly'
  | 'pine'
  | 'frost'
  | 'mint'
  | 'gold'
  | 'crimson'
  | 'galaxy'
  | 'goldLuxe'
  | 'neonCyan'
  | 'velvetNoir';

export type PetMood = 'ecstatic' | 'happy' | 'chill' | 'hungry' | 'sleepy' | 'grumpy';

export type TouchZone = 'head' | 'face' | 'tummy' | 'paws';

export type SwarmMode = 0 | 1 | 2 | 3;

export function nextSwarmMode(cur: SwarmMode): SwarmMode {
  return cur === 0 ? 1 : cur === 1 ? 2 : cur === 2 ? 3 : 0;
}

export function getSwarmCount(mode: SwarmMode): number {
  return mode === 0 ? 0 : mode === 1 ? 16 : mode === 2 ? 48 : 96;
}

export function getSwarmLabel(mode: SwarmMode): string {
  return mode === 0 ? 'Swarm' : mode === 1 ? 'Swarm 16' : mode === 2 ? 'Mega 48' : 'MEGA 96';
}

export interface PetStats {
  hunger: number; // 0..100 (100 = full)
  happiness: number; // 0..100
  cleanliness: number; // 0..100
  energy: number; // 0..100
}

export interface PetStyle {
  bowColor: BowColorId;
  hat: HatId;
}

export interface PetSaveData {
  stats: PetStats;
  coins: number;
  xp: number;
  level: number;
  totalPets: number;
  totalTalks: number;
  totalFeeds: number;
  bestMoodStreakSec: number;
  flappyBest: number;
  catchBest: number;
  style: PetStyle;
  unlockedHats: HatId[];
  unlockedBows: BowColorId[];
  rpg: RpgState;
  room: RoomState;
}

export interface FoodItem {
  id: FoodId;
  label: string;
  hunger: number;
  happiness: number;
  energy: number;
  cleanliness: number;
  cost: number;
  xp: number;
  color: string;
  accent: string;
  quote: string;
}

export interface HatItem {
  id: HatId;
  label: string;
  cost: number;
}

export interface BowColorItem {
  id: BowColorId;
  label: string;
  hex: string;
  cost: number;
}

export const SAVE_STORAGE_KEY = 'talking_doro_save_v1';

export const FOODS: FoodItem[] = [
  {
    id: 'orange',
    label: 'Orange',
    hunger: 20,
    happiness: 12,
    energy: 6,
    cleanliness: -2,
    cost: 0,
    xp: 18,
    color: '#ff9638',
    accent: '#4e9c53',
    quote: 'Mikan! Doro loves oranges!',
  },
  {
    id: 'milk',
    label: 'Milk',
    hunger: 16,
    happiness: 8,
    energy: 14,
    cleanliness: 0,
    cost: 8,
    xp: 16,
    color: '#fff8f2',
    accent: '#8cbce8',
    quote: 'Glug glug... cozy milk!',
  },
  {
    id: 'cookie',
    label: 'Cookie',
    hunger: 18,
    happiness: 18,
    energy: 10,
    cleanliness: -4,
    cost: 12,
    xp: 22,
    color: '#d99a5d',
    accent: '#593622',
    quote: 'Crunch crunch! Yum!',
  },
  {
    id: 'cake',
    label: 'Berry Cake',
    hunger: 32,
    happiness: 26,
    energy: 14,
    cleanliness: -5,
    cost: 20,
    xp: 35,
    color: '#ffbfd3',
    accent: '#e04870',
    quote: 'BEST CAKE EVER :3',
  },
];

export const HATS: HatItem[] = [
  { id: 'none', label: 'None', cost: 0 },
  { id: 'sprout', label: 'Sprout', cost: 15 },
  { id: 'santa', label: 'Santa Hat', cost: 25 },
  { id: 'antlers', label: 'Reindeer', cost: 28 },
  { id: 'elf', label: 'Elf Hat', cost: 30 },
  { id: 'wreath', label: 'Holly Wreath', cost: 32 },
  { id: 'party', label: 'Party Hat', cost: 24 },
  { id: 'sakura', label: 'Sakura Clip', cost: 22 },
  { id: 'beret', label: 'Beret', cost: 36 },
  { id: 'chef', label: 'Chef Hat', cost: 40 },
  { id: 'cowboy', label: 'Cowboy Hat', cost: 45 },
  { id: 'witch', label: 'Witch Hat', cost: 48 },
  { id: 'sunglasses', label: 'Shades', cost: 42 },
  { id: 'headphones', label: 'Headphones', cost: 55 },
  { id: 'halo', label: 'Angel Halo', cost: 65 },
  { id: 'crown', label: 'Crown', cost: 90 },
];

export const BOW_COLORS: BowColorItem[] = [
  { id: 'lavender', label: 'Lavender', hex: '#8d86d1', cost: 0 },
  { id: 'sakura', label: 'Sakura', hex: '#f082b4', cost: 10 },
  { id: 'holly', label: 'Holly Red', hex: '#e63956', cost: 12 },
  { id: 'pine', label: 'Pine Green', hex: '#2e9b64', cost: 15 },
  { id: 'frost', label: 'Frost Blue', hex: '#74c7f7', cost: 18 },
  { id: 'mint', label: 'Mint', hex: '#71c7b0', cost: 20 },
  { id: 'gold', label: 'Honey', hex: '#f2bd52', cost: 28 },
  { id: 'crimson', label: 'Berry', hex: '#d9577e', cost: 32 },
  { id: 'neonCyan', label: 'Neon Cyan', hex: '#38f2ff', cost: 38 },
  { id: 'velvetNoir', label: 'Velvet Noir', hex: '#302438', cost: 42 },
  { id: 'galaxy', label: 'Galaxy', hex: '#6c4fd6', cost: 50 },
  { id: 'goldLuxe', label: 'Gold Luxe', hex: '#ffd24c', cost: 60 },
];

export const DORO_PHRASES: string[] = [
  'Do-ro~! ♪',
  'Doro-ho-ho!',
  'DO-RO?!',
  'Do-do-doro!',
  'Doro... zzz',
  'Doro!! ★',
  'Do-ro?',
  'Do-ro-ro~!',
];

export function clampStat(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function xpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(140 * Math.pow(1.26, safeLevel - 1) + (safeLevel - 1) * 45);
}

export function createInitialSaveData(): PetSaveData {
  return {
    stats: {
      hunger: 76,
      happiness: 84,
      cleanliness: 82,
      energy: 86,
    },
    coins: 60,
    xp: 0,
    level: 1,
    totalPets: 0,
    totalTalks: 0,
    totalFeeds: 0,
    bestMoodStreakSec: 0,
    flappyBest: 0,
    catchBest: 0,
    style: {
      bowColor: 'lavender',
      hat: 'none',
    },
    unlockedHats: ['none'],
    unlockedBows: ['lavender'],
    rpg: createInitialRpgState(),
    room: createInitialRoomState(),
  };
}

export function applyXp(
  currentLevel: number,
  currentXp: number,
  gainedXp: number
): { level: number; xp: number; leveledUp: boolean; levelsGained: number; coinBonus: number } {
  let level = Math.max(1, Math.floor(currentLevel));
  let xp = Math.max(0, currentXp) + Math.max(0, gainedXp);
  let leveledUp = false;
  let levelsGained = 0;
  let coinBonus = 0;

  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
    levelsGained += 1;
    leveledUp = true;
    coinBonus += 25 + level * 5;
  }

  return { level, xp, leveledUp, levelsGained, coinBonus };
}

export function getMood(stats: PetStats, pose: DoroPose): PetMood {
  if (pose === 'sleep') return 'sleepy';
  if (stats.energy < 22) return 'sleepy';
  if (stats.hunger < 25) return 'hungry';
  if (stats.cleanliness < 24 || stats.happiness < 25) return 'grumpy';
  const avg = (stats.hunger + stats.happiness + stats.cleanliness + stats.energy) / 4;
  if (avg >= 82 && stats.happiness >= 85) return 'ecstatic';
  if (pose === 'chill' && stats.happiness >= 55) return 'chill';
  if (avg >= 58) return 'happy';
  return 'chill';
}

export function decayStats(stats: PetStats, dtSec: number, pose: DoroPose): PetStats {
  const dt = Math.max(0, Math.min(dtSec, 5));
  if (dt === 0) return stats;

  if (pose === 'sleep') {
    return {
      hunger: clampStat(stats.hunger - 0.14 * dt),
      happiness: clampStat(stats.happiness - 0.05 * dt),
      cleanliness: clampStat(stats.cleanliness - 0.05 * dt),
      energy: clampStat(stats.energy + 6.5 * dt),
    };
  }

  const danceFactor = pose === 'dance' ? 1.8 : 1.0;
  const chillFactor = pose === 'chill' ? 0.55 : 1.0;

  return {
    hunger: clampStat(stats.hunger - 0.28 * danceFactor * chillFactor * dt),
    happiness: clampStat(
      pose === 'dance'
        ? stats.happiness + 1.8 * dt
        : stats.happiness - 0.2 * chillFactor * dt
    ),
    cleanliness: clampStat(stats.cleanliness - 0.16 * danceFactor * chillFactor * dt),
    energy: clampStat(stats.energy - 0.24 * danceFactor * chillFactor * dt),
  };
}

export interface ActionResult {
  next: PetSaveData;
  message: string;
  reaction: DoroReaction;
  leveledUp: boolean;
  ok: boolean;
}

export function getSaveSynergyContext(data: PetSaveData, pose: DoroPose = 'chill') {
  const paidHats = data.unlockedHats.filter((id) => id !== 'none').length;
  const paidBows = data.unlockedBows.filter((id) => id !== 'lavender').length;
  const paidThemes = Math.max(0, data.room.unlockedThemes.length - 4);
  return {
    unlockedStyleCount: paidHats + paidBows,
    unlockedThemesCount: paidThemes,
    mood: getMood(data.stats, pose),
    hasStyledSet: data.style.hat !== 'none' && data.style.bowColor !== 'lavender',
  };
}

export function getSaveRpgMultipliers(
  data: PetSaveData,
  activeSwarmCount = 0,
  pose: DoroPose = 'chill'
) {
  return computeRpgMultipliers(
    data.rpg,
    data.level,
    activeSwarmCount,
    data.room.unlockedDecor.length,
    getSaveSynergyContext(data, pose)
  );
}

function finalizeAchievements(
  rpg: RpgState,
  level: number,
  totalPets: number,
  totalFeeds: number,
  totalTalks: number,
  data: PetSaveData,
  flappyBest = data.flappyBest,
  catchBest = data.catchBest,
  unlockedDecorCount = data.room.unlockedDecor.length,
  unlockedHatsCount = data.unlockedHats.filter((id) => id !== 'none').length
) {
  return evaluateNewAchievements({
    rpg,
    level,
    totalPets,
    totalFeeds,
    totalTalks,
    unlockedDecorCount,
    unlockedHatsCount,
    flappyBest,
    catchBest,
  });
}

export function applyTouchInteraction(
  data: PetSaveData,
  zone: TouchZone,
  isRub = false,
  rng: () => number = Math.random
): ActionResult {
  const mults = getSaveRpgMultipliers(data, 0, 'chill');
  let happinessDelta = 0;
  let energyDelta = 0;
  let cleanlinessDelta = 0;
  let xpGain = 0;
  let coinGain = 0;
  let reaction: DoroReaction = 'pet';
  let message = 'Purr~';

  if (zone === 'head') {
    happinessDelta = isRub ? 7 : 5;
    xpGain = isRub ? 8 : 5;
    coinGain = isRub ? 3 : 2;
    reaction = 'pet';
    message = isRub ? 'Mmm~ head pats!' : 'Boop! Hehe~';
  } else if (zone === 'face') {
    happinessDelta = 4;
    xpGain = 5;
    coinGain = 2;
    reaction = 'boop';
    message = 'Bweeh! My nose!';
  } else if (zone === 'tummy') {
    happinessDelta = 6;
    energyDelta = -1;
    xpGain = 6;
    coinGain = 3;
    reaction = 'tickle';
    message = 'Ehehe! That tickles!';
  } else {
    happinessDelta = 5;
    energyDelta = -2;
    cleanlinessDelta = -1;
    xpGain = 6;
    coinGain = 2;
    reaction = 'hop';
    message = 'Boing boing!';
  }

  const isCrit = rng() < mults.critChance;
  const isSuperPurr = mults.superPurrChance > 0 && rng() < mults.superPurrChance;
  const finalCoins = Math.max(1, Math.round(coinGain * mults.tapMult * (isCrit ? mults.critPower : 1)));
  const finalXp = Math.max(1, Math.round(xpGain * mults.xpMult * (isCrit ? 1.5 : 1)));
  const progressed = applyXp(data.level, data.xp, finalXp);
  const totalPets = data.totalPets + 1;
  const nextRpgBase: RpgState = {
    ...data.rpg,
    skillPoints: data.rpg.skillPoints + progressed.levelsGained,
    totalCoinsEarned: data.rpg.totalCoinsEarned + finalCoins + progressed.coinBonus,
    totalCrits: data.rpg.totalCrits + (isCrit ? 1 : 0),
  };
  const ach = finalizeAchievements(
    nextRpgBase,
    progressed.level,
    totalPets,
    data.totalFeeds,
    data.totalTalks,
    data
  );

  const superEnergy = isSuperPurr ? 5 : 0;
  const superClean = isSuperPurr ? 4 : 0;
  const superHappy = isSuperPurr ? 4 : 0;

  return {
    ok: true,
    reaction,
    message: progressed.leveledUp
      ? `Level ${progressed.level}! +${progressed.levelsGained} SP!`
      : ach.newlyUnlocked.length > 0
      ? `Badge: ${ach.newlyUnlocked[0].label}! +${ach.spGain} SP`
      : isCrit
      ? `CRIT! +${finalCoins}c ★`
      : isSuperPurr
      ? `Super Purr! +${finalCoins}c ♥`
      : message,
    leveledUp: progressed.leveledUp,
    next: {
      ...data,
      stats: {
        hunger: clampStat(data.stats.hunger),
        happiness: clampStat(data.stats.happiness + (happinessDelta + superHappy) * mults.healMult),
        cleanliness: clampStat(data.stats.cleanliness + cleanlinessDelta + superClean),
        energy: clampStat(data.stats.energy + energyDelta + superEnergy),
      },
      xp: progressed.xp,
      level: progressed.level,
      coins: data.coins + finalCoins + progressed.coinBonus + ach.coinGain,
      totalPets,
      rpg: {
        ...nextRpgBase,
        skillPoints: nextRpgBase.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...nextRpgBase.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
  };
}

export function applyFeed(
  data: PetSaveData,
  foodId: FoodId,
  rng: () => number = Math.random
): ActionResult {
  const food = FOODS.find((f) => f.id === foodId);
  if (!food) {
    return {
      ok: false,
      reaction: 'none',
      message: 'No snack found!',
      leveledUp: false,
      next: data,
    };
  }
  if (data.coins < food.cost) {
    return {
      ok: false,
      reaction: 'none',
      message: `Need ${food.cost} coins`,
      leveledUp: false,
      next: data,
    };
  }

  const mults = getSaveRpgMultipliers(data, 0, 'chill');
  const isCrit = rng() < mults.critChance;
  const baseCoins = food.cost === 0 ? 4 : 7;
  const coinReward = Math.max(1, Math.round(baseCoins * mults.feedMult * (isCrit ? mults.critPower : 1)));
  const xpReward = Math.max(1, Math.round(food.xp * mults.xpMult * (1 + data.rpg.upgrades.alchemy * 0.25)));
  const progressed = applyXp(data.level, data.xp, xpReward);
  const totalFeeds = data.totalFeeds + 1;
  const nextRpgBase: RpgState = {
    ...data.rpg,
    skillPoints: data.rpg.skillPoints + progressed.levelsGained,
    totalCoinsEarned: data.rpg.totalCoinsEarned + coinReward + progressed.coinBonus,
    totalCrits: data.rpg.totalCrits + (isCrit ? 1 : 0),
  };
  const ach = finalizeAchievements(
    nextRpgBase,
    progressed.level,
    data.totalPets,
    totalFeeds,
    data.totalTalks,
    data
  );

  return {
    ok: true,
    reaction: 'eat',
    message: progressed.leveledUp
      ? `Level ${progressed.level}! +${progressed.levelsGained} SP!`
      : ach.newlyUnlocked.length > 0
      ? `Badge: ${ach.newlyUnlocked[0].label}! +${ach.spGain} SP`
      : isCrit
      ? `CRIT SNACK! +${coinReward}c`
      : food.quote,
    leveledUp: progressed.leveledUp,
    next: {
      ...data,
      stats: {
        hunger: clampStat(data.stats.hunger + food.hunger * mults.healMult),
        happiness: clampStat(data.stats.happiness + food.happiness * mults.healMult),
        cleanliness: clampStat(data.stats.cleanliness + food.cleanliness),
        energy: clampStat(data.stats.energy + food.energy * mults.healMult),
      },
      xp: progressed.xp,
      level: progressed.level,
      coins: data.coins - food.cost + coinReward + progressed.coinBonus + ach.coinGain,
      totalFeeds,
      rpg: {
        ...nextRpgBase,
        skillPoints: nextRpgBase.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...nextRpgBase.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
  };
}

export function applyBath(data: PetSaveData): ActionResult {
  const mults = getSaveRpgMultipliers(data, 0, 'idle');
  const coinGain = Math.max(1, Math.round(9 * mults.coinMult));
  const progressed = applyXp(data.level, data.xp, Math.round(20 * mults.xpMult));
  const nextRpgBase: RpgState = {
    ...data.rpg,
    skillPoints: data.rpg.skillPoints + progressed.levelsGained,
    totalCoinsEarned: data.rpg.totalCoinsEarned + coinGain + progressed.coinBonus,
  };
  const ach = finalizeAchievements(
    nextRpgBase,
    progressed.level,
    data.totalPets,
    data.totalFeeds,
    data.totalTalks,
    data
  );
  return {
    ok: true,
    reaction: 'bath',
    message: progressed.leveledUp
      ? `Sparkling Lv ${progressed.level}! +${progressed.levelsGained} SP!`
      : 'Bubbles! So sparkly!',
    leveledUp: progressed.leveledUp,
    next: {
      ...data,
      stats: {
        ...data.stats,
        cleanliness: clampStat(data.stats.cleanliness + 36 * mults.healMult),
        happiness: clampStat(data.stats.happiness + 8 * mults.healMult),
        energy: clampStat(data.stats.energy - 2),
      },
      xp: progressed.xp,
      level: progressed.level,
      coins: data.coins + coinGain + progressed.coinBonus + ach.coinGain,
      rpg: {
        ...nextRpgBase,
        skillPoints: nextRpgBase.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...nextRpgBase.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
  };
}

export function applyPlayBall(data: PetSaveData): ActionResult {
  const mults = getSaveRpgMultipliers(data, 0, 'idle');
  const coinGain = Math.max(1, Math.round(12 * mults.coinMult));
  const progressed = applyXp(data.level, data.xp, Math.round(22 * mults.playXpMult));
  const nextRpgBase: RpgState = {
    ...data.rpg,
    skillPoints: data.rpg.skillPoints + progressed.levelsGained,
    totalCoinsEarned: data.rpg.totalCoinsEarned + coinGain + progressed.coinBonus,
  };
  const ach = finalizeAchievements(
    nextRpgBase,
    progressed.level,
    data.totalPets,
    data.totalFeeds,
    data.totalTalks,
    data
  );
  return {
    ok: true,
    reaction: 'play',
    message: progressed.leveledUp
      ? `Party Lv ${progressed.level}! +${progressed.levelsGained} SP!`
      : 'Wheee! Got the ball!',
    leveledUp: progressed.leveledUp,
    next: {
      ...data,
      stats: {
        ...data.stats,
        happiness: clampStat(data.stats.happiness + 20 * mults.healMult),
        energy: clampStat(data.stats.energy - 6),
        hunger: clampStat(data.stats.hunger - 4),
        cleanliness: clampStat(data.stats.cleanliness - 3),
      },
      xp: progressed.xp,
      level: progressed.level,
      coins: data.coins + coinGain + progressed.coinBonus + ach.coinGain,
      rpg: {
        ...nextRpgBase,
        skillPoints: nextRpgBase.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...nextRpgBase.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
  };
}

export function applyTalkReward(data: PetSaveData, spokenText: string): ActionResult {
  const trimmed = spokenText.trim().slice(0, 64);
  const mults = getSaveRpgMultipliers(data, 0, 'idle');
  const coinGain = Math.max(1, Math.round(6 * mults.coinMult));
  const progressed = applyXp(data.level, data.xp, Math.round(16 * mults.xpMult));
  const totalTalks = data.totalTalks + 1;
  const nextRpgBase: RpgState = {
    ...data.rpg,
    skillPoints: data.rpg.skillPoints + progressed.levelsGained,
    totalCoinsEarned: data.rpg.totalCoinsEarned + coinGain + progressed.coinBonus,
  };
  const ach = finalizeAchievements(
    nextRpgBase,
    progressed.level,
    data.totalPets,
    data.totalFeeds,
    totalTalks,
    data
  );
  return {
    ok: true,
    reaction: 'talk',
    message: trimmed || 'Doro~!',
    leveledUp: progressed.leveledUp,
    next: {
      ...data,
      stats: {
        ...data.stats,
        happiness: clampStat(data.stats.happiness + 10 * mults.healMult),
        energy: clampStat(data.stats.energy - 1),
      },
      xp: progressed.xp,
      level: progressed.level,
      coins: data.coins + coinGain + progressed.coinBonus + ach.coinGain,
      totalTalks,
      rpg: {
        ...nextRpgBase,
        skillPoints: nextRpgBase.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...nextRpgBase.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
  };
}

export function applyMinigameReward(
  data: PetSaveData,
  game: 'flappy' | 'catch',
  score: number,
  bonusCoins: number
): ActionResult {
  const safeScore = Math.max(0, Math.floor(score));
  const safeBonus = Math.max(0, Math.floor(bonusCoins));
  const mults = getSaveRpgMultipliers(data, 0, 'idle');
  const rawCoins = Math.min(220, Math.max(6, safeScore * (game === 'flappy' ? 4 : 2) + safeBonus));
  const coinsEarned = Math.round(rawCoins * mults.minigameMult);
  const xpEarned = Math.round(
    Math.min(180, Math.max(12, safeScore * (game === 'flappy' ? 5 : 3))) * mults.minigameXpMult
  );
  const progressed = applyXp(data.level, data.xp, xpEarned);
  const flappyBest = game === 'flappy' ? Math.max(data.flappyBest, safeScore) : data.flappyBest;
  const catchBest = game === 'catch' ? Math.max(data.catchBest, safeScore) : data.catchBest;
  const isNewBest =
    (game === 'flappy' && safeScore > data.flappyBest) ||
    (game === 'catch' && safeScore > data.catchBest);

  const nextRpgBase: RpgState = {
    ...data.rpg,
    skillPoints: data.rpg.skillPoints + progressed.levelsGained,
    totalCoinsEarned: data.rpg.totalCoinsEarned + coinsEarned + progressed.coinBonus,
  };
  const ach = finalizeAchievements(
    nextRpgBase,
    progressed.level,
    data.totalPets,
    data.totalFeeds,
    data.totalTalks,
    data,
    flappyBest,
    catchBest
  );

  return {
    ok: true,
    reaction: 'play',
    message: isNewBest
      ? `New best ${safeScore}! +${coinsEarned}c!`
      : progressed.leveledUp
      ? `Lv ${progressed.level}! +${progressed.levelsGained} SP!`
      : `Fun run! +${coinsEarned}c!`,
    leveledUp: progressed.leveledUp,
    next: {
      ...data,
      stats: {
        ...data.stats,
        happiness: clampStat(data.stats.happiness + Math.min(28, 10 + Math.floor(safeScore / 2))),
        energy: clampStat(data.stats.energy - 4),
      },
      xp: progressed.xp,
      level: progressed.level,
      coins: data.coins + coinsEarned + progressed.coinBonus + ach.coinGain,
      flappyBest,
      catchBest,
      rpg: {
        ...nextRpgBase,
        skillPoints: nextRpgBase.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...nextRpgBase.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
  };
}

export function selectOrUnlockHat(
  data: PetSaveData,
  hatId: HatId
): { ok: boolean; next: PetSaveData; message: string } {
  const item = HATS.find((h) => h.id === hatId);
  if (!item) return { ok: false, next: data, message: 'Unknown item' };

  if (data.unlockedHats.includes(hatId)) {
    return {
      ok: true,
      next: { ...data, style: { ...data.style, hat: hatId } },
      message: hatId === 'none' ? 'Natural hair!' : `Equipped ${item.label}!`,
    };
  }

  if (data.coins < item.cost) {
    return { ok: false, next: data, message: `Need ${item.cost} coins` };
  }

  const unlockedHats = [...data.unlockedHats, hatId];
  const ach = finalizeAchievements(
    data.rpg,
    data.level,
    data.totalPets,
    data.totalFeeds,
    data.totalTalks,
    data,
    data.flappyBest,
    data.catchBest,
    data.room.unlockedDecor.length,
    unlockedHats.filter((id) => id !== 'none').length
  );

  return {
    ok: true,
    next: {
      ...data,
      coins: data.coins - item.cost + ach.coinGain,
      unlockedHats,
      style: { ...data.style, hat: hatId },
      rpg: {
        ...data.rpg,
        skillPoints: data.rpg.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...data.rpg.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
    message:
      ach.newlyUnlocked.length > 0
        ? `Unlocked ${item.label}! Badge: ${ach.newlyUnlocked[0].label}`
        : `Unlocked ${item.label}! (+3% Coins)`,
  };
}

export function selectOrUnlockBow(
  data: PetSaveData,
  bowId: BowColorId
): { ok: boolean; next: PetSaveData; message: string } {
  const item = BOW_COLORS.find((b) => b.id === bowId);
  if (!item) return { ok: false, next: data, message: 'Unknown bow' };

  if (data.unlockedBows.includes(bowId)) {
    return {
      ok: true,
      next: { ...data, style: { ...data.style, bowColor: bowId } },
      message: `${item.label} ribbon!`,
    };
  }

  if (data.coins < item.cost) {
    return { ok: false, next: data, message: `Need ${item.cost} coins` };
  }

  return {
    ok: true,
    next: {
      ...data,
      coins: data.coins - item.cost,
      unlockedBows: [...data.unlockedBows, bowId],
      style: { ...data.style, bowColor: bowId },
    },
    message: `Unlocked ${item.label} bow! (+3% Coins)`,
  };
}

export function mapAmplitudeToMouthOpen(rms: number): number {
  if (!Number.isFinite(rms) || rms <= 0.015) return 0;
  return Math.max(0, Math.min(1, (rms - 0.015) * 4.2));
}

export function selectOrUnlockRoomTheme(
  data: PetSaveData,
  category: 'wall' | 'floor' | 'rug' | 'sky',
  themeId: RoomWallId | RoomFloorId | RoomRugId | RoomSkyId
): { ok: boolean; next: PetSaveData; message: string } {
  const list =
    category === 'wall'
      ? ROOM_WALLS
      : category === 'floor'
      ? ROOM_FLOORS
      : category === 'rug'
      ? ROOM_RUGS
      : ROOM_SKIES;
  const item = list.find((t) => t.id === themeId);
  if (!item) return { ok: false, next: data, message: 'Unknown theme' };
  const key = `${category}:${themeId}`;
  if (data.room.unlockedThemes.includes(key)) {
    return {
      ok: true,
      next: { ...data, room: { ...data.room, [category]: themeId } },
      message: `${item.label}!`,
    };
  }
  if (data.coins < item.cost) {
    return { ok: false, next: data, message: `Need ${item.cost}c` };
  }
  return {
    ok: true,
    next: {
      ...data,
      coins: data.coins - item.cost,
      room: {
        ...data.room,
        [category]: themeId,
        unlockedThemes: [...data.room.unlockedThemes, key],
      },
    },
    message: `Unlocked ${item.label}! (+4% XP)`,
  };
}

export function toggleOrUnlockRoomDecor(
  data: PetSaveData,
  decorId: RoomDecorId
): { ok: boolean; next: PetSaveData; message: string } {
  const def = ROOM_DECOR_ITEMS.find((d) => d.id === decorId);
  if (!def) return { ok: false, next: data, message: 'Unknown decor' };
  const isUnlocked = data.room.unlockedDecor.includes(decorId);
  if (isUnlocked) {
    const nextOn = !data.room.activeDecor[decorId];
    return {
      ok: true,
      next: {
        ...data,
        room: {
          ...data.room,
          activeDecor: { ...data.room.activeDecor, [decorId]: nextOn },
        },
      },
      message: nextOn ? `Placed ${def.label}!` : `Stored ${def.label}`,
    };
  }
  if (data.coins < def.cost) {
    return { ok: false, next: data, message: `Need ${def.cost}c` };
  }
  const unlockedDecor = [...data.room.unlockedDecor, decorId];
  const ach = finalizeAchievements(
    data.rpg,
    data.level,
    data.totalPets,
    data.totalFeeds,
    data.totalTalks,
    data,
    data.flappyBest,
    data.catchBest,
    unlockedDecor.length
  );
  return {
    ok: true,
    next: {
      ...data,
      coins: data.coins - def.cost + ach.coinGain,
      room: {
        ...data.room,
        unlockedDecor,
        activeDecor: { ...data.room.activeDecor, [decorId]: true },
      },
      rpg: {
        ...data.rpg,
        skillPoints: data.rpg.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...data.rpg.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
    message:
      ach.newlyUnlocked.length > 0
        ? `Unlocked ${def.label}! Badge: ${ach.newlyUnlocked[0].label}`
        : `Unlocked ${def.label}! (+2% Coins & XP)`,
  };
}

export function selectRoomDecorVariant(
  data: PetSaveData,
  decorId: RoomDecorId,
  variantIndex: number
): PetSaveData {
  const clamped = Math.max(0, Math.min(2, Math.floor(variantIndex)));
  return {
    ...data,
    room: {
      ...data.room,
      activeDecor: { ...data.room.activeDecor, [decorId]: true },
      decorVariants: { ...data.room.decorVariants, [decorId]: clamped },
    },
  };
}

export function applyIdleRpgTick(
  data: PetSaveData,
  dtSec: number,
  pose: DoroPose,
  activeSwarmCount: number
): { next: PetSaveData; leveledUp: boolean } {
  const mults = getSaveRpgMultipliers(data, activeSwarmCount, pose);
  const baseStats = decayStats(data.stats, dtSec * mults.decayMult, pose);
  const nextStats =
    pose === 'sleep' && mults.napRegenBonus > 0
      ? {
          ...baseStats,
          energy: clampStat(baseStats.energy + mults.napRegenBonus * dtSec),
        }
      : baseStats;
  const coinGain = mults.idleCoinsPerSec * dtSec;
  const xpGain = mults.idleXpPerSec * dtSec;
  const progressed = applyXp(data.level, data.xp, xpGain);
  const nextCoins = data.coins + coinGain + progressed.coinBonus;
  const nextRpg: RpgState = {
    ...data.rpg,
    skillPoints: data.rpg.skillPoints + progressed.levelsGained,
    totalCoinsEarned: data.rpg.totalCoinsEarned + coinGain + progressed.coinBonus,
  };
  const ach = finalizeAchievements(
    nextRpg,
    progressed.level,
    data.totalPets,
    data.totalFeeds,
    data.totalTalks,
    data
  );
  return {
    leveledUp: progressed.leveledUp,
    next: {
      ...data,
      stats: nextStats,
      coins: nextCoins + ach.coinGain,
      xp: progressed.xp,
      level: progressed.level,
      rpg: {
        ...nextRpg,
        skillPoints: nextRpg.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...nextRpg.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
  };
}

export function applyAllocateRpgAttribute(
  data: PetSaveData,
  attr: RpgAttributeId
): { ok: boolean; next: PetSaveData } {
  const res = allocateAttribute(data.rpg, attr);
  if (!res.ok) return { ok: false, next: data };
  return { ok: true, next: { ...data, rpg: res.next } };
}

export function applyBuyRpgUpgrade(
  data: PetSaveData,
  id: RpgUpgradeId
): { ok: boolean; next: PetSaveData; message: string } {
  const res = buyRpgUpgrade(data.rpg, data.coins, id);
  if (!res.ok) return { ok: false, next: data, message: res.message };
  return {
    ok: true,
    next: { ...data, coins: res.nextCoins, rpg: res.nextRpg },
    message: res.message,
  };
}

export function applyAscension(
  data: PetSaveData
): { ok: boolean; next: PetSaveData; essenceGained: number; message: string } {
  const gain = getAscensionGain(data.level);
  if (gain <= 0) {
    return { ok: false, next: data, essenceGained: 0, message: 'Reach Lv 10 to Ascend!' };
  }
  const nextRpg: RpgState = {
    ...data.rpg,
    ascensions: data.rpg.ascensions + 1,
    starEssence: data.rpg.starEssence + gain,
    skillPoints: data.rpg.skillPoints + 2 + gain,
  };
  const ach = evaluateNewAchievements({
    rpg: nextRpg,
    level: 1,
    totalPets: data.totalPets,
    totalFeeds: data.totalFeeds,
    unlockedDecorCount: data.room.unlockedDecor.length,
  });
  return {
    ok: true,
    essenceGained: gain,
    message: `Ascended! +${gain} Star Essence!`,
    next: {
      ...data,
      level: 1,
      xp: 0,
      coins: 120 + ach.coinGain,
      stats: { hunger: 100, happiness: 100, cleanliness: 100, energy: 100 },
      rpg: {
        ...nextRpg,
        skillPoints: nextRpg.skillPoints + ach.spGain,
        unlockedAchievements: [
          ...nextRpg.unlockedAchievements,
          ...ach.newlyUnlocked.map((a) => a.id),
        ],
      },
    },
  };
}

export function parseSaveData(raw: string | null): PetSaveData {
  const fallback = createInitialSaveData();
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<PetSaveData>;
    const stats = parsed.stats ?? fallback.stats;
    const validHat = HATS.some((h) => h.id === parsed.style?.hat)
      ? (parsed.style!.hat as HatId)
      : fallback.style.hat;
    const validBow = BOW_COLORS.some((b) => b.id === parsed.style?.bowColor)
      ? (parsed.style!.bowColor as BowColorId)
      : fallback.style.bowColor;

    const unlockedHats: HatId[] = Array.isArray(parsed.unlockedHats)
      ? Array.from(
          new Set<HatId>([
            'none',
            ...parsed.unlockedHats.filter((id): id is HatId => HATS.some((h) => h.id === id)),
          ])
        )
      : fallback.unlockedHats;

    const unlockedBows: BowColorId[] = Array.isArray(parsed.unlockedBows)
      ? Array.from(
          new Set<BowColorId>([
            'lavender',
            ...parsed.unlockedBows.filter((id): id is BowColorId =>
              BOW_COLORS.some((b) => b.id === id)
            ),
          ])
        )
      : fallback.unlockedBows;

    const safeNum = (v: unknown, fb: number): number => {
      const n = Number(v);
      return Number.isFinite(n) ? n : fb;
    };

    return {
      stats: {
        hunger: clampStat(safeNum(stats.hunger, fallback.stats.hunger)),
        happiness: clampStat(safeNum(stats.happiness, fallback.stats.happiness)),
        cleanliness: clampStat(safeNum(stats.cleanliness, fallback.stats.cleanliness)),
        energy: clampStat(safeNum(stats.energy, fallback.stats.energy)),
      },
      coins: Math.max(0, safeNum(parsed.coins, fallback.coins)),
      xp: Math.max(0, safeNum(parsed.xp, fallback.xp)),
      level: Math.max(1, Math.floor(safeNum(parsed.level, fallback.level))),
      totalPets: Math.max(0, Math.floor(safeNum(parsed.totalPets, fallback.totalPets))),
      totalTalks: Math.max(0, Math.floor(safeNum(parsed.totalTalks, fallback.totalTalks))),
      totalFeeds: Math.max(0, Math.floor(safeNum(parsed.totalFeeds, fallback.totalFeeds))),
      bestMoodStreakSec: Math.max(
        0,
        safeNum(parsed.bestMoodStreakSec, fallback.bestMoodStreakSec)
      ),
      flappyBest: Math.max(0, Math.floor(safeNum(parsed.flappyBest, fallback.flappyBest))),
      catchBest: Math.max(0, Math.floor(safeNum(parsed.catchBest, fallback.catchBest))),
      style: {
        hat: unlockedHats.includes(validHat) ? validHat : 'none',
        bowColor: unlockedBows.includes(validBow) ? validBow : 'lavender',
      },
      unlockedHats,
      unlockedBows,
      rpg: sanitizeRpgState(parsed.rpg),
      room: sanitizeRoomState(parsed.room),
    };
  } catch {
    return fallback;
  }
}

export function loadSaveData(): PetSaveData {
  try {
    return parseSaveData(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return createInitialSaveData();
  }
}

export function persistSaveData(data: PetSaveData): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}
