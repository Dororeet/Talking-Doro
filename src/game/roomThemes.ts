import * as THREE from 'three';
import {
  type RoomFloorId,
  type RoomRugId,
  type RoomSkyId,
  type RoomWallId,
} from './roomDecor';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createThemedWallTexture(wallId: RoomWallId, maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (wallId === 'blush') {
    ctx.fillStyle = '#f3e2ec';
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 64) {
      ctx.fillStyle = 'rgba(255,250,254,0.44)';
      ctx.fillRect(x, 0, 32, size);
    }
  } else if (wallId === 'sakura') {
    ctx.fillStyle = '#f8cfe2';
    ctx.fillRect(0, 0, size, size);
    // Damask sakura blossom diamond lattice
    ctx.strokeStyle = 'rgba(255,244,250,0.45)';
    ctx.lineWidth = 4;
    for (let i = -size; i < size * 2; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.moveTo(i + size, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,248,252,0.55)';
    for (let y = 32; y < size; y += 64) {
      for (let x = 32; x < size; x += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (wallId === 'mint') {
    ctx.fillStyle = '#d8f0e7';
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 48) {
      ctx.fillStyle = 'rgba(255,255,255,0.36)';
      ctx.fillRect(x, 0, 22, size);
    }
  } else if (wallId === 'tartan') {
    ctx.fillStyle = '#e8d0d8';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(182, 58, 78, 0.18)';
    for (let i = 0; i < size; i += 64) {
      ctx.fillRect(i, 0, 20, size);
      ctx.fillRect(0, i, size, 20);
    }
    ctx.fillStyle = 'rgba(42, 118, 76, 0.18)';
    for (let i = 32; i < size; i += 64) {
      ctx.fillRect(i, 0, 12, size);
      ctx.fillRect(0, i, size, 12);
    }
    ctx.fillStyle = 'rgba(255, 220, 140, 0.32)';
    for (let i = 42; i < size; i += 64) {
      ctx.fillRect(i, 0, 3, size);
      ctx.fillRect(0, i, size, 3);
    }
  } else {
    // midnight velvet damask
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#3e355e');
    g.addColorStop(1, '#584b7d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255, 232, 175, 0.22)';
    const r = seeded(888);
    for (let i = 0; i < 48; i++) {
      ctx.beginPath();
      ctx.arc(r() * size, r() * size, 1.5 + r() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle woven linen grain
  const rand = seeded(777);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(60,40,70,0.05)';
    ctx.fillRect(rand() * size, rand() * size, 3, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2.5);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createThemedFloorTexture(floorId: RoomFloorId, maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;
  const rand = seeded(floorId === 'oak' ? 1337 : floorId === 'ash' ? 2222 : floorId === 'walnut' ? 3333 : 4444);

  if (floorId === 'marble') {
    c.fillStyle = '#efeaf2';
    c.fillRect(0, 0, size, size);
    const tile = size / 4;
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        c.fillStyle = (r + col) % 2 === 0 ? '#f6f2f8' : '#e4dce8';
        c.fillRect(col * tile + 2, r * tile + 2, tile - 4, tile - 4);
        // Subtle marble veining
        c.strokeStyle = 'rgba(150,136,168,0.16)';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(col * tile + rand() * 40, r * tile);
        c.bezierCurveTo(
          col * tile + tile * 0.4,
          r * tile + rand() * tile,
          col * tile + tile * 0.7,
          r * tile + rand() * tile,
          (col + 1) * tile,
          r * tile + rand() * tile
        );
        c.stroke();
      }
    }
  } else {
    const tones =
      floorId === 'ash'
        ? ['#e6ddd1', '#dcd1c2', '#ebe4da', '#d3c6b5']
        : floorId === 'walnut'
        ? ['#785642', '#694a38', '#85624c', '#5e4030']
        : ['#d6b08a', '#c99f77', '#ddb894', '#c29770'];
    const seamColor = floorId === 'walnut' ? 'rgba(32,20,14,0.55)' : 'rgba(92,58,34,0.38)';
    const grainColor = floorId === 'walnut' ? 'rgba(42,26,18,0.22)' : 'rgba(118,74,42,0.14)';

    c.fillStyle = tones[0];
    c.fillRect(0, 0, size, size);
    const plankH = size / 8;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      const offset = (row % 2) * (size / 4);
      for (let col = -1; col < 3; col++) {
        const x = col * (size / 2) + offset;
        c.fillStyle = tones[(row * 3 + col + 8) % tones.length];
        c.fillRect(x, y, size / 2 - 4, plankH - 4);
        c.fillStyle = 'rgba(255,244,230,0.18)';
        c.fillRect(x + 2, y + 2, size / 2 - 8, 5);
        for (let g = 0; g < 12; g++) {
          const gy = y + 10 + g * ((plankH - 20) / 11);
          c.strokeStyle = grainColor;
          c.lineWidth = 1.6 + rand() * 2;
          c.beginPath();
          c.moveTo(x, gy);
          c.bezierCurveTo(x + 150, gy + (rand() - 0.5) * 14, x + 340, gy + (rand() - 0.5) * 14, x + size / 2 - 4, gy);
          c.stroke();
        }
        c.fillStyle = seamColor;
        c.fillRect(x, y + plankH - 4, size / 2, 4);
        c.fillRect(x + size / 2 - 4, y, 4, plankH);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createThemedRugTexture(rugId: RoomRugId, maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const palettes: Record<RoomRugId, string[]> = {
    pastel: ['#cab0e2', '#f9eff5', '#edb6d0', '#fcf4f9', '#ded0f0', '#f9eff5', '#f4c5dc'],
    snowflake: ['#9dc9e8', '#f2f8ff', '#d94d66', '#f2f8ff', '#b8dcf5', '#ffffff', '#e64d68'],
    checker: ['#e8b6cf', '#fff7fb', '#c4b3eb', '#fff7fb', '#f2b8d5', '#fffafd', '#d4c4f5'],
    royal: ['#5c4694', '#e8c468', '#7d63bd', '#3a2c66', '#9b7ee0', '#ffd875', '#4c3880'],
  };

  const rings = [496, 446, 392, 320, 228, 158, 84];
  const cols = palettes[rugId];
  ctx.fillStyle = cols[0];
  ctx.fillRect(0, 0, size, size);
  rings.forEach((r, idx) => {
    ctx.fillStyle = cols[idx];
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  if (rugId === 'snowflake') {
    // Crisp radial snowflakes around outer white band
    ctx.strokeStyle = 'rgba(130, 185, 226, 0.85)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const sx = cx + Math.cos(a) * 356;
      const sy = cy + Math.sin(a) * 356;
      for (let k = 0; k < 3; k++) {
        const ka = a + (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(ka) * 20, sy - Math.sin(ka) * 20);
        ctx.lineTo(sx + Math.cos(ka) * 20, sy + Math.sin(ka) * 20);
        ctx.stroke();
      }
    }
  } else if (rugId === 'royal') {
    // Golden stars around midnight velvet band
    ctx.fillStyle = '#ffe082';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const sx = cx + Math.cos(a) * 272;
      const sy = cy + Math.sin(a) * 272;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 === 0 ? 18 : 8;
        const ka = (k * Math.PI) / 5 - Math.PI / 2;
        if (k === 0) ctx.moveTo(sx + Math.cos(ka) * rr, sy + Math.sin(ka) * rr);
        else ctx.lineTo(sx + Math.cos(ka) * rr, sy + Math.sin(ka) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = rugId === 'checker' ? 'rgba(130, 88, 168, 0.35)' : 'rgba(98, 72, 128, 0.36)';
    ctx.lineWidth = 8;
    ctx.setLineDash([24, 18]);
    ctx.beginPath();
    ctx.arc(cx, cy, 418, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createThemedSkyTexture(skyId: RoomSkyId): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (skyId === 'sunny') {
    grad.addColorStop(0.0, '#6aa8ed');
    grad.addColorStop(0.5, '#b9dcfb');
    grad.addColorStop(0.84, '#ffe5d6');
    grad.addColorStop(1.0, '#ffd4c4');
  } else if (skyId === 'sunset') {
    grad.addColorStop(0.0, '#5a3f82');
    grad.addColorStop(0.45, '#e882a0');
    grad.addColorStop(0.8, '#ffc48a');
    grad.addColorStop(1.0, '#ffe8b8');
  } else if (skyId === 'aurora') {
    grad.addColorStop(0.0, '#14203b');
    grad.addColorStop(0.45, '#2b5e73');
    grad.addColorStop(0.8, '#62d9b8');
    grad.addColorStop(1.0, '#c8e8ff');
  } else {
    grad.addColorStop(0.0, '#181433');
    grad.addColorStop(0.55, '#2c285e');
    grad.addColorStop(1.0, '#5a4a8a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Sun or Moon glow
  const orbX = w * 0.25;
  const orbY = h * 0.24;
  const sunGlow = ctx.createRadialGradient(orbX, orbY, 18, orbX, orbY, 240);
  sunGlow.addColorStop(0, skyId === 'sunny' ? 'rgba(255,252,224,0.96)' : 'rgba(255,244,200,0.92)');
  sunGlow.addColorStop(0.3, skyId === 'aurora' ? 'rgba(130,255,220,0.35)' : 'rgba(255,220,175,0.35)');
  sunGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  if (skyId === 'aurora' || skyId === 'night') {
    ctx.fillStyle = 'rgba(255,252,224,0.9)';
    const r = seeded(9191);
    for (let i = 0; i < 65; i++) {
      ctx.beginPath();
      ctx.arc(r() * w, r() * h * 0.65, 2 + r() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rolling distant hills (snowy for aurora/night, warm meadow for sunny/sunset!)
  const farHill =
    skyId === 'aurora' || skyId === 'night' ? '#8ca8d4' : skyId === 'sunset' ? '#b37da6' : '#b4d6b5';
  const nearHill =
    skyId === 'aurora' || skyId === 'night' ? '#dce8fc' : skyId === 'sunset' ? '#7d5987' : '#8ec288';

  ctx.fillStyle = farHill;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.quadraticCurveTo(w * 0.35, h * 0.6, w * 0.7, h * 0.75);
  ctx.quadraticCurveTo(w * 0.9, h * 0.66, w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = nearHill;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.quadraticCurveTo(w * 0.28, h * 0.74, w * 0.56, h * 0.84);
  ctx.quadraticCurveTo(w * 0.82, h * 0.72, w, h * 0.88);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
