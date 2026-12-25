/**
 * Pure decoupled simulation & physics logic for Flappy Doro and Doro Catch minigames.
 * Tested cleanly with node:test!
 */

// ---------------------------------------------------------------------------
// Flappy Doro Pure Logic
// ---------------------------------------------------------------------------
export interface FlappyPipe {
  id: number;
  x: number;
  gapY: number;
  gapHeight: number;
  width: number;
  passed: boolean;
  style: 'milk' | 'pillar' | 'candy';
}

export interface FlappyOrange {
  id: number;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
}

export interface FlappyState {
  status: 'ready' | 'playing' | 'gameover';
  width: number;
  height: number;
  groundY: number;
  doroX: number;
  doroY: number;
  doroVy: number;
  doroRadius: number;
  doroTilt: number;
  flapSquash: number;
  score: number;
  oranges: number;
  combo: number;
  elapsed: number;
  spawnTimer: number;
  nextId: number;
  pipes: FlappyPipe[];
  collectibles: FlappyOrange[];
  shake: number;
  hitStop: number;
}

export interface FlappyStepEvents {
  scored: boolean;
  pickedOrange: boolean;
  crashed: boolean;
}

const FLAPPY_GRAVITY = 1080;
const FLAPPY_JUMP_VY = -375;
const FLAPPY_BASE_SPEED = 185;

export function createFlappyState(width = 520, height = 420): FlappyState {
  const groundY = height - 48;
  return {
    status: 'ready',
    width,
    height,
    groundY,
    doroX: Math.round(width * 0.28),
    doroY: Math.round(groundY * 0.48),
    doroVy: 0,
    doroRadius: 19,
    doroTilt: 0,
    flapSquash: 0,
    score: 0,
    oranges: 0,
    combo: 0,
    elapsed: 0,
    spawnTimer: 0.75,
    nextId: 1,
    pipes: [],
    collectibles: [],
    shake: 0,
    hitStop: 0,
  };
}

export function flapDoro(state: FlappyState): FlappyState {
  if (state.status === 'gameover') return state;
  return {
    ...state,
    status: 'playing',
    doroVy: FLAPPY_JUMP_VY,
    doroTilt: -0.48,
    flapSquash: 1.0,
  };
}

export function stepFlappyState(
  state: FlappyState,
  rawDt: number,
  rand: () => number = Math.random
): { next: FlappyState; events: FlappyStepEvents } {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  const events: FlappyStepEvents = { scored: false, pickedOrange: false, crashed: false };

  if (state.hitStop > 0) {
    return {
      next: {
        ...state,
        hitStop: Math.max(0, state.hitStop - dt),
        shake: Math.max(0, state.shake - dt * 2.5),
      },
      events,
    };
  }

  if (state.status === 'ready') {
    const elapsed = state.elapsed + dt;
    return {
      next: {
        ...state,
        elapsed,
        doroY: state.groundY * 0.48 + Math.sin(elapsed * 3.8) * 11,
        doroTilt: Math.sin(elapsed * 3.8) * 0.08,
      },
      events,
    };
  }

  if (state.status === 'gameover') {
    return {
      next: {
        ...state,
        elapsed: state.elapsed + dt,
        shake: Math.max(0, state.shake - dt * 2.6),
      },
      events,
    };
  }

  const speed = FLAPPY_BASE_SPEED + Math.min(115, state.score * 6);
  const doroVy = state.doroVy + FLAPPY_GRAVITY * dt;
  let doroY = state.doroY + doroVy * dt;
  const doroTilt = Math.max(-0.52, Math.min(1.08, doroVy / 430));
  const flapSquash = Math.max(0, state.flapSquash - dt * 4.5);

  let nextId = state.nextId;
  let spawnTimer = state.spawnTimer - dt;
  const pipes = state.pipes
    .map((p) => ({ ...p, x: p.x - speed * dt }))
    .filter((p) => p.x + p.width > -30);
  const collectibles = state.collectibles
    .map((c) => ({ ...c, x: c.x - speed * dt }))
    .filter((c) => !c.collected && c.x > -30);

  if (spawnTimer <= 0) {
    const gapHeight = Math.max(122, 152 - Math.min(28, state.score * 1.6));
    const minCenter = gapHeight * 0.62 + 18;
    const maxCenter = state.groundY - gapHeight * 0.62 - 18;
    const gapY = minCenter + rand() * Math.max(40, maxCenter - minCenter);
    const width = 62;
    const spawnX = state.width + 24;

    pipes.push({
      id: nextId++,
      x: spawnX,
      gapY,
      gapHeight,
      width,
      passed: false,
      style: (['milk', 'pillar', 'candy'] as const)[nextId % 3],
    });

    // Place a bonus golden orange inside ~70% of gaps!
    if (rand() < 0.72) {
      collectibles.push({
        id: nextId++,
        x: spawnX + width * 0.5,
        y: gapY + (rand() - 0.5) * 28,
        radius: 13,
        collected: false,
      });
    }

    spawnTimer = Math.max(1.18, 1.62 - Math.min(0.4, state.score * 0.022));
  }

  let score = state.score;
  let oranges = state.oranges;
  let combo = state.combo;

  // Check pipe score & collisions
  let crashed = false;
  const r = state.doroRadius * 0.84; // forgiving hitbox feels awesome!

  if (doroY + r >= state.groundY) {
    doroY = state.groundY - r;
    crashed = true;
  } else if (doroY - r <= 0) {
    doroY = r;
  }

  for (const p of pipes) {
    if (!p.passed && p.x + p.width < state.doroX) {
      p.passed = true;
      score += 1;
      combo += 1;
      events.scored = true;
    }
    const withinX = state.doroX + r > p.x && state.doroX - r < p.x + p.width;
    if (withinX) {
      const topLimit = p.gapY - p.gapHeight / 2;
      const bottomLimit = p.gapY + p.gapHeight / 2;
      if (doroY - r < topLimit || doroY + r > bottomLimit) {
        crashed = true;
      }
    }
  }

  for (const c of collectibles) {
    const dist = Math.hypot(c.x - state.doroX, c.y - doroY);
    if (!c.collected && dist < state.doroRadius + c.radius + 4) {
      c.collected = true;
      oranges += 1;
      events.pickedOrange = true;
    }
  }

  if (crashed) {
    events.crashed = true;
    return {
      next: {
        ...state,
        status: 'gameover',
        doroY,
        doroVy: 0,
        doroTilt: 0.72,
        flapSquash: 0,
        score,
        oranges,
        combo,
        elapsed: state.elapsed + dt,
        spawnTimer,
        nextId,
        pipes,
        collectibles,
        shake: 1.0,
        hitStop: 0.08,
      },
      events,
    };
  }

  return {
    next: {
      ...state,
      doroY,
      doroVy,
      doroTilt,
      flapSquash,
      score,
      oranges,
      combo,
      elapsed: state.elapsed + dt,
      spawnTimer,
      nextId,
      pipes,
      collectibles,
      shake: Math.max(0, state.shake - dt * 2.5),
    },
    events,
  };
}

// ---------------------------------------------------------------------------
// Doro Catch! Pure Logic (30s frantic snack catcher with Mini-Doro Fever!)
// ---------------------------------------------------------------------------
export interface CatchItem {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: 'orange' | 'cake' | 'milk' | 'gift' | 'bonk';
  radius: number;
}

export interface CatchState {
  status: 'ready' | 'playing' | 'gameover';
  width: number;
  height: number;
  doroX: number;
  targetX: number;
  doroFacing: 1 | -1;
  score: number;
  combo: number;
  oranges: number;
  timeLeft: number;
  feverTimer: number;
  spawnTimer: number;
  nextId: number;
  items: CatchItem[];
  shake: number;
}

export interface CatchStepEvents {
  caughtGood: boolean;
  caughtGift: boolean;
  caughtBonk: boolean;
  startedFever: boolean;
  finished: boolean;
}

export function createCatchState(width = 520, height = 420): CatchState {
  return {
    status: 'ready',
    width,
    height,
    doroX: width * 0.5,
    targetX: width * 0.5,
    doroFacing: 1,
    score: 0,
    combo: 0,
    oranges: 0,
    timeLeft: 30,
    feverTimer: 0,
    spawnTimer: 0.35,
    nextId: 1,
    items: [],
    shake: 0,
  };
}

export function stepCatchState(
  state: CatchState,
  rawDt: number,
  rand: () => number = Math.random
): { next: CatchState; events: CatchStepEvents } {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  const events: CatchStepEvents = {
    caughtGood: false,
    caughtGift: false,
    caughtBonk: false,
    startedFever: false,
    finished: false,
  };

  if (state.status !== 'playing') {
    return { next: { ...state, shake: Math.max(0, state.shake - dt * 3) }, events };
  }

  const timeLeft = Math.max(0, state.timeLeft - dt);
  if (timeLeft === 0) {
    events.finished = true;
    return {
      next: { ...state, status: 'gameover', timeLeft: 0 },
      events,
    };
  }

  const prevX = state.doroX;
  const clampedTarget = Math.max(42, Math.min(state.width - 42, state.targetX));
  const doroX = prevX + (clampedTarget - prevX) * Math.min(1, dt * 14);
  const doroFacing: 1 | -1 = Math.abs(doroX - prevX) > 0.3 ? (doroX >= prevX ? 1 : -1) : state.doroFacing;

  let feverTimer = Math.max(0, state.feverTimer - dt);
  let spawnTimer = state.spawnTimer - dt;
  let nextId = state.nextId;
  const items: CatchItem[] = [];

  if (spawnTimer <= 0) {
    const roll = rand();
    const kind: CatchItem['kind'] =
      feverTimer > 0
        ? roll < 0.4 ? 'orange' : roll < 0.65 ? 'cake' : roll < 0.85 ? 'milk' : 'gift'
        : roll < 0.16 ? 'bonk' : roll < 0.56 ? 'orange' : roll < 0.74 ? 'milk' : roll < 0.9 ? 'cake' : 'gift';
    items.push({
      id: nextId++,
      x: 34 + rand() * (state.width - 68),
      y: -22,
      vy: 155 + rand() * 95 + (feverTimer > 0 ? 55 : 0) + (kind === 'gift' ? 28 : 0),
      kind,
      radius: kind === 'cake' || kind === 'gift' ? 18 : 16,
    });
    spawnTimer = feverTimer > 0 ? 0.24 : 0.48;
  }

  let score = state.score;
  let combo = state.combo;
  let oranges = state.oranges;
  let shake = Math.max(0, state.shake - dt * 3);
  const catchY = state.height - 72;

  for (const existing of state.items) {
    const ny = existing.y + existing.vy * dt;
    const caught = Math.abs(existing.x - doroX) < (feverTimer > 0 ? 64 : 44) && Math.abs(ny - catchY) < 34;
    if (caught) {
      if (existing.kind === 'bonk') {
        combo = 0;
        score = Math.max(0, score - 2);
        shake = 0.85;
        events.caughtBonk = true;
      } else {
        combo += 1;
        const pts =
          existing.kind === 'gift' ? 5 : existing.kind === 'cake' ? 3 : existing.kind === 'milk' ? 2 : 1;
        const bonus = combo >= 12 ? 2 : combo >= 5 ? 1 : 0;
        score += pts + bonus;
        if (existing.kind === 'orange') oranges += 1;
        if (existing.kind === 'gift') {
          oranges += 2;
          events.caughtGift = true;
        } else {
          events.caughtGood = true;
        }
        if (combo === 8 && feverTimer <= 0) {
          feverTimer = 5.5;
          events.startedFever = true;
        }
      }
      continue;
    }
    if (ny < state.height + 30) {
      items.push({ ...existing, y: ny });
    }
  }

  return {
    next: {
      ...state,
      doroX,
      targetX: clampedTarget,
      doroFacing,
      score,
      combo,
      oranges,
      timeLeft,
      feverTimer,
      spawnTimer,
      nextId,
      items,
      shake,
    },
    events,
  };
}
