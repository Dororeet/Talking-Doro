import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOW_COLORS,
  HATS,
  applyBath,
  applyFeed,
  applyMinigameReward,
  applyPlayBall,
  applyTalkReward,
  applyTouchInteraction,
  applyXp,
  clampStat,
  createInitialSaveData,
  decayStats,
  getMood,
  getSaveRpgMultipliers,
  getSwarmCount,
  getSwarmLabel,
  mapAmplitudeToMouthOpen,
  nextSwarmMode,
  parseSaveData,
  selectOrUnlockBow,
  selectOrUnlockHat,
  xpForLevel,
} from './petLogic';
import {
  createCatchState,
  createFlappyState,
  flapDoro,
  stepCatchState,
  stepFlappyState,
} from './minigameLogic';

test('clampStat clamps out-of-range and NaN values', () => {
  assert.equal(clampStat(-20), 0);
  assert.equal(clampStat(150), 100);
  assert.equal(clampStat(Number.NaN), 0);
  assert.equal(clampStat(42.5), 42.5);
});

test('decayStats drains gently when awake and recharges energy while sleeping', () => {
  const start = { hunger: 80, happiness: 80, cleanliness: 80, energy: 40 };
  const awake = decayStats(start, 2, 'idle');
  assert.ok(awake.hunger < start.hunger);
  assert.ok(awake.energy < start.energy);

  const chilling = decayStats(start, 2, 'chill');
  assert.ok(chilling.hunger > awake.hunger);

  const sleeping = decayStats(start, 2, 'sleep');
  assert.ok(sleeping.energy > start.energy);
});

test('applyXp levels up across multiple thresholds and awards coin bonuses', () => {
  const req1 = xpForLevel(1);
  const res = applyXp(1, req1 - 5, 15);
  assert.equal(res.level, 2);
  assert.equal(res.xp, 10);
  assert.equal(res.leveledUp, true);
  assert.ok(res.coinBonus > 0);
});

test('touch interactions reward happiness, xp, coins, and increment pets', () => {
  const init = createInitialSaveData();
  const res = applyTouchInteraction(init, 'head', true);
  assert.equal(res.ok, true);
  assert.equal(res.reaction, 'pet');
  assert.equal(res.next.totalPets, 1);
  assert.ok(res.next.stats.happiness >= init.stats.happiness);
  assert.ok(res.next.coins > init.coins);
});

test('feeding checks coin balance and updates hunger and feeds count', () => {
  const init = createInitialSaveData();
  const freeFeed = applyFeed(init, 'orange');
  assert.equal(freeFeed.ok, true);
  assert.equal(freeFeed.reaction, 'eat');
  assert.equal(freeFeed.next.totalFeeds, 1);
  assert.ok(freeFeed.next.stats.hunger > init.stats.hunger);

  const broke = { ...init, coins: 0 };
  const denied = applyFeed(broke, 'cake');
  assert.equal(denied.ok, false);
  assert.equal(denied.next.totalFeeds, 0);
});

test('bath, play ball, and talk actions update corresponding stats', () => {
  const dirty = createInitialSaveData();
  dirty.stats.cleanliness = 30;
  const bath = applyBath(dirty);
  assert.ok(bath.next.stats.cleanliness > dirty.stats.cleanliness);

  const play = applyPlayBall(dirty);
  assert.ok(play.next.stats.happiness > dirty.stats.happiness);

  const talk = applyTalkReward(dirty, 'Hello Doro');
  assert.equal(talk.message, 'Hello Doro');
  assert.equal(talk.next.totalTalks, 1);
});

test('unlocking and equipping hats and bows respects coin cost', () => {
  const rich = { ...createInitialSaveData(), coins: 200 };
  const buyCrown = selectOrUnlockHat(rich, 'crown');
  assert.equal(buyCrown.ok, true);
  assert.equal(buyCrown.next.style.hat, 'crown');
  assert.ok(buyCrown.next.unlockedHats.includes('crown'));

  const buyMint = selectOrUnlockBow(buyCrown.next, 'mint');
  assert.equal(buyMint.ok, true);
  assert.equal(buyMint.next.style.bowColor, 'mint');

  const poor = { ...createInitialSaveData(), coins: 0 };
  const failCrown = selectOrUnlockHat(poor, 'crown');
  assert.equal(failCrown.ok, false);
});

test('getMood reflects critical needs and poses', () => {
  assert.equal(getMood({ hunger: 90, happiness: 90, cleanliness: 90, energy: 90 }, 'sleep'), 'sleepy');
  assert.equal(getMood({ hunger: 10, happiness: 90, cleanliness: 90, energy: 90 }, 'idle'), 'hungry');
  assert.equal(getMood({ hunger: 90, happiness: 95, cleanliness: 90, energy: 90 }, 'idle'), 'ecstatic');
});

test('mapAmplitudeToMouthOpen gates quiet noise and clamps loud peaks', () => {
  assert.equal(mapAmplitudeToMouthOpen(0.0), 0);
  assert.equal(mapAmplitudeToMouthOpen(0.01), 0);
  assert.ok(mapAmplitudeToMouthOpen(0.12) > 0.2);
  assert.equal(mapAmplitudeToMouthOpen(1.5), 1);
});

test('parseSaveData sanitizes malformed or partial JSON', () => {
  const corrupt = parseSaveData('{bad-json');
  assert.equal(corrupt.level, 1);

  const partial = parseSaveData(
    JSON.stringify({
      coins: 120,
      stats: { hunger: 999, happiness: -5 },
      style: { hat: 'crown', bowColor: 'nonexistent' },
    })
  );
  assert.equal(partial.coins, 120);
  assert.equal(partial.stats.hunger, 100);
  assert.equal(partial.stats.happiness, 0);
  // crown is locked so it falls back to none
  assert.equal(partial.style.hat, 'none');
  assert.equal(partial.style.bowColor, 'lavender');
});

test('swarm mode cycles Off -> Swarm 16 -> Mega 48 -> MEGA 96 -> Off with labels', () => {
  assert.equal(nextSwarmMode(0), 1);
  assert.equal(nextSwarmMode(1), 2);
  assert.equal(nextSwarmMode(2), 3);
  assert.equal(nextSwarmMode(3), 0);

  assert.equal(getSwarmCount(0), 0);
  assert.equal(getSwarmCount(1), 16);
  assert.equal(getSwarmCount(2), 48);
  assert.equal(getSwarmCount(3), 96);

  assert.equal(getSwarmLabel(0), 'Swarm');
  assert.equal(getSwarmLabel(1), 'Swarm 16');
  assert.equal(getSwarmLabel(2), 'Mega 48');
  assert.equal(getSwarmLabel(3), 'MEGA 96');
});

test('applyMinigameReward updates coins, xp, happiness, and high scores', () => {
  const init = createInitialSaveData();
  const res = applyMinigameReward(init, 'flappy', 7, 9);
  assert.equal(res.next.flappyBest, 7);
  assert.ok(res.next.coins > init.coins);
  assert.ok(res.next.xp > init.xp || res.next.level > init.level);

  const lower = applyMinigameReward(res.next, 'flappy', 3, 0);
  assert.equal(lower.next.flappyBest, 7);
});

test('Flappy Doro flaps upward, applies gravity, spawns pipes, and detects ground crash', () => {
  const ready = createFlappyState(520, 420);
  const flapped = flapDoro(ready);
  assert.equal(flapped.status, 'playing');
  assert.ok(flapped.doroVy < 0);

  let cur = flapped;
  for (let i = 0; i < 45; i++) {
    cur = stepFlappyState(cur, 0.04, () => 0.5).next;
  }
  assert.ok(cur.pipes.length >= 1);

  // Drop straight to ground without flapping -> gameover
  let falling = flapDoro(createFlappyState(520, 420));
  for (let i = 0; i < 120 && falling.status !== 'gameover'; i++) {
    falling = stepFlappyState(falling, 0.04, () => 0.5).next;
  }
  assert.equal(falling.status, 'gameover');
});

test('Doro Catch tracks falling treats, counts timer down, and ends cleanly at zero', () => {
  const state = { ...createCatchState(520, 420), status: 'playing' as const, timeLeft: 0.08 };
  const step1 = stepCatchState(state, 0.05, () => 0.2);
  assert.equal(step1.events.finished, false);
  const step2 = stepCatchState(step1.next, 0.05, () => 0.2);
  assert.equal(step2.events.finished, true);
  assert.equal(step2.next.status, 'gameover');
});

test('Christmas hats and festive bows require coins and unlock cleanly', () => {
  const init = createInitialSaveData();
  assert.deepEqual(init.unlockedHats, ['none']);
  assert.deepEqual(init.unlockedBows, ['lavender']);

  // Every non-default hat and bow must cost coins
  for (const h of HATS) {
    if (h.id === 'none') assert.equal(h.cost, 0);
    else assert.ok(h.cost > 0, `Hat ${h.id} must cost coins`);
  }
  for (const b of BOW_COLORS) {
    if (b.id === 'lavender') assert.equal(b.cost, 0);
    else assert.ok(b.cost > 0, `Bow ${b.id} must cost coins`);
  }

  const broke = { ...init, coins: 0 };
  assert.equal(selectOrUnlockHat(broke, 'santa').ok, false);
  assert.equal(selectOrUnlockBow(broke, 'holly').ok, false);

  const rich = { ...init, coins: 120 };
  const buySanta = selectOrUnlockHat(rich, 'santa');
  assert.equal(buySanta.ok, true);
  assert.equal(buySanta.next.style.hat, 'santa');
  const buyHolly = selectOrUnlockBow(buySanta.next, 'holly');
  assert.equal(buyHolly.ok, true);
  assert.equal(buyHolly.next.style.bowColor, 'holly');

  const buyAntlers = selectOrUnlockHat(buyHolly.next, 'antlers');
  assert.equal(buyAntlers.ok, true);
  assert.equal(buyAntlers.next.style.hat, 'antlers');
  assert.ok(buyAntlers.next.unlockedHats.includes('antlers'));
});

test('Flappy spawns candy-cane style pipes and Catch spawns high-value gifts', () => {
  let flappy = flapDoro(createFlappyState(520, 420));
  const styles = new Set<string>();
  for (let i = 0; i < 240; i++) {
    flappy = stepFlappyState(flappy, 0.04, () => 0.5).next;
    flappy.pipes.forEach((p) => styles.add(p.style));
    if (flappy.status === 'gameover') break;
    if (flappy.doroY > 230) flappy = flapDoro(flappy);
  }
  assert.ok(styles.has('candy') || styles.has('milk') || styles.has('pillar'));

  const catchState = {
    ...createCatchState(520, 420),
    status: 'playing' as const,
    items: [{ id: 1, x: 260, y: 340, vy: 200, kind: 'gift' as const, radius: 18 }],
  };
  const caught = stepCatchState(catchState, 0.04, () => 0.99);
  assert.equal(caught.events.caughtGift, true);
  assert.equal(caught.next.score, 5);
  assert.equal(caught.next.oranges, 2);
});

import {
  ROOM_DECOR_ITEMS,
  createInitialRoomState,
  sanitizeRoomState,
} from './roomDecor';
import {
  computeRpgMultipliers,
  getAscensionGain,
  getDoroRankTitle,
  getUpgradeCost,
  RPG_UPGRADES,
} from './rpgLogic';
import {
  applyAllocateRpgAttribute,
  applyAscension,
  applyBuyRpgUpgrade,
  applyIdleRpgTick,
  selectOrUnlockRoomTheme,
  selectRoomDecorVariant,
  toggleOrUnlockRoomDecor,
} from './petLogic';

test('room catalog contains at least 28 accessories with 3 selectable variants each', () => {
  assert.ok(ROOM_DECOR_ITEMS.length >= 28);
  for (const item of ROOM_DECOR_ITEMS) {
    assert.equal(item.variants.length, 3, `${item.id} must have 3 variants`);
  }

  // Ensure newly added accessories are in the catalog
  const ids = ROOM_DECOR_ITEMS.map((d) => d.id);
  assert.ok(ids.includes('nutcracker'));
  assert.ok(ids.includes('snowglobe'));
  assert.ok(ids.includes('hearthRug'));
  assert.ok(ids.includes('pcBattlestation'));

  const init = { ...createInitialSaveData(), coins: 1500 };
  const unlocked = toggleOrUnlockRoomDecor(init, 'fireplace');
  assert.equal(unlocked.ok, true);
  assert.equal(unlocked.next.room.activeDecor.fireplace, true);
  const varied = selectRoomDecorVariant(unlocked.next, 'fireplace', 2);
  assert.equal(varied.room.decorVariants.fireplace, 2);

  // Test unlocking new room decor items
  const buyNutcracker = toggleOrUnlockRoomDecor(varied, 'nutcracker');
  assert.equal(buyNutcracker.ok, true);
  assert.equal(buyNutcracker.next.room.activeDecor.nutcracker, true);

  const themed = selectOrUnlockRoomTheme(buyNutcracker.next, 'wall', 'midnight');
  assert.equal(themed.ok, true);
  assert.equal(themed.next.room.wall, 'midnight');

  // Every room decoration must cost coins and start locked
  for (const item of ROOM_DECOR_ITEMS) {
    assert.ok(item.cost > 0, `Room item ${item.id} must cost coins`);
  }
  assert.equal(createInitialRoomState().unlockedDecor.length, 0);
  const sanitized = sanitizeRoomState(themed.next.room);
  assert.equal(sanitized.wall, 'midnight');
  assert.equal(sanitized.decorVariants.fireplace, 2);
  assert.equal(sanitized.unlockedDecor.includes('fireplace'), true);
  assert.equal(sanitized.unlockedDecor.includes('nutcracker'), true);
});

test('new wearable hats and bow colors can be unlocked and equipped', () => {
  const rich = { ...createInitialSaveData(), coins: 2000 };
  const newHats = ['witch', 'chef', 'cowboy', 'party', 'sakura', 'beret'] as const;
  for (const h of newHats) {
    const res = selectOrUnlockHat(rich, h);
    assert.equal(res.ok, true, `Failed to unlock hat ${h}`);
    assert.equal(res.next.style.hat, h);
  }

  const newBows = ['galaxy', 'goldLuxe', 'neonCyan', 'velvetNoir'] as const;
  for (const b of newBows) {
    const res = selectOrUnlockBow(rich, b);
    assert.equal(res.ok, true, `Failed to unlock bow ${b}`);
    assert.equal(res.next.style.bowColor, b);
  }
});

test('RPG progression handles SP allocation, geometric upgrades, idle ticks, and Ascension', () => {
  const init = { ...createInitialSaveData(), coins: 500 };
  assert.equal(getDoroRankTitle(1, 0), 'Smol Bean');
  assert.equal(getDoroRankTitle(12, 0), 'Starlight Diva');
  assert.equal(getDoroRankTitle(1, 1), 'Ascended Idol');

  // Spend starting SP on Charm
  const spSpent = applyAllocateRpgAttribute(init, 'charm');
  assert.equal(spSpent.ok, true);
  assert.equal(spSpent.next.rpg.attributes.charm, 2);
  assert.equal(spSpent.next.rpg.skillPoints, init.rpg.skillPoints - 1);

  // Geometric cost scaling upgrade purchase
  const orchardDef = RPG_UPGRADES.find((u) => u.id === 'orchard')!;
  assert.ok(getUpgradeCost(orchardDef, 1) > getUpgradeCost(orchardDef, 0));
  const bought = applyBuyRpgUpgrade(spSpent.next, 'orchard');
  assert.equal(bought.ok, true);
  assert.equal(bought.next.rpg.upgrades.orchard, 1);

  // Idle tick generates coins & XP scaling with swarm
  const soloMults = computeRpgMultipliers(bought.next.rpg, 5, 0, 4);
  const swarmMults = computeRpgMultipliers(bought.next.rpg, 5, 96, 4);
  assert.ok(swarmMults.idleCoinsPerSec > soloMults.idleCoinsPerSec);
  const ticked = applyIdleRpgTick(bought.next, 2.0, 'idle', 48);
  assert.ok(ticked.next.coins > bought.next.coins);

  // Ascension blocked below Lv 10, unlocked at Lv 10+
  assert.equal(getAscensionGain(9), 0);
  assert.equal(applyAscension(bought.next).ok, false);
  const readyAsc = { ...bought.next, level: 12 };
  const ascended = applyAscension(readyAsc);
  assert.equal(ascended.ok, true);
  assert.equal(ascended.next.level, 1);
  assert.ok(ascended.next.rpg.starEssence > 0);
  assert.equal(ascended.next.rpg.ascensions, 1);
});

test('harder xpForLevel curve, connected RPG synergies, nap regen, and achievements', () => {
  assert.equal(xpForLevel(1), 140);
  assert.ok(xpForLevel(2) > xpForLevel(1) * 1.25);
  assert.ok(xpForLevel(5) > xpForLevel(3) * 1.5);

  const base = createInitialSaveData();
  const baseMults = getSaveRpgMultipliers(base, 0, 'chill');

  // Mood multiplier scales rewards meaningfully
  const ecstatic = {
    ...base,
    stats: { hunger: 95, happiness: 98, cleanliness: 95, energy: 95 },
  };
  const hungry = {
    ...base,
    stats: { hunger: 10, happiness: 80, cleanliness: 80, energy: 80 },
  };
  assert.ok(getSaveRpgMultipliers(ecstatic, 0, 'idle').moodMult > baseMults.moodMult);
  assert.ok(getSaveRpgMultipliers(hungry, 0, 'idle').moodMult < baseMults.moodMult);

  // Styled set bonus (non-default hat + non-default bow) + wardrobe bonus
  const rich = { ...base, coins: 300 };
  const styledHat = selectOrUnlockHat(rich, 'santa').next;
  const styled = selectOrUnlockBow(styledHat, 'holly').next;
  const styledMults = getSaveRpgMultipliers(styled, 0, 'chill');
  assert.equal(styledMults.styledSetBonus, true);
  assert.equal(styledMults.styleBonusPct, 6);
  assert.ok(styledMults.coinMult > baseMults.coinMult * 1.15);

  // Buying first room decor unlocks decor_1 badge
  const afterDecor = toggleOrUnlockRoomDecor({ ...base, coins: 200 }, 'giftPile');
  assert.equal(afterDecor.ok, true);
  assert.ok(afterDecor.next.rpg.unlockedAchievements.includes('decor_1'));

  // Cozy Aura boosts energy recovery while sleeping
  const sleepyBase = {
    ...base,
    stats: { ...base.stats, energy: 20 },
  };
  const sleepyAura = {
    ...sleepyBase,
    rpg: { ...sleepyBase.rpg, upgrades: { ...sleepyBase.rpg.upgrades, cozyAura: 5 } },
  };
  const tBase = applyIdleRpgTick(sleepyBase, 2, 'sleep', 0);
  const tAura = applyIdleRpgTick(sleepyAura, 2, 'sleep', 0);
  assert.ok(tAura.next.stats.energy > tBase.next.stats.energy);

  // Talk & minigame achievements unlock cleanly
  const talker = { ...base, totalTalks: 9 };
  const talkRes = applyTalkReward(talker, 'Doro!');
  assert.ok(talkRes.next.rpg.unlockedAchievements.includes('talk_10'));

  const flappyRes = applyMinigameReward(base, 'flappy', 12, 10);
  assert.ok(flappyRes.next.rpg.unlockedAchievements.includes('flappy_10'));
});


