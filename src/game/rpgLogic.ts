/**
 * Pure decoupled Incremental RPG progression engine for Talking Doro!
 * Handles Attributes (SP), Upgrades (geometric costs), Achievements,
 * Idle CPS/XPS, Critical rewards, Ranks, and Golden Doro Ascension (Prestige).
 */

export type RpgAttributeId = 'charm' | 'vitality' | 'acrobatics' | 'harmony';

export type RpgUpgradeId =
  | 'headpat'
  | 'orchard'
  | 'swarmPower'
  | 'alchemy'
  | 'cozyAura'
  | 'arcadeReflex'
  | 'critSpark'
  | 'decorSynergy';

export interface RpgState {
  skillPoints: number;
  attributes: Record<RpgAttributeId, number>;
  upgrades: Record<RpgUpgradeId, number>;
  ascensions: number;
  starEssence: number;
  totalCoinsEarned: number;
  totalCrits: number;
  unlockedAchievements: string[];
}

export interface RpgUpgradeDef {
  id: RpgUpgradeId;
  label: string;
  desc: string;
  baseCost: number;
  growth: number;
  maxLevel: number;
  accent: string;
}

export interface RpgAttributeDef {
  id: RpgAttributeId;
  label: string;
  shortDesc: string;
  accent: string;
}

export interface AchievementDef {
  id: string;
  label: string;
  desc: string;
  spReward: number;
  coinReward: number;
}

export const RPG_ATTRIBUTES: RpgAttributeDef[] = [
  { id: 'charm', label: 'Charm', shortDesc: '+12% Coins & +0.8% Crit / pt', accent: '#f274a4' },
  { id: 'vitality', label: 'Vitality', shortDesc: '+9% Care Heal, -4% Decay / pt', accent: '#6ec47e' },
  { id: 'acrobatics', label: 'Acrobatics', shortDesc: '+14% Games & +5% Play XP / pt', accent: '#56b4f0' },
  { id: 'harmony', label: 'Harmony', shortDesc: '+12% XP & Swarm Aura / pt', accent: '#9b8ee0' },
];

export const RPG_UPGRADES: RpgUpgradeDef[] = [
  {
    id: 'headpat',
    label: 'Headpat Mastery',
    desc: '+25% pet coins & +5% Super Purr heal',
    baseCost: 25,
    growth: 1.55,
    maxLevel: 50,
    accent: '#f7b3d6',
  },
  {
    id: 'orchard',
    label: 'Orange Orchard',
    desc: '+1.8 idle coins/sec per rank',
    baseCost: 30,
    growth: 1.48,
    maxLevel: 50,
    accent: '#ffb366',
  },
  {
    id: 'swarmPower',
    label: 'Swarm Tactics',
    desc: '+0.22 idle c/s per active mini-Doro',
    baseCost: 60,
    growth: 1.62,
    maxLevel: 30,
    accent: '#d8a6ff',
  },
  {
    id: 'alchemy',
    label: 'Snack Alchemy',
    desc: '+25% XP & coins from treats',
    baseCost: 40,
    growth: 1.58,
    maxLevel: 30,
    accent: '#ffe078',
  },
  {
    id: 'cozyAura',
    label: 'Cozy Aura',
    desc: '+1.2 idle XP/s, -5% decay & +0.8 nap/s',
    baseCost: 50,
    growth: 1.58,
    maxLevel: 30,
    accent: '#90e0c4',
  },
  {
    id: 'arcadeReflex',
    label: 'Arcade Reflex',
    desc: '+25% minigame coin & XP payout',
    baseCost: 45,
    growth: 1.55,
    maxLevel: 40,
    accent: '#8cd0ff',
  },
  {
    id: 'critSpark',
    label: 'Crit Spark',
    desc: '+5% crit rate, +0.2x crit power',
    baseCost: 75,
    growth: 1.72,
    maxLevel: 15,
    accent: '#ff8da1',
  },
  {
    id: 'decorSynergy',
    label: 'Decor Synergy',
    desc: '+5% coins per room item unlocked',
    baseCost: 85,
    growth: 1.65,
    maxLevel: 25,
    accent: '#ffd166',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'pet_10', label: 'Soft Paws', desc: 'Pet Doro 10 times', spReward: 1, coinReward: 30 },
  { id: 'pet_50', label: 'Headpat Legend', desc: 'Pet Doro 50 times', spReward: 2, coinReward: 120 },
  { id: 'feed_10', label: 'Mikan Lover', desc: 'Feed Doro 10 snacks', spReward: 1, coinReward: 40 },
  { id: 'talk_10', label: 'Chatterbox', desc: 'Talk with Doro 10 times', spReward: 1, coinReward: 35 },
  { id: 'crit_10', label: 'Lucky Star', desc: 'Trigger 10 critical bursts', spReward: 1, coinReward: 55 },
  { id: 'lvl_5', label: 'Cozy Knight', desc: 'Reach Level 5', spReward: 2, coinReward: 100 },
  { id: 'lvl_10', label: 'Starlight Diva', desc: 'Reach Level 10', spReward: 3, coinReward: 250 },
  { id: 'hat_3', label: 'Fashionista', desc: 'Unlock 3 hats or accessories', spReward: 1, coinReward: 40 },
  { id: 'hat_8', label: 'Couture Icon', desc: 'Unlock 8 hats or accessories', spReward: 2, coinReward: 140 },
  { id: 'decor_1', label: 'First Accent', desc: 'Unlock your first room decoration', spReward: 1, coinReward: 25 },
  { id: 'decor_5', label: 'Room Stylist', desc: 'Unlock 5 room decor items', spReward: 1, coinReward: 60 },
  { id: 'decor_12', label: 'Interior Architect', desc: 'Unlock 12 room decor items', spReward: 2, coinReward: 180 },
  { id: 'decor_24', label: 'Diorama Master', desc: 'Unlock 24 room decor items', spReward: 3, coinReward: 350 },
  { id: 'flappy_10', label: 'Sky Ace', desc: 'Score 10+ in Flappy Doro', spReward: 2, coinReward: 85 },
  { id: 'catch_25', label: 'Treat Ninja', desc: 'Score 25+ in Doro Catch', spReward: 2, coinReward: 85 },
  { id: 'ascend_1', label: 'Golden Rebirth', desc: 'Ascend for the first time', spReward: 4, coinReward: 300 },
];

export function createInitialRpgState(): RpgState {
  return {
    skillPoints: 2, // Start with 2 free Skill Points so players can immediately customize Doro's build!
    attributes: {
      charm: 1,
      vitality: 1,
      acrobatics: 1,
      harmony: 1,
    },
    upgrades: {
      headpat: 0,
      orchard: 0,
      swarmPower: 0,
      alchemy: 0,
      cozyAura: 0,
      arcadeReflex: 0,
      critSpark: 0,
      decorSynergy: 0,
    },
    ascensions: 0,
    starEssence: 0,
    totalCoinsEarned: 60,
    totalCrits: 0,
    unlockedAchievements: [],
  };
}

export function getDoroRankTitle(level: number, ascensions: number): string {
  if (ascensions >= 3) return 'Celestial Doro';
  if (ascensions >= 1) return 'Ascended Idol';
  if (level >= 25) return 'Goddess of Chilling';
  if (level >= 18) return 'Arch-Mikan Queen';
  if (level >= 12) return 'Starlight Diva';
  if (level >= 8) return 'Swarm Commander';
  if (level >= 5) return 'Orchard Knight';
  if (level >= 3) return 'Cozy Lounger';
  return 'Smol Bean';
}

export function getUpgradeCost(def: RpgUpgradeDef, currentRank: number): number {
  return Math.round(def.baseCost * Math.pow(def.growth, Math.max(0, currentRank)));
}

export interface RpgMultipliers {
  essenceMult: number;
  decorBonusPct: number;
  styleBonusPct: number;
  themeBonusPct: number;
  moodMult: number;
  styledSetBonus: boolean;
  coinMult: number;
  xpMult: number;
  tapMult: number;
  feedMult: number;
  minigameMult: number;
  minigameXpMult: number;
  playXpMult: number;
  superPurrChance: number;
  napRegenBonus: number;
  decayMult: number;
  healMult: number;
  critChance: number;
  critPower: number;
  idleCoinsPerSec: number;
  idleXpPerSec: number;
}

export interface RpgSynergyContext {
  unlockedStyleCount?: number; // paid hats + bows unlocked
  unlockedThemesCount?: number; // paid room themes unlocked
  mood?: 'ecstatic' | 'happy' | 'chill' | 'hungry' | 'sleepy' | 'grumpy';
  hasStyledSet?: boolean; // wearing a hat AND a non-default bow
}

export function computeRpgMultipliers(
  rpg: RpgState,
  level: number,
  activeSwarmCount: number,
  unlockedDecorCount: number,
  ctx?: RpgSynergyContext
): RpgMultipliers {
  const styleCount = Math.max(0, ctx?.unlockedStyleCount ?? 0);
  const themeCount = Math.max(0, ctx?.unlockedThemesCount ?? 0);
  const styledSetBonus = Boolean(ctx?.hasStyledSet);
  const mood = ctx?.mood ?? 'chill';

  const moodMult =
    mood === 'ecstatic'
      ? 1.35
      : mood === 'happy'
      ? 1.15
      : mood === 'chill'
      ? 1.0
      : 0.78;

  const essenceMult = 1 + rpg.starEssence * 0.25;
  const decorBonusPct = (2 + rpg.upgrades.decorSynergy * 5) * unlockedDecorCount;
  const styleBonusPct = styleCount * 3;
  const themeBonusPct = themeCount * 4;
  const setMult = styledSetBonus ? 1.1 : 1.0;

  const decorMult = 1 + decorBonusPct / 100;
  const styleMult = 1 + styleBonusPct / 100;
  const themeMult = 1 + themeBonusPct / 100;
  const charmMult = 1 + rpg.attributes.charm * 0.12;
  const harmonyMult = 1 + rpg.attributes.harmony * 0.12;
  const acroMult = 1 + rpg.attributes.acrobatics * 0.14;
  const vitality = rpg.attributes.vitality;

  const coinMult = essenceMult * charmMult * decorMult * styleMult * setMult * moodMult;
  const xpMult =
    essenceMult * harmonyMult * (1 + unlockedDecorCount * 0.02) * themeMult * setMult * moodMult;
  const tapMult = coinMult * (1 + rpg.upgrades.headpat * 0.25);
  const feedMult = coinMult * (1 + rpg.upgrades.alchemy * 0.25);
  const minigameMult =
    essenceMult * acroMult * (1 + rpg.upgrades.arcadeReflex * 0.25) * setMult * moodMult;
  const minigameXpMult = xpMult * (1 + rpg.upgrades.arcadeReflex * 0.25);
  const playXpMult = xpMult * (1 + rpg.attributes.acrobatics * 0.05);
  const superPurrChance = Math.min(0.65, rpg.upgrades.headpat * 0.05);
  const napRegenBonus = rpg.upgrades.cozyAura * 0.8;
  const decayMult = Math.max(0.3, 1 - vitality * 0.04 - rpg.upgrades.cozyAura * 0.05);
  const healMult = 1 + vitality * 0.09;
  const critChance = Math.min(0.65, 0.05 + rpg.upgrades.critSpark * 0.05 + rpg.attributes.charm * 0.008);
  const critPower = 2.5 + rpg.upgrades.critSpark * 0.2;

  const baseIdleCoins =
    0.35 +
    level * 0.2 +
    rpg.upgrades.orchard * 1.8 +
    unlockedDecorCount * 0.45 +
    activeSwarmCount * (0.05 + rpg.upgrades.swarmPower * 0.22);
  const idleCoinsPerSec = Number((baseIdleCoins * coinMult).toFixed(2));

  const baseIdleXp =
    0.2 +
    rpg.upgrades.cozyAura * 1.2 +
    activeSwarmCount * (0.018 + rpg.attributes.harmony * 0.008);
  const idleXpPerSec = Number((baseIdleXp * xpMult).toFixed(2));

  return {
    essenceMult,
    decorBonusPct,
    styleBonusPct,
    themeBonusPct,
    moodMult,
    styledSetBonus,
    coinMult,
    xpMult,
    tapMult,
    feedMult,
    minigameMult,
    minigameXpMult,
    playXpMult,
    superPurrChance,
    napRegenBonus,
    decayMult,
    healMult,
    critChance,
    critPower,
    idleCoinsPerSec,
    idleXpPerSec,
  };
}

export function getAscensionGain(level: number): number {
  if (level < 10) return 0;
  return Math.max(1, Math.floor((level - 8) / 2));
}

export function allocateAttribute(
  rpg: RpgState,
  attr: RpgAttributeId
): { ok: boolean; next: RpgState } {
  if (rpg.skillPoints <= 0) return { ok: false, next: rpg };
  return {
    ok: true,
    next: {
      ...rpg,
      skillPoints: rpg.skillPoints - 1,
      attributes: {
        ...rpg.attributes,
        [attr]: (rpg.attributes[attr] ?? 0) + 1,
      },
    },
  };
}

export function buyRpgUpgrade(
  rpg: RpgState,
  coins: number,
  id: RpgUpgradeId
): { ok: boolean; nextRpg: RpgState; nextCoins: number; message: string } {
  const def = RPG_UPGRADES.find((u) => u.id === id);
  if (!def) return { ok: false, nextRpg: rpg, nextCoins: coins, message: 'Unknown upgrade' };
  const cur = rpg.upgrades[id] ?? 0;
  if (cur >= def.maxLevel) {
    return { ok: false, nextRpg: rpg, nextCoins: coins, message: 'Max rank reached!' };
  }
  const cost = getUpgradeCost(def, cur);
  if (coins < cost) {
    return { ok: false, nextRpg: rpg, nextCoins: coins, message: `Need ${cost}c` };
  }
  return {
    ok: true,
    nextCoins: coins - cost,
    nextRpg: {
      ...rpg,
      upgrades: {
        ...rpg.upgrades,
        [id]: cur + 1,
      },
    },
    message: `${def.label} Lv ${cur + 1}!`,
  };
}

export function sanitizeRpgState(raw: unknown): RpgState {
  const fb = createInitialRpgState();
  if (!raw || typeof raw !== 'object') return fb;
  const src = raw as Partial<RpgState>;
  const safeNum = (v: unknown, def: number): number => {
    const n = Number(v);
    return Number.isFinite(n) ? n : def;
  };
  const safeInt = (v: unknown, def: number): number => Math.max(0, Math.floor(safeNum(v, def)));
  const attributes: Record<RpgAttributeId, number> = {
    charm: safeInt(src.attributes?.charm, fb.attributes.charm),
    vitality: safeInt(src.attributes?.vitality, fb.attributes.vitality),
    acrobatics: safeInt(src.attributes?.acrobatics, fb.attributes.acrobatics),
    harmony: safeInt(src.attributes?.harmony, fb.attributes.harmony),
  };
  const upgrades: Record<RpgUpgradeId, number> = {
    headpat: safeInt(src.upgrades?.headpat, 0),
    orchard: safeInt(src.upgrades?.orchard, 0),
    swarmPower: safeInt(src.upgrades?.swarmPower, 0),
    alchemy: safeInt(src.upgrades?.alchemy, 0),
    cozyAura: safeInt(src.upgrades?.cozyAura, 0),
    arcadeReflex: safeInt(src.upgrades?.arcadeReflex, 0),
    critSpark: safeInt(src.upgrades?.critSpark, 0),
    decorSynergy: safeInt(src.upgrades?.decorSynergy, 0),
  };
  const unlockedAchievements = Array.isArray(src.unlockedAchievements)
    ? src.unlockedAchievements.filter((id): id is string => typeof id === 'string')
    : [];
  return {
    skillPoints: safeInt(src.skillPoints, fb.skillPoints),
    attributes,
    upgrades,
    ascensions: safeInt(src.ascensions, 0),
    starEssence: safeInt(src.starEssence, 0),
    totalCoinsEarned: Math.max(0, safeNum(src.totalCoinsEarned, fb.totalCoinsEarned)),
    totalCrits: safeInt(src.totalCrits, 0),
    unlockedAchievements: Array.from(new Set(unlockedAchievements)),
  };
}

export function evaluateNewAchievements(params: {
  rpg: RpgState;
  level: number;
  totalPets: number;
  totalFeeds: number;
  unlockedDecorCount: number;
  totalTalks?: number;
  unlockedHatsCount?: number;
  flappyBest?: number;
  catchBest?: number;
}): { newlyUnlocked: AchievementDef[]; spGain: number; coinGain: number } {
  const {
    rpg,
    level,
    totalPets,
    totalFeeds,
    unlockedDecorCount,
    totalTalks = 0,
    unlockedHatsCount = 0,
    flappyBest = 0,
    catchBest = 0,
  } = params;
  const newlyUnlocked: AchievementDef[] = [];
  const check = (id: string, cond: boolean) => {
    if (cond && !rpg.unlockedAchievements.includes(id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) newlyUnlocked.push(def);
    }
  };
  check('pet_10', totalPets >= 10);
  check('pet_50', totalPets >= 50);
  check('feed_10', totalFeeds >= 10);
  check('talk_10', totalTalks >= 10);
  check('crit_10', rpg.totalCrits >= 10);
  check('lvl_5', level >= 5);
  check('lvl_10', level >= 10);
  check('hat_3', unlockedHatsCount >= 3);
  check('hat_8', unlockedHatsCount >= 8);
  check('decor_1', unlockedDecorCount >= 1);
  check('decor_5', unlockedDecorCount >= 5);
  check('decor_12', unlockedDecorCount >= 12);
  check('decor_24', unlockedDecorCount >= 24);
  check('flappy_10', flappyBest >= 10);
  check('catch_25', catchBest >= 25);
  check('ascend_1', rpg.ascensions >= 1);

  return {
    newlyUnlocked,
    spGain: newlyUnlocked.reduce((sum, a) => sum + a.spReward, 0),
    coinGain: newlyUnlocked.reduce((sum, a) => sum + a.coinReward, 0),
  };
}
