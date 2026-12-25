import * as THREE from 'three';
import {
  createContactShadowTexture,
  createDoroEyeTexture,
  createDoroPlushTextures,
  createHairRibbonTextures,
  createRoseBunTexture,
  createSoftToonRamp,
} from './textures';
import { type DoroPose } from './petLogic';

export interface MiniDoroEntry {
  group: THREE.Group;
  shadow: THREE.Mesh;
  baseX: number;
  baseZ: number;
  slot: number;
  ring: number;
  phase: number;
  baseScale: number;
  hopBoost: number;
  waveDelay: number;
}

export interface DoroSwarmController {
  root: THREE.Group;
  setSwarmCount: (count: number) => void;
  cheer: () => void;
  update: (dt: number, elapsed: number, pose: DoroPose, lookX: number) => void;
  dispose: () => void;
}

const MAX_SWARM = 96;

/** Room furniture keep-out zones matching roomScene.ts exact coordinates */
const OBSTACLES: Array<{ x: number; z: number; r: number }> = [
  { x: -3.45, z: -2.6, r: 0.92 }, // Potted indoor plant
  { x: 3.45, z: -2.95, r: 0.88 }, // Brass floor lamp
  { x: 3.35, z: -0.35, r: 1.05 }, // Round wooden side table
];

function computeSwarmPositions(): Array<{ x: number; z: number; ring: number; slot: number }> {
  const placed: Array<{ x: number; z: number; ring: number; slot: number }> = [];
  const candidates: Array<{ x: number; z: number; ring: number; slot: number; dist: number }> = [];

  // Dense sweeping crescent floor grid packing up to MEGA 96 mini Doros cleanly!
  for (let row = 0; row < 8; row++) {
    const z = -2.35 + row * 0.56;
    const cols = 19 + (row % 2);
    for (let c = 0; c < cols; c++) {
      const t = c / (cols - 1);
      const x = -5.1 + t * 10.2 + (row % 2) * 0.14;

      // Keep hero Doro's center spotlight & sweeping hair tips completely clear
      if (Math.abs(x) < 1.78 && z > -1.35 && z < 1.72) continue;

      // Keep clear of room furniture (plant, lamp, side table)
      let blocked = false;
      for (const obs of OBSTACLES) {
        const dx = x - obs.x;
        const dz = z - obs.z;
        if (dx * dx + dz * dz < obs.r * obs.r) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      if (z < -2.42) continue;

      const dist = Math.hypot(x * 0.86, z + 0.3);
      const frontPenalty = z > 0.55 && Math.abs(x) < 2.25 ? 1.8 : 0;
      const ring = Math.min(3, Math.floor((dist - 1.5) / 1.1));
      candidates.push({ x, z, ring: Math.max(0, ring), slot: t, dist: dist + frontPenalty });
    }
  }

  candidates.sort((a, b) => a.dist - b.dist);

  // Pick 96 well-spaced floor positions with gentle natural staggering
  const minSpacing = 0.52;
  for (const cand of candidates) {
    if (placed.length >= MAX_SWARM) break;
    let tooClose = false;
    for (const p of placed) {
      if (Math.hypot(cand.x - p.x, cand.z - p.z) < minSpacing) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      placed.push({ x: cand.x, z: cand.z, ring: cand.ring, slot: cand.slot });
    }
  }

  // Fallback fill if spacing rejected any slots
  for (const cand of candidates) {
    if (placed.length >= MAX_SWARM) break;
    if (!placed.some((p) => p.x === cand.x && p.z === cand.z)) {
      placed.push({ x: cand.x, z: cand.z, ring: cand.ring, slot: cand.slot });
    }
  }

  return placed;
}

function createMiniBowGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.05, 0.06, 0.14, 0.09, 0.16, 0.02);
  shape.bezierCurveTo(0.18, -0.05, 0.08, -0.08, 0, -0.02);
  shape.bezierCurveTo(-0.08, -0.08, -0.18, -0.05, -0.16, 0.02);
  shape.bezierCurveTo(-0.14, 0.09, -0.05, 0.06, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

/**
 * MEGA 96 Mini-Doro Swarm Controller!
 * Shares HD plush/hair/eye geometries & materials across all 96 mini Doros
 * (complete with fluffy pom-pom tails!) in a dense grounded crescent army.
 */
export function createDoroSwarm(): DoroSwarmController {
  const root = new THREE.Group();
  root.name = 'doro_mega_swarm';

  const toonRamp = createSoftToonRamp();
  const plushTex = createDoroPlushTextures();
  const hairTexSet = createHairRibbonTextures();
  const roseBunTex = createRoseBunTexture();
  const eyeTex = createDoroEyeTexture('normal');

  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const shadowGeo = new THREE.PlaneGeometry(0.95, 0.85);
  shadowGeo.rotateX(-Math.PI / 2);

  const bodyMat = new THREE.MeshToonMaterial({
    map: plushTex.map,
    color: 0xffffff,
    emissive: 0x5c5766,
    emissiveIntensity: 0.48,
    gradientMap: toonRamp,
  });
  const hairMat = new THREE.MeshToonMaterial({
    map: hairTexSet.map,
    color: 0xffffff,
    emissive: 0x26121f,
    emissiveIntensity: 0.16,
    gradientMap: toonRamp,
  });
  const bunMat = new THREE.MeshToonMaterial({
    map: roseBunTex,
    color: 0xffffff,
    emissive: 0x24111d,
    emissiveIntensity: 0.14,
    gradientMap: toonRamp,
  });
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x2b1b2e, side: THREE.BackSide });
  const bowColors = [0x8d85de, 0xf27cb5, 0x71c7b0, 0xf2bd52, 0xd9577e];
  const bowMats = bowColors.map(
    (hex) =>
      new THREE.MeshToonMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.1,
        gradientMap: toonRamp,
      })
  );
  const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTex, transparent: true, depthWrite: false });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x2b1b2e });

  // Shared lightweight mini-Doro geometries (squished cheek loaf + chunky bangs!)
  const bodyGeo = new THREE.SphereGeometry(0.45, 12, 8);
  bodyGeo.scale(1.04, 0.78, 1.32);

  const headGeo = new THREE.SphereGeometry(0.48, 12, 10);
  headGeo.scale(1.14, 0.87, 0.92);

  const hairCapGeo = new THREE.SphereGeometry(0.515, 12, 9);
  hairCapGeo.scale(1.12, 0.9, 1.0);

  const bangGeo = new THREE.SphereGeometry(0.175, 8, 6);
  bangGeo.scale(0.95, 1.7, 0.56);

  const sideLockGeo = new THREE.SphereGeometry(0.165, 8, 6);
  sideLockGeo.scale(0.72, 2.2, 0.9);

  const bunGeo = new THREE.SphereGeometry(0.21, 10, 8);
  bunGeo.scale(1.12, 0.84, 1.04);

  const bowGeo = createMiniBowGeometry();
  const pawGeo = new THREE.CapsuleGeometry(0.1, 0.17, 3, 6);
  const pomGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const eyeGeo = new THREE.PlaneGeometry(0.24, 0.26);
  const smileGeo = new THREE.TorusGeometry(0.044, 0.014, 5, 8, Math.PI);

  const slots = computeSwarmPositions();
  const entries: MiniDoroEntry[] = [];

  for (let i = 0; i < slots.length; i++) {
    const pos = slots[i];
    const g = new THREE.Group();
    const ring = pos.ring;

    // Body + fluffy pom-pom tail!
    const b = new THREE.Mesh(bodyGeo, bodyMat);
    b.position.set(0, 0.34, -0.18);
    const bo = new THREE.Mesh(bodyGeo, outlineMat);
    bo.scale.setScalar(1.055);
    b.add(bo);
    const pom = new THREE.Mesh(pomGeo, bodyMat);
    pom.position.set(0, 0.46, -0.74);
    const pomo = new THREE.Mesh(pomGeo, outlineMat);
    pomo.scale.setScalar(1.08);
    pom.add(pomo);
    g.add(b, pom);

    // Paws
    [
      [-0.24, 0.16, 0.18],
      [0.24, 0.16, 0.18],
      [-0.24, 0.16, -0.46],
      [0.24, 0.16, -0.46],
    ].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(pawGeo, bodyMat);
      p.position.set(px, py, pz);
      g.add(p);
    });

    // Head
    const h = new THREE.Mesh(headGeo, bodyMat);
    h.position.set(0, 0.64, 0.22);
    const ho = new THREE.Mesh(headGeo, outlineMat);
    ho.scale.setScalar(1.05);
    h.add(ho);
    g.add(h);

    // Hair cap + chunky bangs + side locks
    const hair = new THREE.Mesh(hairCapGeo, hairMat);
    hair.position.set(0, 0.11, -0.14);
    const hairo = new THREE.Mesh(hairCapGeo, outlineMat);
    hairo.scale.setScalar(1.045);
    hair.add(hairo);
    h.add(hair);

    const bangMid = new THREE.Mesh(bangGeo, hairMat);
    bangMid.position.set(0.0, 0.26, 0.36);
    bangMid.rotation.set(-0.34, 0, -0.12);
    const bangL = new THREE.Mesh(bangGeo, hairMat);
    bangL.position.set(0.21, 0.23, 0.33);
    bangL.rotation.set(-0.28, 0.3, -0.26);
    const bangR = new THREE.Mesh(bangGeo, hairMat);
    bangR.position.set(-0.21, 0.23, 0.33);
    bangR.rotation.set(-0.28, -0.3, 0.22);
    h.add(bangMid, bangL, bangR);

    const sideL = new THREE.Mesh(sideLockGeo, hairMat);
    sideL.position.set(0.46, -0.02, 0.12);
    sideL.rotation.z = 0.15;
    const sideR = new THREE.Mesh(sideLockGeo, hairMat);
    sideR.position.set(-0.46, -0.02, 0.12);
    sideR.rotation.z = -0.15;
    h.add(sideL, sideR);

    // Swirl rose bun + sculpted colorful bow
    const bun = new THREE.Mesh(bunGeo, bunMat);
    bun.position.set(0.14, 0.45, 0.02);
    const buno = new THREE.Mesh(bunGeo, outlineMat);
    buno.scale.setScalar(1.06);
    bun.add(buno);
    h.add(bun);

    const bow = new THREE.Mesh(bowGeo, bowMats[i % bowMats.length]);
    bow.position.set(0.28, 0.39, 0.16);
    bow.rotation.set(0.1, 0.25, -0.35);
    h.add(bow);

    // Glossy tilted eyes & compact high `:3` smile
    const eL = new THREE.Mesh(eyeGeo, eyeMat);
    eL.position.set(0.17, -0.06, 0.445);
    eL.rotation.y = 0.26;
    const eR = new THREE.Mesh(eyeGeo, eyeMat);
    eR.position.set(-0.17, -0.06, 0.445);
    eR.rotation.y = -0.26;
    h.add(eL, eR);

    const sL = new THREE.Mesh(smileGeo, inkMat);
    sL.position.set(-0.038, -0.13, 0.455);
    sL.rotation.z = Math.PI;
    const sR = new THREE.Mesh(smileGeo, inkMat);
    sR.position.set(0.038, -0.13, 0.455);
    sR.rotation.z = Math.PI;
    h.add(sL, sR);

    const baseScale = (ring === 3 ? 0.44 : ring === 2 ? 0.48 : ring === 1 ? 0.52 : 0.56) + ((i * 19) % 5) * 0.015;
    g.scale.setScalar(baseScale);
    g.position.set(pos.x, 0, pos.z);
    g.visible = false;
    root.add(g);

    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.set(pos.x, 0.016, pos.z);
    shadow.scale.setScalar(baseScale * 1.15);
    shadow.visible = false;
    root.add(shadow);

    entries.push({
      group: g,
      shadow,
      baseX: pos.x,
      baseZ: pos.z,
      slot: pos.slot,
      ring,
      phase: i * 0.62,
      baseScale,
      hopBoost: 0,
      waveDelay: 0,
    });
  }

  let activeCount = 0;

  const setSwarmCount = (count: number) => {
    activeCount = Math.max(0, Math.min(entries.length, count));
    entries.forEach((entry, idx) => {
      const shouldShow = idx < activeCount;
      if (shouldShow && !entry.group.visible) {
        entry.waveDelay = entry.slot * 0.45;
        entry.hopBoost = 1.05;
      }
      entry.group.visible = shouldShow;
      entry.shadow.visible = shouldShow;
    });
  };

  const cheer = () => {
    entries.forEach((e, idx) => {
      if (idx < activeCount) {
        e.waveDelay = e.slot * 0.35;
        e.hopBoost = 0.9 + (idx % 3) * 0.25;
      }
    });
  };

  const update = (dt: number, elapsed: number, pose: DoroPose, lookX: number) => {
    if (activeCount === 0) return;

    for (let i = 0; i < activeCount; i++) {
      const e = entries[i];
      if (e.waveDelay > 0) {
        e.waveDelay = Math.max(0, e.waveDelay - dt);
      } else {
        e.hopBoost = Math.max(0, e.hopBoost - dt * 2.0);
      }

      const swayX =
        pose === 'dance'
          ? Math.sin(elapsed * 4.2 + e.phase) * 0.12
          : pose === 'sleep'
          ? 0
          : Math.sin(elapsed * 1.1 + e.phase) * 0.03;

      const x = e.baseX + swayX;
      const z = e.baseZ;

      const wave =
        pose === 'dance'
          ? Math.abs(Math.sin(elapsed * 8.4 + e.phase)) * 0.36
          : pose === 'sleep'
          ? Math.sin(elapsed * 1.2 + e.phase) * 0.012
          : Math.abs(Math.sin(elapsed * 3.9 + e.phase)) * 0.11;

      const cheerBounce = e.waveDelay > 0 ? 0 : Math.sin(Math.min(1, e.hopBoost) * Math.PI * 0.5) * 0.58;
      const y = wave + cheerBounce;

      e.group.position.set(x, y, z);
      e.shadow.position.set(x, 0.016, z);
      const shadowScale = e.baseScale * (1.16 - Math.min(0.45, y * 0.42));
      e.shadow.scale.setScalar(shadowScale);

      const wobble = pose === 'dance' ? Math.sin(elapsed * 8.4 + e.phase) * 0.28 : 0;
      e.group.rotation.set(
        pose === 'sleep' ? 0.12 : 0,
        -x * 0.11 + lookX * 0.18 + wobble,
        pose === 'chill' ? Math.sin(elapsed * 2.1 + e.phase) * 0.08 : 0
      );

      const sq = pose === 'sleep' ? 0.84 : 1.0 + y * 0.2;
      const sxz = 1 / Math.sqrt(sq);
      e.group.scale.set(e.baseScale * sxz, e.baseScale * sq, e.baseScale * sxz);
    }
  };

  const dispose = () => {
    bodyGeo.dispose();
    headGeo.dispose();
    hairCapGeo.dispose();
    bangGeo.dispose();
    sideLockGeo.dispose();
    bunGeo.dispose();
    bowGeo.dispose();
    pawGeo.dispose();
    pomGeo.dispose();
    eyeGeo.dispose();
    smileGeo.dispose();
    shadowGeo.dispose();
    shadowTex.dispose();
    shadowMat.dispose();
    toonRamp.dispose();
    plushTex.map.dispose();
    plushTex.bumpMap.dispose();
    hairTexSet.map.dispose();
    hairTexSet.bumpMap.dispose();
    roseBunTex.dispose();
    eyeTex.dispose();
    bodyMat.dispose();
    hairMat.dispose();
    bunMat.dispose();
    outlineMat.dispose();
    eyeMat.dispose();
    inkMat.dispose();
    bowMats.forEach((m) => m.dispose());
  };

  return { root, setSwarmCount, cheer, update, dispose };
}
