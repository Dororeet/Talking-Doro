import * as THREE from 'three';
import {
  ROOM_DECOR_ITEMS,
  type RoomDecorId,
  type RoomState,
} from './roomDecor';

export interface RoomDecorBuildResult {
  group: THREE.Group;
  syncState: (room: RoomState) => void;
  update: (elapsed: number, pose: 'chill' | 'idle' | 'dance' | 'sleep') => void;
  dispose: () => void;
}

function makeNeonTexture(color: string, glow: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = '700 132px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 30;
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  ctx.strokeText('DORO', 256, 100);
  ctx.shadowBlur = 10;
  ctx.fillStyle = glow;
  ctx.fillText('DORO', 256, 100);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeArcadeScreenTexture(accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#18102e');
  g.addColorStop(1, '#3b1e54');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Retro grid + mini Doro icon + glowing bar
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 256; i += 24) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f7a6cf';
  ctx.beginPath();
  ctx.arc(128, 128, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(128, 134, 34, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c4eb0';
  ctx.beginPath();
  ctx.arc(114, 134, 7, 0, Math.PI * 2);
  ctx.arc(142, 134, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.fillText('PLAY DORO!', 128, 214);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds ALL 24 composite multi-part animated 3D Room Accessories with
 * live variant color switching and crisp disposal tracking!
 */
export function createRoomDecorCollection(): RoomDecorBuildResult {
  const group = new THREE.Group();
  group.name = 'room_decor_collection';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };
  const mStd = (hex: string | number, roughness = 0.65, metalness = 0.04) =>
    track(new THREE.MeshStandardMaterial({ color: hex, roughness, metalness }));
  const mEm = (hex: string | number, intensity = 1.0, roughness = 0.25) =>
    track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: intensity,
        roughness,
      })
    );

  const items: Record<RoomDecorId, THREE.Group> = {} as Record<RoomDecorId, THREE.Group>;
  const variantUpdaters: Partial<Record<RoomDecorId, (v: { swatch: string; accent: string }) => void>> = {};

  const reg = (id: RoomDecorId) => {
    const g = new THREE.Group();
    g.name = `decor_${id}`;
    g.visible = false;
    items[id] = g;
    group.add(g);
    return g;
  };

  // Animated handles
  const twinkleMats: THREE.MeshStandardMaterial[] = [];
  let fireFlames: THREE.Mesh[] = [];
  let fireLight: THREE.PointLight | null = null;
  let neonLight: THREE.PointLight | null = null;
  let candleFlames: THREE.Mesh[] = [];
  let hourHand: THREE.Object3D | null = null;
  let minuteHand: THREE.Object3D | null = null;
  let vinylDisc: THREE.Object3D | null = null;
  let mobileArm: THREE.Object3D | null = null;
  let neonPlaneMat: THREE.MeshBasicMaterial | null = null;
  let arcadeScreenMat: THREE.MeshBasicMaterial | null = null;

  // -------------------------------------------------------------------------
  // 1. Christmas Tree (left-back corner, lush layered pine + spiral lights + star!)
  // -------------------------------------------------------------------------
  {
    const g = reg('christmasTree');
    g.position.set(-4.35, 0, -3.5);
    const trunkMat = mStd(0x5a3820, 0.88);
    const treeMat = mStd('#2e8a57', 0.72);
    const treeDarkMat = mStd('#1d663e', 0.78);
    const ornMat = mEm('#e63956', 0.85, 0.15);
    const goldMat = mEm('#ffd24c', 1.0, 0.15);
    const fairyMat = mEm('#ffea85', 1.4, 0.1);
    const candyRedMat = mStd('#d9253e', 0.4);
    const candyWhiteMat = mStd('#ffffff', 0.3);

    // Decorative fluted pot & scalloped plush tree skirt
    const skirt = new THREE.Mesh(track(new THREE.CylinderGeometry(1.35, 1.42, 0.04, 24)), mStd('#ffffff', 0.9));
    skirt.position.y = 0.02;
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.48, 0.38, 0.52, 18)), mStd('#8c2434', 0.55));
    pot.position.y = 0.28;
    pot.castShadow = true;
    const potRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.48, 0.045, 8, 20)), goldMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.54;
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.22, 0.65, 12)), trunkMat);
    trunk.position.y = 0.72;
    g.add(skirt, pot, potRim, trunk);

    // 5 lush layered tiers of pine boughs
    const tiers = [
      { y: 1.25, r: 1.25, h: 1.15, count: 10 },
      { y: 1.95, r: 1.05, h: 1.05, count: 9 },
      { y: 2.62, r: 0.82, h: 0.95, count: 8 },
      { y: 3.22, r: 0.58, h: 0.82, count: 6 },
      { y: 3.75, r: 0.36, h: 0.68, count: 5 },
    ];
    tiers.forEach((t, ti) => {
      const cone = new THREE.Mesh(track(new THREE.ConeGeometry(t.r, t.h, 18)), ti % 2 === 0 ? treeMat : treeDarkMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      g.add(cone);

      // Scalloped pine tips along tier perimeter
      for (let i = 0; i < t.count; i++) {
        const a = (i / t.count) * Math.PI * 2 + ti * 0.4;
        const bough = new THREE.Mesh(track(new THREE.ConeGeometry(t.r * 0.28, t.h * 0.45, 5)), treeMat);
        bough.position.set(Math.cos(a) * (t.r * 0.88), t.y - t.h * 0.36, Math.sin(a) * (t.r * 0.88));
        bough.rotation.set(0.35, -a, 0);
        g.add(bough);

        // Ornaments & bells
        const om = i % 3 === 0 ? ornMat : i % 3 === 1 ? goldMat : fairyMat;
        const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.082, 10, 8)), om);
        bulb.position.set(Math.cos(a + 0.18) * (t.r * 0.76), t.y - t.h * 0.32, Math.sin(a + 0.18) * (t.r * 0.76));
        g.add(bulb);

        // Mini candy canes on lower tiers
        if (ti <= 2 && i % 2 === 0) {
          const caneG = new THREE.Group();
          caneG.position.set(Math.cos(a - 0.15) * (t.r * 0.82), t.y - t.h * 0.28, Math.sin(a - 0.15) * (t.r * 0.82));
          caneG.rotation.set(0.1, -a, 0.2);
          const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6)), candyRedMat);
          const hook = new THREE.Mesh(track(new THREE.TorusGeometry(0.045, 0.02, 6, 10, Math.PI)), candyWhiteMat);
          hook.position.y = 0.11;
          caneG.add(stem, hook);
          g.add(caneG);
        }
      }
    });

    // Spiral fairy lights winding from bottom to top
    for (let i = 0; i < 32; i++) {
      const frac = i / 32;
      const angle = frac * Math.PI * 9.5;
      const rad = 1.15 * (1 - frac * 0.78);
      const y = 1.05 + frac * 2.85;
      const fairyBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.04, 8, 8)), fairyMat);
      fairyBulb.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      g.add(fairyBulb);
    }

    twinkleMats.push(ornMat, goldMat, fairyMat);

    // Radiant 3D Golden Star on top with point light emission
    const starG = new THREE.Group();
    starG.position.y = 4.25;
    const starA = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.28, 0)), goldMat);
    const starB = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.2, 0)), fairyMat);
    starB.rotation.y = Math.PI / 4;
    starB.rotation.z = Math.PI / 4;
    starG.add(starA, starB);
    const starLight = new THREE.PointLight(0xffdf80, 0.5, 6, 1.5);
    starLight.position.set(0, 4.25, 0);
    g.add(starG, starLight);

    variantUpdaters.christmasTree = (v) => {
      treeMat.color.set(v.swatch);
      ornMat.color.set(v.accent);
      ornMat.emissive.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 2. Gift Pile (under the Christmas tree!)
  // -------------------------------------------------------------------------
  {
    const g = reg('giftPile');
    g.position.set(-3.45, 0, -3.15);
    const boxAMat = mStd('#e63956', 0.55);
    const boxBMat = mStd('#2e9b64', 0.55);
    const ribMat = mStd('#ffd24c', 0.3, 0.55);

    const addBox = (x: number, z: number, w: number, h: number, d: number, rotY: number, mat: THREE.Material) => {
      const grp = new THREE.Group();
      grp.position.set(x, h / 2, z);
      grp.rotation.y = rotY;
      const b = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
      b.castShadow = true;
      const r1 = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.08)), ribMat);
      const r2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, h + 0.02, d + 0.02)), ribMat);
      const bow = new THREE.Mesh(track(new THREE.TorusGeometry(0.08, 0.028, 6, 12)), ribMat);
      bow.position.y = h / 2 + 0.04;
      bow.rotation.x = Math.PI / 2;
      grp.add(b, r1, r2, bow);
      g.add(grp);
    };
    addBox(0, 0, 0.58, 0.42, 0.52, 0.2, boxAMat);
    addBox(0.55, 0.14, 0.42, 0.34, 0.42, -0.35, boxBMat);
    addBox(-0.24, 0.38, 0.36, 0.26, 0.36, 0.5, ribMat);

    variantUpdaters.giftPile = (v) => {
      boxAMat.color.set(v.swatch);
      ribMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 3. Cozy Fireplace (right-back wall with animated flickering fire!)
  // -------------------------------------------------------------------------
  {
    const g = reg('fireplace');
    g.position.set(4.9, 0, -4.55);
    const bodyMat = mStd('#b85a4b', 0.85);
    const mantelMat = mStd('#f4ebe4', 0.6);
    const hearthMat = mStd('#2e2633', 0.85);

    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 1.9, 0.78)), bodyMat);
    frame.position.y = 0.95;
    frame.castShadow = true;
    const firebox = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 1.05, 0.24)), hearthMat);
    firebox.position.set(0, 0.62, 0.28);
    const mantel = new THREE.Mesh(track(new THREE.BoxGeometry(2.45, 0.18, 0.96)), mantelMat);
    mantel.position.y = 1.95;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.14, 1.15)), mantelMat);
    base.position.set(0, 0.07, 0.12);
    g.add(frame, firebox, mantel, base);

    // Logs, glowing ember bed & animated flickering flames
    const emberBed = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.96, 0.07, 0.24)),
      mEm('#ff5722', 1.25)
    );
    emberBed.position.set(0, 0.175, 0.49);
    g.add(emberBed);

    const logMat = mStd('#5c3822', 0.9);
    const log1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.085, 0.86, 8)), logMat);
    log1.rotation.z = Math.PI / 2;
    log1.rotation.y = 0.18;
    log1.position.set(0, 0.24, 0.48);
    const log2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.075, 0.75, 8)), logMat);
    log2.rotation.z = Math.PI / 2;
    log2.rotation.y = -0.32;
    log2.position.set(0, 0.27, 0.46);
    g.add(log1, log2);

    fireFlames = [-0.24, 0, 0.24].map((fx, idx) => {
      const f = new THREE.Mesh(
        track(new THREE.ConeGeometry(idx === 1 ? 0.16 : 0.12, idx === 1 ? 0.5 : 0.36, 8)),
        mEm(idx === 1 ? '#ffd052' : '#ff6a24', idx === 1 ? 1.9 : 1.7)
      );
      f.position.set(fx, idx === 1 ? 0.5 : 0.44, 0.5);
      g.add(f);
      return f;
    });

    // Hanging Christmas stockings!
    [-0.58, 0.0, 0.58].forEach((sx, idx) => {
      const s = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.22, 0.42, 0.1)),
        mStd(idx === 1 ? '#2e9b64' : '#e63956', 0.85)
      );
      s.position.set(sx, 1.66, 0.46);
      const cuff = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.1, 0.12)), mantelMat);
      cuff.position.set(sx, 1.84, 0.46);
      g.add(s, cuff);
    });

    fireLight = new THREE.PointLight(0xff9a3d, 1.5, 6.5, 1.6);
    fireLight.position.set(0, 0.72, 0.9);
    g.add(fireLight);

    variantUpdaters.fireplace = (v) => {
      bodyMat.color.set(v.swatch);
      if (fireLight) fireLight.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 4. Snowman Buddy (left foreground corner)
  // -------------------------------------------------------------------------
  {
    const g = reg('snowman');
    g.position.set(-4.65, 0, -0.95);
    const snowMat = mStd('#f4f8ff', 0.86);
    const scarfMat = mStd('#e63956', 0.78);
    const hatMat = mStd('#2e2538', 0.65);

    const b1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.46, 16, 12)), snowMat);
    b1.position.y = 0.42;
    b1.castShadow = true;
    const b2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.34, 16, 12)), snowMat);
    b2.position.y = 1.04;
    const b3 = new THREE.Mesh(track(new THREE.SphereGeometry(0.25, 16, 12)), snowMat);
    b3.position.y = 1.52;
    const scarf = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.065, 8, 18)), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.3;
    const tail = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.36, 0.06)), scarfMat);
    tail.position.set(0.18, 1.12, 0.22);
    tail.rotation.z = -0.2;
    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.045, 0.24, 8)), mStd('#ff842b', 0.55));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.52, 0.31);
    const brim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 14)), hatMat);
    brim.position.y = 1.74;
    const crown = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.19, 0.28, 14)), hatMat);
    crown.position.y = 1.9;
    const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.195, 0.195, 0.06, 14)), scarfMat);
    band.position.y = 1.79;
    g.add(b1, b2, b3, scarf, tail, nose, brim, crown, band);
    variantUpdaters.snowman = (v) => {
      snowMat.color.set(v.swatch);
      scarfMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 5. Wall Garland (draped across back wall above window/portrait!)
  // -------------------------------------------------------------------------
  {
    const g = reg('garland');
    const pineMat = mStd('#2e8a57', 0.8);
    const berryMat = mEm('#ff6b7d', 0.75);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.8, 5.15, -4.92),
      new THREE.Vector3(-2.9, 4.72, -4.88),
      new THREE.Vector3(0.0, 5.1, -4.92),
      new THREE.Vector3(2.9, 4.7, -4.88),
      new THREE.Vector3(5.8, 5.15, -4.92),
    ]);
    const tube = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 36, 0.13, 8, false)), pineMat);
    g.add(tube);
    for (let i = 0; i <= 16; i++) {
      const p = curve.getPoint(i / 16);
      const b = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 8, 6)), berryMat);
      b.position.set(p.x, p.y - 0.12, p.z + 0.1);
      g.add(b);
    }
    twinkleMats.push(berryMat);
    variantUpdaters.garland = (v) => {
      pineMat.color.set(v.swatch);
      berryMat.color.set(v.accent);
      berryMat.emissive.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 6. Window Wreath
  // -------------------------------------------------------------------------
  {
    const g = reg('windowWreath');
    g.position.set(-3.3, 3.65, -4.86);
    const ringMat = mStd('#2d824f', 0.8);
    const bowMat = mStd('#e63956', 0.6);
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.46, 0.11, 10, 24)), ringMat);
    const bowL = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), bowMat);
    bowL.scale.set(1.2, 0.7, 0.5);
    bowL.position.set(-0.1, 0.48, 0.08);
    const bowR = bowL.clone();
    bowR.position.x = 0.1;
    g.add(ring, bowL, bowR);
    variantUpdaters.windowWreath = (v) => {
      ringMat.color.set(v.swatch);
      bowMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 7. Fairy String Lights
  // -------------------------------------------------------------------------
  {
    const g = reg('fairyLights');
    const wireMat = mStd('#5c4b66', 0.8);
    const bulbMat = mEm('#ffe699', 1.45);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.8, 5.75, -4.82),
      new THREE.Vector3(-3.4, 5.38, -4.78),
      new THREE.Vector3(0.0, 5.7, -4.82),
      new THREE.Vector3(3.4, 5.36, -4.78),
      new THREE.Vector3(6.8, 5.75, -4.82),
    ]);
    g.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 36, 0.02, 6, false)), wireMat));
    for (let i = 0; i <= 20; i++) {
      const p = curve.getPoint(i / 20);
      const b = new THREE.Mesh(track(new THREE.SphereGeometry(0.068, 8, 6)), bulbMat);
      b.position.set(p.x, p.y - 0.06, p.z + 0.04);
      g.add(b);
    }
    twinkleMats.push(bulbMat);
    variantUpdaters.fairyLights = (v) => {
      bulbMat.color.set(v.swatch);
      bulbMat.emissive.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 8. Scented Candle Trio (on right side table)
  // -------------------------------------------------------------------------
  {
    const g = reg('candles');
    g.position.set(3.45, 0.76, -0.55);
    const waxMat = mStd('#fff5e6', 0.55);
    candleFlames = [
      { x: 0, z: 0, h: 0.3 },
      { x: 0.14, z: 0.08, h: 0.22 },
      { x: -0.14, z: 0.06, h: 0.16 },
    ].map((c) => {
      const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.058, c.h, 12)), waxMat);
      pillar.position.set(c.x, c.h / 2, c.z);
      const flame = new THREE.Mesh(track(new THREE.ConeGeometry(0.028, 0.09, 6)), mEm('#ffbe4f', 1.9));
      flame.position.set(c.x, c.h + 0.05, c.z);
      g.add(pillar, flame);
      return flame;
    });
    variantUpdaters.candles = (v) => {
      waxMat.color.set(v.swatch);
    };
  }

  // -------------------------------------------------------------------------
  // 9. Plush Pet Bed
  // -------------------------------------------------------------------------
  {
    const g = reg('catBed');
    g.position.set(-2.3, 0, 0.65);
    const rimMat = mStd('#f7b3d6', 0.94);
    const padMat = mStd('#ffffff', 0.96);
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.19, 12, 26)), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.18;
    rim.castShadow = true;
    const pad = new THREE.Mesh(track(new THREE.CylinderGeometry(0.6, 0.64, 0.18, 24)), padMat);
    pad.position.y = 0.1;
    g.add(rim, pad);
    variantUpdaters.catBed = (v) => {
      rimMat.color.set(v.swatch);
      padMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 10. Beanbag Chair
  // -------------------------------------------------------------------------
  {
    const g = reg('beanbag');
    g.position.set(3.25, 0, 1.15);
    const bagMat = mStd('#ffbfa0', 0.95);
    const puff = new THREE.Mesh(track(new THREE.SphereGeometry(0.76, 18, 14)), bagMat);
    puff.scale.set(1.08, 0.72, 1.08);
    puff.position.y = 0.44;
    puff.castShadow = true;
    const back = new THREE.Mesh(track(new THREE.SphereGeometry(0.55, 16, 12)), bagMat);
    back.scale.set(1.05, 0.95, 0.65);
    back.position.set(0.24, 0.76, -0.18);
    g.add(puff, back);
    variantUpdaters.beanbag = (v) => bagMat.color.set(v.swatch);
  }

  // -------------------------------------------------------------------------
  // 11. Retro Arcade Cabinet (ties right into Flappy Doro / Catch!)
  // -------------------------------------------------------------------------
  {
    const g = reg('arcade');
    g.position.set(-5.3, 0, -2.5);
    g.rotation.y = 0.55;
    const cabMat = mStd('#f282b8', 0.42, 0.18);
    const trimMat = mStd('#2e223d', 0.4, 0.4);
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 2.35, 0.98)), cabMat);
    base.position.y = 1.175;
    base.castShadow = true;
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.14, 0.52)), trimMat);
    deck.position.set(0, 1.06, 0.58);
    deck.rotation.x = 0.18;
    const joy = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 10, 8)), mEm('#ff4d7d', 0.9));
    joy.position.set(-0.28, 1.19, 0.6);
    const btn1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10)), mEm('#66f0ff', 0.8));
    btn1.position.set(0.18, 1.15, 0.6);
    const btn2 = btn1.clone();
    btn2.position.x = 0.34;
    const scrTex = track(makeArcadeScreenTexture('#80e5ff'));
    arcadeScreenMat = track(new THREE.MeshBasicMaterial({ map: scrTex }));
    const scr = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 0.78)), arcadeScreenMat);
    scr.position.set(0, 1.56, 0.5);
    scr.rotation.x = -0.12;
    const marqueeMat = mEm('#80e5ff', 0.85);
    const marquee = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 0.28, 0.08)), marqueeMat);
    marquee.position.set(0, 2.16, 0.5);
    g.add(base, deck, joy, btn1, btn2, scr, marquee);
    variantUpdaters.arcade = (v) => {
      cabMat.color.set(v.swatch);
      marqueeMat.color.set(v.accent);
      marqueeMat.emissive.set(v.accent);
      if (arcadeScreenMat) {
        arcadeScreenMat.map?.dispose();
        arcadeScreenMat.map = track(makeArcadeScreenTexture(v.accent));
        arcadeScreenMat.needsUpdate = true;
      }
    };
  }

  // -------------------------------------------------------------------------
  // 12. Record Player Stand (spinning vinyl!)
  // -------------------------------------------------------------------------
  {
    const g = reg('recordPlayer');
    g.position.set(5.2, 0, -2.0);
    g.rotation.y = -0.45;
    const woodMat = mStd('#9e6f52', 0.65);
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.92, 0.68)), woodMat);
    body.position.y = 0.58;
    body.castShadow = true;
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.12, 0.56)), mStd('#f4edf0', 0.45));
    plinth.position.set(0, 1.1, 0);
    vinylDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 24)), mStd('#1c1824', 0.22, 0.4));
    vinylDisc.position.set(-0.08, 1.17, 0);
    const label = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 16)), mStd('#f27eb6', 0.4));
    vinylDisc.add(label);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 0.025, 0.34)), mStd('#e6c178', 0.2, 0.85));
    arm.position.set(0.28, 1.2, 0.04);
    arm.rotation.y = 0.4;
    g.add(body, plinth, vinylDisc, arm);
    variantUpdaters.recordPlayer = (v) => woodMat.color.set(v.swatch);
  }

  // -------------------------------------------------------------------------
  // 13. Tall Bookcase
  // -------------------------------------------------------------------------
  {
    const g = reg('bookcase');
    g.position.set(-6.5, 0, -3.5);
    g.rotation.y = 0.38;
    const woodMat = mStd('#c99f77', 0.72);
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 3.05, 0.1)), woodMat);
    back.position.set(0, 1.525, -0.24);
    const sideL = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 3.05, 0.56)), woodMat);
    sideL.position.set(-0.76, 1.525, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.76;
    g.add(back, sideL, sideR);
    const cols = ['#f28fb8', '#9b8ee0', '#7cc9b0', '#ffd25e', '#e86f85', '#7cb8f0'];
    for (let s = 0; s < 5; s++) {
      const sy = 0.15 + s * 0.68;
      const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 0.08, 0.56)), woodMat);
      shelf.position.y = sy;
      g.add(shelf);
      if (s < 4) {
        for (let b = 0; b < 7; b++) {
          const bh = 0.36 + ((b + s) % 3) * 0.08;
          const bk = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.14, bh, 0.36)),
            mStd(cols[(b + s * 2) % cols.length], 0.7)
          );
          bk.position.set(-0.56 + b * 0.17, sy + 0.04 + bh / 2, -0.02);
          g.add(bk);
        }
      }
    }
    variantUpdaters.bookcase = (v) => woodMat.color.set(v.swatch);
  }

  // -------------------------------------------------------------------------
  // 14. Floor Cushion Stack
  // -------------------------------------------------------------------------
  {
    const g = reg('cushions');
    g.position.set(-2.55, 0, -1.6);
    const c1Mat = mStd('#e87ca8', 0.94);
    const c2Mat = mStd('#9b8ee0', 0.94);
    const c1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.18, 0.86)), c1Mat);
    c1.position.y = 0.09;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.17, 0.8)), c2Mat);
    c2.position.y = 0.265;
    c2.rotation.y = 0.28;
    const c3 = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.16, 0.74)), mStd('#ffd978', 0.94));
    c3.position.y = 0.43;
    c3.rotation.y = -0.2;
    g.add(c1, c2, c3);
    variantUpdaters.cushions = (v) => {
      c1Mat.color.set(v.swatch);
      c2Mat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 15. Giant Bunny / Bear Plushie
  // -------------------------------------------------------------------------
  {
    const g = reg('plushie');
    g.position.set(-1.12, 0.68, -3.55); // Sitting snugly on the left sofa seat cushion!
    const furMat = mStd('#f7e5cf', 0.94);
    const accMat = mStd('#e089a4', 0.88);
    const body = new THREE.Mesh(track(new THREE.SphereGeometry(0.36, 14, 12)), furMat);
    body.scale.set(0.95, 1.15, 0.85);
    body.position.y = 0.36;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 14, 12)), furMat);
    head.position.set(0, 0.82, 0.04);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.08, 0.28, 4, 8)), furMat);
      ear.position.set(side * 0.16, 1.16, 0.02);
      ear.rotation.z = side * -0.18;
      g.add(ear);
      const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 8, 8)), mStd('#2b1b2e', 0.2));
      eye.position.set(side * 0.1, 0.84, 0.28);
      g.add(eye);
    });
    const nose = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 8, 8)), accMat);
    nose.position.set(0, 0.78, 0.31);
    const bow = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.09, 0.08)), accMat);
    bow.position.set(0, 0.62, 0.24);
    g.add(body, head, nose, bow);
    variantUpdaters.plushie = (v) => {
      furMat.color.set(v.swatch);
      accMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 16. Tea Set Tray (on right side table)
  // -------------------------------------------------------------------------
  {
    const g = reg('teaSet');
    g.position.set(3.22, 0.76, -0.2);
    const potMat = mStd('#f4f6fc', 0.24, 0.08);
    const accMat = mStd('#79b8f2', 0.28, 0.25);
    const tray = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.3, 0.03, 18)), mStd('#d6b08a', 0.5));
    tray.position.y = 0.015;
    const pot = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 14, 12)), potMat);
    pot.position.set(-0.08, 0.13, 0);
    const lid = new THREE.Mesh(track(new THREE.SphereGeometry(0.038, 8, 8)), accMat);
    lid.position.set(-0.08, 0.24, 0);
    const cup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.042, 0.08, 12)), potMat);
    cup.position.set(0.12, 0.07, 0.08);
    const saucer = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.08, 0.018, 12)), accMat);
    saucer.position.set(0.12, 0.03, 0.08);
    g.add(tray, pot, lid, cup, saucer);
    variantUpdaters.teaSet = (v) => {
      potMat.color.set(v.swatch);
      accMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 17. Sculpted Flower Vase (`LatheGeometry`!)
  // -------------------------------------------------------------------------
  {
    const g = reg('vase');
    g.position.set(2.4, 0, -4.25);
    const vaseMat = mStd('#fff5f7', 0.25, 0.12);
    const flowerMat = mStd('#e84870', 0.65);
    const profile = [
      new THREE.Vector2(0.0, 0),
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.32, 0.28),
      new THREE.Vector2(0.28, 0.56),
      new THREE.Vector2(0.16, 0.78),
      new THREE.Vector2(0.22, 0.94),
    ];
    const vase = new THREE.Mesh(track(new THREE.LatheGeometry(profile, 20)), vaseMat);
    vase.castShadow = true;
    g.add(vase);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 6)), mStd('#4a9e60', 0.7));
      stem.position.set(Math.cos(a) * 0.09, 1.05, Math.sin(a) * 0.09);
      stem.rotation.z = Math.cos(a) * -0.25;
      const bloom = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), flowerMat);
      bloom.position.set(Math.cos(a) * 0.18, 1.32 + (i % 2) * 0.08, Math.sin(a) * 0.18);
      g.add(stem, bloom);
    }
    variantUpdaters.vase = (v) => {
      vaseMat.color.set(v.swatch);
      flowerMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 18. Frosted Globe Lamp
  // -------------------------------------------------------------------------
  {
    const g = reg('globeLamp');
    g.position.set(-2.35, 0, -3.95);
    const orbMat = mEm('#ffe3a8', 1.15, 0.18);
    const brassMat = mStd('#d9b15f', 0.25, 0.85);
    const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 18, 14)), orbMat);
    orb.position.y = 1.48;
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.045, 1.3, 10)), brassMat);
    pole.position.y = 0.65;
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 16)), brassMat);
    base.position.y = 0.04;
    g.add(orb, pole, base);
    variantUpdaters.globeLamp = (v) => {
      orbMat.color.set(v.swatch);
      orbMat.emissive.set(v.swatch);
      brassMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 19. Fairy Light Canopy Arch (behind sofa!)
  // -------------------------------------------------------------------------
  {
    const g = reg('lightArch');
    g.position.set(0.2, 0, -3.95);
    const archMat = mEm('#ffe299', 1.0);
    const arch = new THREE.Mesh(track(new THREE.TorusGeometry(2.65, 0.055, 8, 42, Math.PI)), archMat);
    arch.position.y = 0.25;
    g.add(arch);
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.068, 8, 6)), archMat);
      bulb.position.set(Math.cos(a) * 2.65, 0.25 + Math.sin(a) * 2.65, 0.06);
      g.add(bulb);
    }
    twinkleMats.push(archMat);
    variantUpdaters.lightArch = (v) => {
      archMat.color.set(v.swatch);
      archMat.emissive.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 20. Ticking Wall Clock
  // -------------------------------------------------------------------------
  {
    const g = reg('wallClock');
    g.position.set(-0.95, 4.15, -4.98);
    const rimMat = mStd('#d6b08a', 0.5, 0.2);
    const faceMat = mStd('#fffafd', 0.85);
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.46, 0.065, 10, 28)), rimMat);
    const face = new THREE.Mesh(track(new THREE.CircleGeometry(0.44, 28)), faceMat);
    face.position.z = -0.02;
    const pin = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 8, 8)), mStd('#2b1b2e', 0.4));
    pin.position.z = 0.055;
    hourHand = new THREE.Group();
    hourHand.position.z = 0.03;
    const hMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.22, 0.024)), mStd('#2b1b2e', 0.5));
    hMesh.position.y = 0.1;
    hourHand.add(hMesh);
    minuteHand = new THREE.Group();
    minuteHand.position.z = 0.042;
    const mMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 0.34, 0.024)), mStd('#e63956', 0.5));
    mMesh.position.y = 0.15;
    minuteHand.add(mMesh);
    g.add(rim, face, hourHand, minuteHand, pin);
    variantUpdaters.wallClock = (v) => {
      rimMat.color.set(v.swatch);
      faceMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 21. Glowing Neon "DORO" Sign!
  // -------------------------------------------------------------------------
  {
    const g = reg('neonSign');
    g.position.set(2.45, 4.35, -4.92);
    const tex = track(makeNeonTexture('#ff5eb8', '#ffd6ee'));
    neonPlaneMat = track(
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(2.25, 0.85)), neonPlaneMat);
    neonLight = new THREE.PointLight('#ff5eb8', 1.2, 5.5, 1.5);
    neonLight.position.z = 0.6;
    g.add(sign, neonLight);
    variantUpdaters.neonSign = (v) => {
      if (neonPlaneMat) {
        neonPlaneMat.map?.dispose();
        neonPlaneMat.map = track(makeNeonTexture(v.swatch, v.accent));
        neonPlaneMat.needsUpdate = true;
      }
      if (neonLight) neonLight.color.set(v.swatch);
    };
  }

  // -------------------------------------------------------------------------
  // 22. Dreamcatcher
  // -------------------------------------------------------------------------
  {
    const g = reg('dreamcatcher');
    g.position.set(-5.7, 3.65, -4.9);
    const hoopMat = mStd('#f2a2c4', 0.72);
    const featherMat = mStd('#9b8ee0', 0.85);
    const hoop = new THREE.Mesh(track(new THREE.TorusGeometry(0.36, 0.032, 8, 22)), hoopMat);
    g.add(hoop);
    [-0.22, 0, 0.22].forEach((fx, i) => {
      const len = i === 1 ? 0.56 : 0.42;
      const f = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.048, len, 4, 8)), featherMat);
      f.position.set(fx, -0.58 - (i === 1 ? 0.1 : 0), 0);
      g.add(f);
    });
    variantUpdaters.dreamcatcher = (v) => {
      hoopMat.color.set(v.swatch);
      featherMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 23. Rotating Celestial Cloud Mobile
  // -------------------------------------------------------------------------
  {
    const g = reg('cloudMobile');
    g.position.set(-0.2, 4.95, -0.8);
    mobileArm = new THREE.Group();
    g.add(mobileArm);
    const cloudMat = mStd('#fff8fd', 0.9);
    const starMat = mEm('#ffd978', 0.95);
    const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 1.8, 6)), mStd('#e6c178', 0.3, 0.8));
    rod.rotation.z = Math.PI / 2;
    mobileArm.add(rod);
    [-0.78, 0.78].forEach((cx, i) => {
      const c = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 10, 8)), cloudMat);
      c.scale.set(1.4, 0.72, 0.9);
      c.position.set(cx, -0.35, 0);
      const s = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.11, 0)), starMat);
      s.position.set(cx * 0.5, -0.52 - i * 0.1, 0);
      mobileArm!.add(c, s);
    });
    variantUpdaters.cloudMobile = (v) => {
      cloudMat.color.set(v.swatch);
      starMat.color.set(v.accent);
      starMat.emissive.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 24. Hanging Macramé Plant
  // -------------------------------------------------------------------------
  {
    const g = reg('hangingPlant');
    g.position.set(3.95, 4.15, -2.55);
    const leafMat = mStd('#5cb36b', 0.65);
    const potMat = mStd('#f2e8df', 0.72);
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.2, 0.36, 14)), potMat);
    g.add(pot);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const vine = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.055, 0.55 + (i % 2) * 0.25, 4, 8)), leafMat);
      vine.position.set(Math.cos(a) * 0.22, -0.18, Math.sin(a) * 0.22);
      g.add(vine);
    }
    variantUpdaters.hangingPlant = (v) => {
      leafMat.color.set(v.swatch);
      potMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 25. Holiday Nutcracker Guard
  // -------------------------------------------------------------------------
  {
    const g = reg('nutcracker');
    g.position.set(-2.55, 0, -3.85);
    const coatMat = mStd('#d92944', 0.55);
    const goldMat = mStd('#ffd24c', 0.2, 0.9);
    const blackMat = mStd('#1a1622', 0.7);
    const faceMat = mStd('#ffdfcb', 0.65);
    const whiteMat = mStd('#ffffff', 0.75);

    // Pedestal base
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.26, 0.1, 16)), goldMat);
    base.position.y = 0.05;
    // Boots & legs
    const bootL = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.32, 0.12)), blackMat);
    bootL.position.set(-0.08, 0.24, 0);
    const bootR = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.32, 0.12)), blackMat);
    bootR.position.set(0.08, 0.24, 0);
    // Torso & red jacket
    const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.16, 0.44, 14)), coatMat);
    torso.position.y = 0.62;
    // Gold cross-belt & epaulets
    const epauletL = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 8, 8)), goldMat);
    epauletL.position.set(-0.2, 0.8, 0);
    const epauletR = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 8, 8)), goldMat);
    epauletR.position.set(0.2, 0.8, 0);
    // Head & face
    const head = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 14)), faceMat);
    head.position.y = 0.96;
    const mustache = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.04, 0.06)), whiteMat);
    mustache.position.set(0, 0.92, 0.13);
    const beard = new THREE.Mesh(track(new THREE.ConeGeometry(0.06, 0.14, 4)), whiteMat);
    beard.position.set(0, 0.84, 0.12);
    beard.rotation.x = Math.PI;
    // Shako tall military hat
    const hat = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.14, 0.38, 14)), blackMat);
    hat.position.y = 1.26;
    const plume = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 8, 8)), goldMat);
    plume.position.set(0, 1.48, 0);
    // Sword in hand
    const sword = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6)), goldMat);
    sword.position.set(0.24, 0.55, 0.1);

    g.add(base, bootL, bootR, torso, epauletL, epauletR, head, mustache, beard, hat, plume, sword);

    variantUpdaters.nutcracker = (v) => {
      coatMat.color.set(v.swatch);
      goldMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 26. Winter Doro Snowglobe
  // -------------------------------------------------------------------------
  {
    const g = reg('snowglobe');
    g.position.set(3.35, 0.76, -0.62);
    const baseWoodMat = mStd('#6e4428', 0.65);
    const goldMat = mStd('#ffd24c', 0.2, 0.9);
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transmission: 0.92,
        roughness: 0.04,
        ior: 1.48,
        clearcoat: 1.0,
      })
    );
    const doroMat = mStd('#ffffff', 0.6);
    const doroHairMat = mStd('#f797c2', 0.65);

    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 20)), baseWoodMat);
    base.position.y = 0.06;
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.22, 0.022, 8, 20)), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.12;

    const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 20, 16)), glassMat);
    globe.position.y = 0.32;

    // Mini golden chibi Doro inside
    const miniBody = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 10, 8)), doroMat);
    miniBody.position.set(0, 0.26, 0);
    const miniHair = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 10, 8)), doroHairMat);
    miniHair.position.set(0, 0.31, -0.02);
    miniHair.scale.set(1.1, 0.8, 1.1);

    const miniDrift = new THREE.Mesh(track(new THREE.CircleGeometry(0.2, 16)), mStd('#ffffff', 0.9));
    miniDrift.rotation.x = -Math.PI / 2;
    miniDrift.position.y = 0.13;

    g.add(base, rim, globe, miniBody, miniHair, miniDrift);

    variantUpdaters.snowglobe = (v) => {
      baseWoodMat.color.set(v.swatch);
      goldMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 27. Plush Hearth Rug (in front of fireplace/sofa)
  // -------------------------------------------------------------------------
  {
    const g = reg('hearthRug');
    g.position.set(0, 0.024, -1.8);
    const rugFurMat = mStd('#fffbf5', 0.96);
    const fringeMat = mStd('#e8dcc8', 0.85);

    const mainRug = new THREE.Mesh(track(new THREE.PlaneGeometry(3.6, 1.6)), rugFurMat);
    mainRug.rotation.x = -Math.PI / 2;
    mainRug.receiveShadow = true;

    const fringeBorder = new THREE.Mesh(track(new THREE.TorusGeometry(1.75, 0.045, 6, 32)), fringeMat);
    fringeBorder.rotation.x = Math.PI / 2;
    fringeBorder.scale.set(1.0, 0.45, 1.0);
    fringeBorder.position.y = 0.005;

    g.add(mainRug, fringeBorder);

    variantUpdaters.hearthRug = (v) => {
      rugFurMat.color.set(v.swatch);
      fringeMat.color.set(v.accent);
    };
  }

  // -------------------------------------------------------------------------
  // 28. RGB Cyber Battlestation Desk
  // -------------------------------------------------------------------------
  {
    const g = reg('pcBattlestation');
    g.position.set(-4.1, 0, 1.8);
    g.rotation.y = Math.PI / 2;
    const deskMat = mStd('#221a2c', 0.7);
    const screenMat = mEm('#38f2ff', 1.2, 0.1);
    const rgbMat = mEm('#ff4db8', 1.5, 0.1);

    const top = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.08, 0.9)), deskMat);
    top.position.y = 1.0;
    const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.0, 0.8)), deskMat);
    legL.position.set(-1.1, 0.5, 0);
    const legR = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.0, 0.8)), deskMat);
    legR.position.set(1.1, 0.5, 0);

    // Dual curved screens
    [-0.55, 0.55].forEach((sx, idx) => {
      const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8)), deskMat);
      stand.position.set(sx, 1.2, -0.2);
      const display = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.54, 0.04)), screenMat);
      display.position.set(sx, 1.48, -0.2);
      display.rotation.y = idx === 0 ? 0.16 : -0.16;
      g.add(stand, display);
    });

    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.015, 0.38)), rgbMat);
    pad.position.set(0, 1.05, 0.14);
    const kb = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.025, 0.18)), deskMat);
    kb.position.set(-0.1, 1.07, 0.14);

    const pcCase = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.68, 0.62)), deskMat);
    pcCase.position.set(0.95, 1.38, -0.05);
    const fan1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.08, 0.02, 8, 16)), rgbMat);
    fan1.position.set(0.95, 1.52, 0.27);
    const fan2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.08, 0.02, 8, 16)), screenMat);
    fan2.position.set(0.95, 1.28, 0.27);

    g.add(top, legL, legR, pad, kb, pcCase, fan1, fan2);

    variantUpdaters.pcBattlestation = (v) => {
      rgbMat.color.set(v.swatch);
      rgbMat.emissive.set(v.swatch);
      screenMat.color.set(v.accent);
      screenMat.emissive.set(v.accent);
    };
  }

  const syncState = (room: RoomState) => {
    for (const def of ROOM_DECOR_ITEMS) {
      const grp = items[def.id];
      if (!grp) continue;
      grp.visible = Boolean(room.activeDecor[def.id]);
      const vIdx = Math.max(0, Math.min(2, room.decorVariants[def.id] ?? 0));
      variantUpdaters[def.id]?.(def.variants[vIdx]);
    }
  };

  const update = (elapsed: number, pose: 'chill' | 'idle' | 'dance' | 'sleep') => {
    // Twinkle festive lights & tree ornaments
    twinkleMats.forEach((m, i) => {
      m.emissiveIntensity = (pose === 'sleep' ? 1.5 : 0.9) + Math.sin(elapsed * 3.8 + i * 1.3) * 0.35;
    });

    // Flicker cozy fireplace flames & warm ember light
    if (items.fireplace?.visible) {
      fireFlames.forEach((f, idx) => {
        const s = 0.86 + Math.sin(elapsed * 14 + idx * 2.1) * 0.22;
        f.scale.set(1, s, 1);
      });
      if (fireLight) {
        fireLight.intensity = (pose === 'sleep' ? 2.4 : 1.5) + Math.sin(elapsed * 16) * 0.3;
      }
    }

    // Flicker candle flames
    if (items.candles?.visible) {
      candleFlames.forEach((f, idx) => {
        f.scale.y = 0.85 + Math.sin(elapsed * 12 + idx * 1.9) * 0.22;
      });
    }

    // Tick clock hands gently
    if (hourHand && minuteHand && items.wallClock?.visible) {
      minuteHand.rotation.z = -elapsed * 0.14;
      hourHand.rotation.z = -elapsed * 0.012 - 0.8;
    }

    // Spin vinyl record faster during Dance mode!
    if (vinylDisc && items.recordPlayer?.visible) {
      vinylDisc.rotation.y = elapsed * (pose === 'dance' ? 6.5 : 1.8);
    }

    // Sway celestial cloud mobile
    if (mobileArm && items.cloudMobile?.visible) {
      mobileArm.rotation.y = elapsed * 0.32;
      mobileArm.rotation.z = Math.sin(elapsed * 1.2) * 0.05;
    }

    // Subtle neon pulse during dance mode
    if (neonLight && items.neonSign?.visible) {
      neonLight.intensity = pose === 'dance' ? 2.1 + Math.sin(elapsed * 10) * 0.6 : pose === 'sleep' ? 1.8 : 1.0;
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, syncState, update, dispose };
}
