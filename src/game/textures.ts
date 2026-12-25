import * as THREE from 'three';

/**
 * Deterministic fast hash for painterly procedural grain / weave textures.
 */
function seededNoise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates an HD 512x512 anime-chibi eye texture matching Nikke's Doro:
 * crisp thick `#2B1B2E` lash rim, jewel-like indigo-to-periwinkle vertical gradient,
 * delicate radial iris shimmer, soft glowing bottom crescent, and glossy white highlights.
 */
export function createDoroEyeTexture(
  mode: 'normal' | 'happy' | 'blink' | 'sleep' | 'surprised' | 'heart' | 'dizzy'
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  if (mode === 'blink' || mode === 'sleep') {
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 44;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mode === 'sleep') {
      ctx.arc(cx, cy + 24, 136, Math.PI * 0.14, Math.PI * 0.86, false);
    } else {
      ctx.arc(cx, cy - 8, 128, Math.PI * 0.16, Math.PI * 0.84, false);
    }
    ctx.stroke();
  } else if (mode === 'happy') {
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 48;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 76, 136, Math.PI * 1.15, Math.PI * 1.85, false);
    ctx.stroke();
  } else if (mode === 'dizzy') {
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 36;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = i * 0.4;
      const r = i * 3.7;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (mode === 'heart') {
    ctx.fillStyle = '#eb4e88';
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 36;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 144);
    ctx.bezierCurveTo(cx - 216, cy + 12, cx - 192, cy - 180, cx, cy - 68);
    ctx.bezierCurveTo(cx + 192, cy - 180, cx + 216, cy + 12, cx, cy + 144);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd6e8';
    ctx.beginPath();
    ctx.ellipse(cx + 50, cy + 30, 32, 18, -0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - 68, cy - 56, 36, 26, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Iconic Nikke Doro round-oval violet jewel eye (HD 512px anti-aliased)
    const rx = mode === 'surprised' ? 176 : 194;
    const ry = mode === 'surprised' ? 196 : 204;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();

    // Rich vertical iris gradient matching reference purple/indigo tones
    const grad = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    grad.addColorStop(0.0, '#44377e');
    grad.addColorStop(0.35, '#5f52ab');
    grad.addColorStop(0.68, '#877ad2');
    grad.addColorStop(0.92, '#b6acec');
    grad.addColorStop(1.0, '#d7d1fa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle deep pupil core for jewel-like depth
    const pupilGrad = ctx.createRadialGradient(cx, cy + 8, 12, cx, cy + 8, rx * 0.72);
    pupilGrad.addColorStop(0.0, 'rgba(54, 40, 102, 0.42)');
    pupilGrad.addColorStop(0.55, 'rgba(72, 58, 130, 0.14)');
    pupilGrad.addColorStop(1.0, 'rgba(72, 58, 130, 0.0)');
    ctx.fillStyle = pupilGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, rx * 0.76, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Upper soft lash shadow band (signature Nikke Doro shading)
    ctx.fillStyle = 'rgba(43, 27, 46, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - ry * 0.64, rx * 1.18, ry * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delicate radial iris lines for crisp anime HD close-up detail
    ctx.strokeStyle = 'rgba(235, 230, 255, 0.16)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rx * 0.42, cy + 10 + Math.sin(a) * ry * 0.42);
      ctx.lineTo(cx + Math.cos(a) * rx * 0.9, cy + 10 + Math.sin(a) * ry * 0.9);
      ctx.stroke();
    }

    // Glowing lower periwinkle crescent highlight
    const crescent = ctx.createRadialGradient(cx, cy + ry * 0.54, 8, cx, cy + ry * 0.54, rx * 0.66);
    crescent.addColorStop(0.0, 'rgba(244, 240, 255, 0.68)');
    crescent.addColorStop(0.55, 'rgba(218, 212, 255, 0.34)');
    crescent.addColorStop(1.0, 'rgba(218, 212, 255, 0.0)');
    ctx.fillStyle = crescent;
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + ry * 0.52, rx * 0.62, ry * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Signature crisp glossy white upper-left specular dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(
      cx - (mode === 'surprised' ? 46 : 56),
      cy - (mode === 'surprised' ? 54 : 58),
      mode === 'surprised' ? 42 : 52,
      mode === 'surprised' ? 38 : 48,
      -0.32,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Tiny soft secondary specular shimmer dot in lower-right
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(cx + 58, cy + 68, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Crisp thick outer plum ink ring
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Bolder glossy upper lash lid curve
    ctx.lineWidth = 52;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, rx + 2, ry + 2, 0, Math.PI * 1.08, Math.PI * 1.92, false);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an HD 256x256 velvety airbrushed pastel peach-pink cheek blush decal.
 */
export function createBlushTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0.0, 'rgba(249, 172, 198, 0.96)');
  grad.addColorStop(0.55, 'rgba(251, 195, 212, 0.86)');
  grad.addColorStop(0.84, 'rgba(252, 214, 226, 0.42)');
  grad.addColorStop(1.0, 'rgba(253, 228, 236, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(size / 2, size / 2, size * 0.49, size * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates tactile plush velvet/marshmallow textures for Doro's snowy white body
 * and fluffy pom-pom tail so she looks like a premium painted collector plush figure!
 */
export function createDoroPlushTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const c = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const b = bumpCanvas.getContext('2d')!;

  // Soft warm-white marshmallow base with subtle lavender-cool belly/under-shadow AO
  const grad = c.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(0.68, '#fcf9fd');
  grad.addColorStop(1.0, '#efeaf5');
  c.fillStyle = grad;
  c.fillRect(0, 0, size, size);

  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  // Delicate peach-fuzz / plush micro-fibers
  const rand = seededNoise(4242);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 5;
    const ang = rand() * Math.PI;
    const light = rand() > 0.5;
    c.strokeStyle = light ? 'rgba(255, 255, 255, 0.25)' : 'rgba(222, 212, 234, 0.14)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    c.stroke();

    b.strokeStyle = light ? 'rgba(160, 160, 160, 0.25)' : 'rgba(105, 105, 105, 0.25)';
    b.lineWidth = 1.4;
    b.beginPath();
    b.moveTo(x, y);
    b.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    b.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Generates an HD 512x512 silky anime sakura hair texture with painted hair fibers,
 * glossy dual-band angel-ring sheen, subtle root AO, and matching strand bump map!
 */
export function createHairRibbonTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#efa0cb'); // soft sakura crown root
  grad.addColorStop(0.2, '#f6b8d9');
  grad.addColorStop(0.32, '#fff0f8'); // crisp glossy anime angel-ring sheen!
  grad.addColorStop(0.42, '#f7c1df');
  grad.addColorStop(0.56, '#f2a8d2');
  grad.addColorStop(0.8, '#e88fc0');
  grad.addColorStop(1.0, '#d674ab'); // velvety rose tip
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Fine silky painted anime hair strands running root-to-tip
  const rand = seededNoise(9911);
  for (let i = 0; i < 160; i++) {
    const x = (i / 160) * w + (rand() - 0.5) * 4;
    const width = 1.2 + rand() * 2.6;
    const bright = rand() > 0.45;
    ctx.strokeStyle = bright
      ? `rgba(255, 240, 250, ${0.08 + rand() * 0.13})`
      : `rgba(176, 86, 138, ${0.04 + rand() * 0.09})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (rand() - 0.5) * 10,
      h * 0.35,
      x + (rand() - 0.5) * 10,
      h * 0.7,
      x + (rand() - 0.5) * 6,
      h
    );
    ctx.stroke();

    bCtx.strokeStyle = bright ? 'rgba(215, 215, 215, 0.35)' : 'rgba(65, 65, 65, 0.35)';
    bCtx.lineWidth = width;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, h);
    bCtx.stroke();
  }

  // Secondary soft diamond sheen flecks along the angel ring
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = 0; i < 10; i++) {
    const cx = 36 + i * 48;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.31, 14, 24, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft strand edge shading so ribbons feel rounded and volumetric
  const sideGrad = ctx.createLinearGradient(0, 0, w, 0);
  sideGrad.addColorStop(0.0, 'rgba(148, 68, 118, 0.22)');
  sideGrad.addColorStop(0.18, 'rgba(255, 255, 255, 0.0)');
  sideGrad.addColorStop(0.5, 'rgba(255, 245, 252, 0.22)');
  sideGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0.0)');
  sideGrad.addColorStop(1.0, 'rgba(148, 68, 118, 0.22)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, w, h);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * Compatibility single-texture helper used by lighter modules.
 */
export function createHairRibbonTexture(): THREE.CanvasTexture {
  return createHairRibbonTextures().map;
}

/**
 * Generates an HD 512x512 painterly Dorothy rose hair bun texture with lush petal
 * highlights and crisp stylized ink swirl lines matching the reference picture!
 */
export function createRoseBunTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const cx = w * 0.5;
  const cy = h * 0.5;

  // Lush velvety sakura-pink spherical background gradient
  const grad = ctx.createRadialGradient(cx - 12, cy - 18, 24, cx, cy, w * 0.48);
  grad.addColorStop(0.0, '#ffe3f2');
  grad.addColorStop(0.38, '#f7b2d8');
  grad.addColorStop(0.72, '#eb8fbe');
  grad.addColorStop(0.92, '#d66fa5');
  grad.addColorStop(1.0, '#ba578c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Painterly outer petal creases for organic 3D depth
  ctx.strokeStyle = 'rgba(255, 235, 248, 0.45)';
  ctx.lineWidth = 12;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 68, cy + Math.sin(a) * 58, 85, a - 0.5, a + 1.1);
    ctx.stroke();
  }

  // --- Authentic Stylized Nikke Dorothy Rose Crest (exact match to user's Doro picture!) ---
  const rx = 138;
  const ry = 118;

  // 1. Bold outer dark plum circular/oval ink frame
  ctx.strokeStyle = '#2b1b2e';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle interior petal shading behind the ink lines
  ctx.fillStyle = 'rgba(235, 120, 175, 0.28)';
  ctx.beginPath();
  ctx.moveTo(cx - 36, cy + 22);
  ctx.lineTo(cx, cy - 38);
  ctx.lineTo(cx + 38, cy + 22);
  ctx.closePath();
  ctx.fill();

  // 2. Central geometric rose petal fold (stylized faceted core)
  ctx.lineWidth = 15;
  ctx.beginPath();
  // Central inverted triangular rose heart
  ctx.moveTo(cx - 42, cy + 24);
  ctx.bezierCurveTo(cx - 20, cy + 18, cx + 20, cy + 18, cx + 42, cy + 24);
  ctx.lineTo(cx + 8, cy - 38);
  ctx.lineTo(cx - 38, cy - 24);
  ctx.closePath();
  ctx.stroke();

  // Inner petal fold crease
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy - 14);
  ctx.lineTo(cx + 12, cy - 8);
  ctx.lineTo(cx + 4, cy + 12);
  ctx.stroke();

  // 3. Radial geometric petal dividing lines connecting the core to the outer ring
  // Top vertical petal seam
  ctx.beginPath();
  ctx.moveTo(cx + 8, cy - 38);
  ctx.lineTo(cx + 14, cy - ry + 4);
  ctx.stroke();

  // Top-left diagonal seam
  ctx.beginPath();
  ctx.moveTo(cx - 38, cy - 24);
  ctx.lineTo(cx - rx * 0.74, cy - ry * 0.62);
  ctx.stroke();

  // Top-right diagonal seam
  ctx.beginPath();
  ctx.moveTo(cx + 28, cy - 22);
  ctx.lineTo(cx + rx * 0.78, cy - ry * 0.58);
  ctx.stroke();

  // Bottom-left radial petal seam
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy + 24);
  ctx.lineTo(cx - rx * 0.62, cy + ry * 0.74);
  ctx.stroke();

  // Bottom-right radial petal seam
  ctx.beginPath();
  ctx.moveTo(cx + 42, cy + 24);
  ctx.lineTo(cx + rx * 0.64, cy + ry * 0.72);
  ctx.stroke();

  // Bottom-center anchoring crease
  ctx.beginPath();
  ctx.moveTo(cx, cy + 20);
  ctx.lineTo(cx + 2, cy + ry - 4);
  ctx.stroke();

  // Delicate white specular highlights on petal edges for collector-figure gloss
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx - 28, cy - 42, 28, Math.PI * 0.8, Math.PI * 1.6);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a bright, crisp 4-step pastel anime toon gradient map
 * so Doro reads as pure snowy marshmallow white with silky pale-lavender cel shadows.
 */
export function createSoftToonRamp(): THREE.DataTexture {
  const colors = new Uint8Array([
    230, 224, 244, 255, // crisp cool-lavender shadow band
    244, 240, 251, 255, // soft pearlescent mid-shadow
    252, 250, 255, 255, // bright marshmallow midtone
    255, 255, 255, 255, // pure snowy highlight
  ]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates HD 1024x1024 honey-oak hardwood plank floor albedo, bump, and roughness maps!
 */
export function createWoodFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const c = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const b = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const r = roughCanvas.getContext('2d')!;

  c.fillStyle = '#cfa67e';
  c.fillRect(0, 0, size, size);
  b.fillStyle = '#9a9a9a';
  b.fillRect(0, 0, size, size);
  r.fillStyle = '#8d8d8d';
  r.fillRect(0, 0, size, size);

  const rand = seededNoise(1337);
  const plankH = size / 8;
  const tones = ['#d6b08a', '#c99f77', '#ddb894', '#c29770', '#d0a781'];

  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * (size / 4);
    for (let col = -1; col < 3; col++) {
      const x = col * (size / 2) + offset;
      c.fillStyle = tones[(row * 3 + col + 8) % tones.length];
      c.fillRect(x, y, size / 2 - 4, plankH - 4);

      // Subtle glossy wood wax variation per plank
      const plankRough = 128 + Math.floor(rand() * 44);
      r.fillStyle = `rgb(${plankRough},${plankRough},${plankRough})`;
      r.fillRect(x, y, size / 2 - 4, plankH - 4);

      // Soft plank highlight strip along top bevel
      c.fillStyle = 'rgba(255, 240, 222, 0.22)';
      c.fillRect(x + 2, y + 2, size / 2 - 8, 5);

      // Detailed curved oak grain lines
      for (let g = 0; g < 14; g++) {
        const gy = y + 8 + g * ((plankH - 16) / 13);
        const alpha = 0.08 + rand() * 0.16;
        c.strokeStyle = rand() > 0.25 ? `rgba(118, 74, 42, ${alpha})` : `rgba(246, 220, 192, ${alpha})`;
        c.lineWidth = 1.4 + rand() * 2.2;
        c.beginPath();
        c.moveTo(x, gy);
        c.bezierCurveTo(
          x + size * 0.16,
          gy + (rand() - 0.5) * 14,
          x + size * 0.34,
          gy + (rand() - 0.5) * 14,
          x + size / 2 - 4,
          gy
        );
        c.stroke();

        b.strokeStyle = 'rgba(95, 95, 95, 0.28)';
        b.lineWidth = 1.6;
        b.beginPath();
        b.moveTo(x, gy);
        b.lineTo(x + size / 2 - 4, gy);
        b.stroke();
      }

      // Occasional subtle oak wood knot
      if (rand() > 0.58) {
        const kx = x + 60 + rand() * (size / 2 - 120);
        const ky = y + 26 + rand() * (plankH - 52);
        c.strokeStyle = 'rgba(104, 64, 36, 0.28)';
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(kx, ky, 14 + rand() * 10, 6 + rand() * 4, 0, 0, Math.PI * 2);
        c.stroke();
      }

      // Beveled recessed plank seam grooves
      c.fillStyle = 'rgba(84, 52, 28, 0.48)';
      c.fillRect(x, y + plankH - 4, size / 2, 4);
      c.fillRect(x + size / 2 - 4, y, 4, plankH);

      b.fillStyle = '#202020';
      b.fillRect(x, y + plankH - 4, size / 2, 4);
      b.fillRect(x + size / 2 - 4, y, 4, plankH);

      r.fillStyle = '#e8e8e8';
      r.fillRect(x, y + plankH - 4, size / 2, 4);
      r.fillRect(x + size / 2 - 4, y, 4, plankH);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

/**
 * Generates an HD 1024x1024 plush braided pastel rug texture + tactile yarn bump map.
 */
export function createRugTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const b = bCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#d4bce8';
  ctx.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  const rings = [
    { r: 496, color: '#cab0e2' },
    { r: 446, color: '#f9eff5' },
    { r: 392, color: '#edb6d0' },
    { r: 320, color: '#fcf4f9' },
    { r: 228, color: '#ded0f0' },
    { r: 158, color: '#f9eff5' },
    { r: 84, color: '#f4c5dc' },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric braided knit yarn ridges for plush tactile close-up richness
  const rand = seededNoise(5150);
  for (let rr = 24; rr < 490; rr += 10) {
    ctx.strokeStyle = rr % 20 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(118,86,142,0.08)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8 + (rand() * 4), 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();

    b.strokeStyle = rr % 20 === 0 ? '#bdbdbd' : '#585858';
    b.lineWidth = 4;
    b.setLineDash([10, 6]);
    b.beginPath();
    b.arc(cx, cy, rr, 0, Math.PI * 2);
    b.stroke();
  }
  ctx.setLineDash([]);
  b.setLineDash([]);

  // Embroidered lavender stitch border
  ctx.strokeStyle = 'rgba(98, 72, 128, 0.36)';
  ctx.lineWidth = 8;
  ctx.setLineDash([24, 18]);
  ctx.beginPath();
  ctx.arc(cx, cy, 418, 0, Math.PI * 2);
  ctx.stroke();

  // Tiny decorative pastel diamond dots around the cream band
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(218, 134, 178, 0.48)';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dx = cx + Math.cos(a) * 356;
    const dy = cy + Math.sin(a) * 356;
    ctx.beginPath();
    ctx.arc(dx, dy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Compat helper returning rug color map only.
 */
export function createRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createRugTextures(maxAnisotropy).map;
}

/**
 * Generates a delicate pastel vertical-striped linen wallpaper texture for the room walls.
 */
export function createWallpaperTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f3e2ec';
  ctx.fillRect(0, 0, size, size);

  // Subtle pastel alternating stripes
  for (let x = 0; x < size; x += 64) {
    ctx.fillStyle = 'rgba(255, 250, 254, 0.42)';
    ctx.fillRect(x, 0, 32, size);
  }

  // Soft woven linen crosshatch
  const rand = seededNoise(777);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(182,146,174,0.08)';
    ctx.fillRect(rand() * size, rand() * size, 3, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a cozy woven boucle/linen fabric texture + bump map for the sofa & pillows!
 */
export function createFabricTextures(baseHex: string): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const b = bCanvas.getContext('2d')!;

  c.fillStyle = baseHex;
  c.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  const rand = seededNoise(3141);
  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      c.fillStyle = alt ? 'rgba(255,255,255,0.08)' : 'rgba(62,38,78,0.06)';
      c.fillRect(x, y, 7, 3);
      c.fillRect(x + (alt ? 2 : 0), y + 4, 3, 3);

      const bv = alt ? 158 : 108;
      b.fillStyle = `rgb(${bv},${bv},${bv})`;
      b.fillRect(x, y, 6, 4);
      if (rand() > 0.7) {
        b.fillStyle = '#d4d4d4';
        b.fillRect(x + 2, y + 2, 3, 3);
      }
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  return { map, bumpMap };
}

/**
 * Generates a radial soft contact shadow disc texture.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(54, 34, 64, 0.52)');
  grad.addColorStop(0.55, 'rgba(54, 34, 64, 0.24)');
  grad.addColorStop(1.0, 'rgba(54, 34, 64, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Generates a painted HD sunlit sky gradient texture with warm sun glow and layered hills.
 */
export function createWindowSkyTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#6aa8ed');
  grad.addColorStop(0.5, '#b9dcfb');
  grad.addColorStop(0.84, '#ffe5d6');
  grad.addColorStop(1.0, '#ffd4c4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit halo in upper-left corner
  const sunGlow = ctx.createRadialGradient(w * 0.22, h * 0.2, 18, w * 0.22, h * 0.2, 260);
  sunGlow.addColorStop(0.0, 'rgba(255, 252, 224, 0.96)');
  sunGlow.addColorStop(0.28, 'rgba(255, 240, 198, 0.45)');
  sunGlow.addColorStop(1.0, 'rgba(255, 240, 198, 0.0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  const drawCloud = (x: number, y: number, s: number) => {
    ctx.fillStyle = 'rgba(255, 252, 250, 0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 54 * s, 0, Math.PI * 2);
    ctx.arc(x + 58 * s, y - 16 * s, 68 * s, 0, Math.PI * 2);
    ctx.arc(x + 124 * s, y + 6 * s, 50 * s, 0, Math.PI * 2);
    ctx.arc(x - 54 * s, y + 14 * s, 44 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(250, 225, 1.15);
  drawCloud(720, 290, 0.92);
  drawCloud(500, 450, 0.72);

  // Far misty hill
  ctx.fillStyle = '#b4d6b5';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.quadraticCurveTo(w * 0.35, h * 0.62, w * 0.7, h * 0.76);
  ctx.quadraticCurveTo(w * 0.9, h * 0.68, w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Closer warm green hill
  ctx.fillStyle = '#8ec288';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.quadraticCurveTo(w * 0.25, h * 0.72, w * 0.56, h * 0.84);
  ctx.quadraticCurveTo(w * 0.82, h * 0.72, w, h * 0.88);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a delicate veined botanical leaf texture for the indoor potted plant.
 */
export function createLeafTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#7cc987');
  grad.addColorStop(1.0, '#4f995d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(205, 245, 200, 0.42)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  ctx.lineWidth = 3;
  for (let y = 36; y < size - 20; y += 38) {
    ctx.beginPath();
    ctx.moveTo(size / 2, y);
    ctx.lineTo(size * 0.14, y - 24);
    ctx.moveTo(size / 2, y);
    ctx.lineTo(size * 0.86, y - 24);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Fallback Doro wall poster.
 */
export function createPosterFallbackTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fcebf4';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#e895c3';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2 - 8, 72, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2 + 12, 54, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6f61b5';
  ctx.beginPath();
  ctx.ellipse(w / 2 - 20, h / 2 + 6, 12, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(w / 2 + 20, h / 2 + 6, 12, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2b1b2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w / 2 - 6, h / 2 + 22, 6, 0, Math.PI);
  ctx.arc(w / 2 + 6, h / 2 + 22, 6, 0, Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Pastel beach ball texture.
 */
export function createBeachBallTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const stripes = ['#f27eb6', '#fff7fa', '#8474d6', '#fff7fa', '#69c2ac', '#ffd45e'];
  const sw = w / stripes.length;
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * sw, 0, sw + 1, h);
  });
  ctx.fillStyle = '#fff5fb';
  ctx.fillRect(0, 0, w, 30);
  ctx.fillRect(0, h - 30, w, 30);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp sprite textures for floating reactions.
 */
export function createParticleSpriteTexture(
  kind: 'heart' | 'star' | 'bubble' | 'note' | 'zzz'
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  if (kind === 'heart') {
    ctx.fillStyle = '#f26ea0';
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 38);
    ctx.bezierCurveTo(cx - 56, cy + 4, cx - 50, cy - 48, cx, cy - 16);
    ctx.bezierCurveTo(cx + 50, cy - 48, cx + 56, cy + 4, cx, cy + 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'star') {
    ctx.fillStyle = '#ffd666';
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 46 : 20;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'bubble') {
    const grad = ctx.createRadialGradient(cx - 12, cy - 12, 4, cx, cy, 48);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.94)');
    grad.addColorStop(0.55, 'rgba(176, 228, 255, 0.55)');
    grad.addColorStop(0.88, 'rgba(220, 180, 255, 0.72)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'note') {
    ctx.fillStyle = '#7e6fd9';
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(cx - 14, cy + 28, 18, 14, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 24);
    ctx.lineTo(cx + 2, cy - 36);
    ctx.lineTo(cx + 32, cy - 22);
    ctx.lineTo(cx + 32, cy - 8);
    ctx.lineTo(cx + 2, cy - 20);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.font = '700 84px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#2b1b2e';
    ctx.strokeText('Z', cx, cy + 4);
    ctx.fillStyle = '#c8c2ff';
    ctx.fillText('Z', cx, cy + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const createHairTexture = createHairRibbonTexture;
