import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Trophy, X } from 'lucide-react';
import { type AudioEngine } from '../game/audioEngine';
import { type HatId } from '../game/petLogic';
import {
  createCatchState,
  createFlappyState,
  flapDoro,
  stepCatchState,
  stepFlappyState,
  type CatchState,
  type FlappyState,
} from '../game/minigameLogic';

export type MinigameId = 'flappy' | 'catch';

interface MinigameModalProps {
  game: MinigameId;
  bestFlappy: number;
  bestCatch: number;
  equippedHat?: HatId;
  rewardMult?: number;
  audio: AudioEngine;
  onSelectGame: (game: MinigameId) => void;
  onFinishRun: (game: MinigameId, score: number, bonusCoins: number) => void;
  onClose: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'circle' | 'star' | 'ember' | 'feather';
}

interface FloatPopup {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  scale: number;
}

interface AfterImage {
  x: number;
  y: number;
  tilt: number;
  facing: 1 | -1;
  scale: number;
  life: number;
  maxLife: number;
  tint: string;
}

interface Ember {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  gold: boolean;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(lerpNum(ar, br, c)).toString(16).padStart(2, '0');
  const g = Math.round(lerpNum(ag, bg, c)).toString(16).padStart(2, '0');
  const bl = Math.round(lerpNum(ab, bb, c)).toString(16).padStart(2, '0');
  return `#${r}${g}${bl}`;
}

/**
 * Draws a crisp gear silhouette for the Clocktower Sanctum biome background!
 */
function drawClockGear(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  teeth: number,
  angle: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.84;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Inner ring cutout style (re-drawn with stroke/arc safely without breaking canvas!)
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(255, 212, 148, 0.14)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws flickering Dead Cells–style amber wall brazier + volumetric glow bloom!
 */
function drawBrazier(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Warm radial bloom halo
  const flick = 0.88 + Math.sin(t * 14 + x * 0.1) * 0.14;
  const bloom = ctx.createRadialGradient(0, -14, 2, 0, -14, 58 * flick);
  bloom.addColorStop(0, 'rgba(255, 198, 92, 0.42)');
  bloom.addColorStop(0.45, 'rgba(255, 122, 48, 0.16)');
  bloom.addColorStop(1, 'rgba(255, 92, 24, 0)');
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(0, -14, 58 * flick, 0, Math.PI * 2);
  ctx.fill();

  // Iron bracket & basin
  ctx.fillStyle = '#1b1626';
  ctx.fillRect(-3, 0, 6, 18);
  ctx.beginPath();
  ctx.moveTo(-11, -2);
  ctx.lineTo(11, -2);
  ctx.lineTo(7, 6);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();

  // Animated flame tongues
  ctx.fillStyle = '#ff6b2b';
  ctx.beginPath();
  ctx.moveTo(-7, -2);
  ctx.quadraticCurveTo(-5, -18 * flick, 0, -24 * flick);
  ctx.quadraticCurveTo(5, -18 * flick, 7, -2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.quadraticCurveTo(-2, -13 * flick, 0, -16 * flick);
  ctx.quadraticCurveTo(2, -13 * flick, 4, -2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Draws flowing crimson-pink Dead Cells energy scarf trailing behind Doro!
 */
function drawEnergyScarf(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>,
  fever: boolean
) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer glowing energy halo
  ctx.strokeStyle = fever ? 'rgba(255, 214, 92, 0.5)' : 'rgba(255, 62, 118, 0.42)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();

  // Crisp crimson-pink ribbon core
  const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
  if (fever) {
    grad.addColorStop(0, '#ffd84d');
    grad.addColorStop(0.5, '#ff5eb8');
    grad.addColorStop(1, 'rgba(130, 236, 255, 0)');
  } else {
    grad.addColorStop(0, '#ff3366');
    grad.addColorStop(0.55, '#ff77b7');
    grad.addColorStop(1, 'rgba(255, 119, 183, 0)');
  }
  ctx.strokeStyle = grad;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

function drawCanvasHat(ctx: CanvasRenderingContext2D, hat: HatId, clock: number) {
  if (hat === 'none') return;
  ctx.save();
  ctx.strokeStyle = '#2b1b2e';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (hat === 'santa') {
    ctx.translate(-2, -16);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#d9364f';
    ctx.beginPath();
    ctx.moveTo(-19, 2);
    ctx.quadraticCurveTo(-14, -22, 8, -26);
    ctx.quadraticCurveTo(22, -24, 24, -10 + Math.sin(clock * 7) * 1.5);
    ctx.quadraticCurveTo(10, -14, 15, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9f5';
    ctx.beginPath();
    ctx.arc(24, -10 + Math.sin(clock * 7) * 1.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(i * 5.2, 2 + Math.abs(i) * 0.4, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hat === 'antlers') {
    ctx.fillStyle = '#8f5b38';
    [-1, 1].forEach((s) => {
      ctx.save();
      ctx.scale(s, 1);
      ctx.beginPath();
      ctx.moveTo(10, -15);
      ctx.lineTo(18, -32);
      ctx.lineTo(14, -34);
      ctx.lineTo(8, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -24);
      ctx.lineTo(24, -27);
      ctx.lineTo(23, -29);
      ctx.lineTo(13, -27);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.fillStyle = '#ff2f45';
    ctx.beginPath();
    ctx.arc(5, 7, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'elf') {
    ctx.translate(-3, -16);
    ctx.rotate(-0.2);
    ctx.fillStyle = '#26995d';
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.quadraticCurveTo(-8, -26, 16, -24);
    ctx.lineTo(12, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e83b4e';
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.lineTo(-12, 9);
    ctx.lineTo(-6, 2);
    ctx.lineTo(0, 9);
    ctx.lineTo(6, 2);
    ctx.lineTo(12, 9);
    ctx.lineTo(16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd24c';
    ctx.beginPath();
    ctx.arc(17, -23 + Math.sin(clock * 8) * 1.5, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'wreath') {
    ctx.translate(0, -18);
    ctx.fillStyle = '#2f8f53';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 5.2, Math.abs(i) * 0.9, 5.8, 3.8, i * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#e83b4e';
    [-10, 0, 10].forEach((bx) => {
      ctx.beginPath();
      ctx.arc(bx, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (hat === 'halo') {
    ctx.strokeStyle = '#ffbf1c';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(2, -31 + Math.sin(clock * 4) * 2.5, 15, 4.6, -0.06, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fff5b8';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  } else if (hat === 'crown') {
    ctx.translate(-3, -19);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#ffc847';
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.lineTo(-13, -10);
    ctx.lineTo(-5, -3);
    ctx.lineTo(0, -14);
    ctx.lineTo(5, -3);
    ctx.lineTo(13, -10);
    ctx.lineTo(11, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f05c94';
    ctx.beginPath();
    ctx.arc(0, -2.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'sprout') {
    ctx.translate(-2, -18);
    ctx.strokeStyle = '#3b8c4c';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(2, -8, 0, -12);
    ctx.stroke();
    ctx.fillStyle = '#56ba66';
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, -12, 6, 3.2, -0.45, 0, Math.PI * 2);
    ctx.ellipse(6, -12, 6, 3.2, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'sunglasses') {
    ctx.fillStyle = '#241d2e';
    ctx.fillRect(-11, 0, 12, 8);
    ctx.fillRect(5, 0, 12, 8);
    ctx.fillRect(-12, 0, 30, 2.6);
  } else if (hat === 'headphones') {
    ctx.strokeStyle = '#9b8ee0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(2, 0, 22, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.fillStyle = '#ffb3d4';
    ctx.beginPath();
    ctx.ellipse(-18, 2, 5.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawCanvasDoro(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  opts: {
    tilt?: number;
    squashY?: number;
    expression?: 'normal' | 'happy' | 'flap' | 'dizzy';
    facing?: 1 | -1;
    withWings?: boolean;
    wingPhase?: number;
    hat?: HatId;
    clock?: number;
    alpha?: number;
    silhouette?: string;
  }
) {
  const {
    tilt = 0,
    squashY = 1,
    expression = 'normal',
    facing = 1,
    withWings = false,
    wingPhase = 0,
    hat = 'none',
    clock = 0,
    alpha = 1,
    silhouette,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const sxz = 1 / Math.sqrt(Math.max(0.65, squashY));
  ctx.scale(scale * facing * sxz, scale * squashY);

  if (silhouette) {
    ctx.fillStyle = silhouette;
    ctx.beginPath();
    ctx.ellipse(0, 2, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Rim aura glow behind Doro for razor-sharp figure-ground contrast on gothic backdrops!
  const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 38);
  aura.addColorStop(0, 'rgba(255, 210, 240, 0.36)');
  aura.addColorStop(1, 'rgba(255, 110, 175, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();

  if (withWings) {
    const flap = Math.sin(wingPhase) * 0.55;
    ctx.save();
    ctx.translate(-12, 4);
    ctx.rotate(-0.45 + flap);
    ctx.fillStyle = '#fff9fe';
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-9, 0, 12, 6.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2b1b2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(-10, 10, 19, 13, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // One cute chubby fluffy ball tail!
  ctx.beginPath();
  ctx.arc(-29, 2, 7.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rear flowing pink hair mantle
  ctx.fillStyle = '#f29cc9';
  ctx.beginPath();
  ctx.ellipse(2, 0, 25, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rose hair bun + swirl
  ctx.save();
  ctx.translate(8, -21);
  ctx.fillStyle = '#f4a2cf';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11.5, 9, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 5.2, 0.2, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Bow
  ctx.save();
  ctx.translate(18, -16);
  ctx.rotate(0.45);
  ctx.fillStyle = '#8b82dc';
  ctx.beginPath();
  ctx.ellipse(-5, 0, 5.5, 3.8, -0.2, 0, Math.PI * 2);
  ctx.ellipse(5, 0, 5.5, 3.8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Squished mochi head
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(3, 2, 22, 18.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(247, 162, 196, 0.9)';
  ctx.beginPath();
  ctx.ellipse(-9, 10, 6.5, 4.2, 0, 0, Math.PI * 2);
  ctx.ellipse(17, 10, 6.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawEye = (ex: number, ey: number) => {
    if (expression === 'dizzy') {
      ctx.strokeStyle = '#2b1b2e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey - 4);
      ctx.lineTo(ex + 4, ey + 4);
      ctx.moveTo(ex + 4, ey - 4);
      ctx.lineTo(ex - 4, ey + 4);
      ctx.stroke();
      return;
    }
    if (expression === 'happy') {
      ctx.strokeStyle = '#2b1b2e';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 5.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = '#6c5eb8';
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 5.8, expression === 'flap' ? 6.6 : 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.8, ey - 2.2, 2.1, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(-4, 4);
  drawEye(12, 4);

  ctx.strokeStyle = '#2b1b2e';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(2, 10, 2.8, 0, Math.PI);
  ctx.arc(7.6, 10, 2.8, 0, Math.PI);
  ctx.stroke();

  // Signature chunky sweeping bangs
  ctx.fillStyle = '#f4a6cf';
  ctx.strokeStyle = '#2b1b2e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-20, -2);
  ctx.quadraticCurveTo(-18, -21, 5, -18);
  ctx.quadraticCurveTo(22, -16, 26, 2);
  ctx.quadraticCurveTo(19, -2, 15, -7);
  ctx.quadraticCurveTo(10, -1, 4, -5);
  ctx.quadraticCurveTo(-2, -1, -7, -6);
  ctx.quadraticCurveTo(-14, 0, -20, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawCanvasHat(ctx, hat, clock);
  ctx.restore();
}

function drawRelicOrange(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 4.5 + x * 0.05) * 3);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
  g.addColorStop(0, 'rgba(255, 198, 72, 0.65)');
  g.addColorStop(1, 'rgba(255, 140, 32, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff9838';
  ctx.strokeStyle = '#211329';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffe0a6';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.28, r * 0.28, r * 0.18, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#52d68a';
  ctx.beginPath();
  ctx.ellipse(r * 0.22, -r * 0.92, r * 0.42, r * 0.22, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawRelicGift(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 5.5 + x * 0.08) * 0.14);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
  g.addColorStop(0, 'rgba(255, 232, 118, 0.72)');
  g.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e0285a';
  ctx.strokeStyle = '#211329';
  ctx.lineWidth = 2.5;
  ctx.fillRect(-15, -12, 30, 26);
  ctx.strokeRect(-15, -12, 30, 26);
  ctx.fillStyle = '#ffd24c';
  ctx.fillRect(-4, -12, 8, 26);
  ctx.fillRect(-15, -2, 30, 7);
  ctx.strokeRect(-4, -12, 8, 26);
  ctx.strokeRect(-15, -2, 30, 7);
  ctx.beginPath();
  ctx.ellipse(-6, -15, 6.5, 4, -0.35, 0, Math.PI * 2);
  ctx.ellipse(6, -15, 6.5, 4, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function MinigameModal({
  game,
  bestFlappy,
  bestCatch,
  equippedHat = 'none',
  rewardMult = 1,
  audio,
  onSelectGame,
  onFinishRun,
  onClose,
}: MinigameModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hudScore, setHudScore] = useState(0);
  const [hudOranges, setHudOranges] = useState(0);
  const [hudCombo, setHudCombo] = useState(0);
  const [hudStatus, setHudStatus] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [hudTime, setHudTime] = useState(30);
  const [hudFever, setHudFever] = useState(false);
  const [hudFeverPct, setHudFeverPct] = useState(0);
  const [rewarded, setRewarded] = useState(false);

  const flappyRef = useRef<FlappyState>(createFlappyState(520, 420));
  const catchRef = useRef<CatchState>(createCatchState(520, 420));
  const sparksRef = useRef<Spark[]>([]);
  const popupsRef = useRef<FloatPopup[]>([]);
  const afterImagesRef = useRef<AfterImage[]>([]);
  const scarfRef = useRef<Array<{ x: number; y: number }>>(
    Array.from({ length: 7 }, () => ({ x: 120, y: 200 }))
  );
  const hitstopRef = useRef(0);
  const embersRef = useRef<Ember[]>(
    Array.from({ length: 34 }, (_, i) => ({
      x: (i * 47) % 520,
      y: (i * 83) % 420,
      r: 1.5 + (i % 3) * 0.9,
      vx: -14 - (i % 4) * 6,
      vy: -22 - (i % 5) * 9,
      phase: i * 0.85,
      gold: i % 2 === 0,
    }))
  );

  const gameRef = useRef(game);
  const hatRef = useRef(equippedHat);
  const audioRef = useRef(audio);
  const onFinishRef = useRef(onFinishRun);
  const rewardedRef = useRef(false);

  gameRef.current = game;
  hatRef.current = equippedHat;
  audioRef.current = audio;
  onFinishRef.current = onFinishRun;

  const spawnPopup = useCallback((x: number, y: number, text: string, color = '#ffe066', scale = 1) => {
    popupsRef.current.push({ x, y, vy: -58, life: 0, maxLife: 0.85, text, color, scale });
  }, []);

  const spawnSparks = useCallback(
    (x: number, y: number, color: string, count = 7, kind: Spark['kind'] = 'circle') => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = kind === 'ember' ? 40 + Math.random() * 60 : kind === 'feather' ? 45 + Math.random() * 55 : 75 + Math.random() * 140;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * spd - (kind === 'feather' ? 50 : 0),
          vy: Math.sin(ang) * spd - (kind === 'ember' ? 55 : 25),
          life: 0,
          maxLife: kind === 'feather' ? 0.55 : 0.45 + Math.random() * 0.3,
          color,
          size: kind === 'circle' ? 4 + Math.random() * 4 : kind === 'star' ? 9 + Math.random() * 4 : 5 + Math.random() * 3,
          kind,
        });
      }
    },
    []
  );

  const resetGame = useCallback((target: MinigameId) => {
    sparksRef.current = [];
    popupsRef.current = [];
    afterImagesRef.current = [];
    hitstopRef.current = 0;
    rewardedRef.current = false;
    setRewarded(false);
    setHudScore(0);
    setHudOranges(0);
    setHudCombo(0);
    setHudStatus('ready');
    setHudTime(30);
    setHudFever(false);
    setHudFeverPct(0);
    if (target === 'flappy') {
      flappyRef.current = createFlappyState(520, 420);
      scarfRef.current = Array.from({ length: 7 }, () => ({ x: 130, y: 205 }));
    } else {
      catchRef.current = createCatchState(520, 420);
      scarfRef.current = Array.from({ length: 7 }, () => ({ x: 260, y: 342 }));
    }
  }, []);

  useEffect(() => {
    resetGame(game);
  }, [game, resetGame]);

  const handleAction = useCallback(() => {
    audioRef.current.unlock();
    if (gameRef.current === 'flappy') {
      const st = flappyRef.current;
      if (st.status === 'gameover') {
        resetGame('flappy');
        return;
      }
      if (st.status === 'ready') audioRef.current.speakDoro('happy');
      flappyRef.current = flapDoro(st);
      setHudStatus('playing');
      audioRef.current.playFlap();
      spawnSparks(st.doroX - 18, st.doroY + 8, '#ff77b7', 5, 'feather');
      afterImagesRef.current.push({
        x: st.doroX,
        y: st.doroY,
        tilt: st.doroTilt * 0.72,
        facing: 1,
        scale: 1.18,
        life: 0,
        maxLife: 0.28,
        tint: '#ff4f9e',
      });
    } else {
      const st = catchRef.current;
      if (st.status === 'ready') {
        catchRef.current = { ...st, status: 'playing' };
        setHudStatus('playing');
        audioRef.current.playStartChime();
        audioRef.current.speakDoro('excited');
      } else if (st.status === 'gameover') {
        resetGame('catch');
      }
    }
  }, [resetGame, spawnSparks]);

  useEffect(() => {
    const keysHeld = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (gameRef.current === 'flappy' && (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w')) {
        e.preventDefault();
        if (!e.repeat) handleAction();
      } else if (gameRef.current === 'catch') {
        keysHeld.add(e.key.toLowerCase());
        if (e.key === ' ' && catchRef.current.status !== 'playing') {
          e.preventDefault();
          handleAction();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.key.toLowerCase());
    };
    const moveTimer = window.setInterval(() => {
      if (gameRef.current !== 'catch' || catchRef.current.status !== 'playing') return;
      const move =
        (keysHeld.has('arrowright') || keysHeld.has('d') ? 1 : 0) -
        (keysHeld.has('arrowleft') || keysHeld.has('a') ? 1 : 0);
      if (move !== 0) {
        catchRef.current = {
          ...catchRef.current,
          targetX: Math.max(42, Math.min(478, catchRef.current.targetX + move * 18)),
        };
      }
    }, 16);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.clearInterval(moveTimer);
    };
  }, [handleAction, onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let prev = performance.now();
    let clock = 0;
    let ghostAcc = 0;

    const updateScarf = (anchorX: number, anchorY: number, windX: number, waveAmp: number) => {
      const pts = scarfRef.current;
      pts[0].x = anchorX;
      pts[0].y = anchorY;
      for (let i = 1; i < pts.length; i++) {
        const targetX = pts[i - 1].x + windX;
        const targetY = pts[i - 1].y + Math.sin(clock * 11 - i * 0.9) * waveAmp;
        pts[i].x += (targetX - pts[i].x) * 0.42;
        pts[i].y += (targetY - pts[i].y) * 0.42;
      }
    };

    const frame = (now: number) => {
      const rawDt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      clock += rawDt;

      if (hitstopRef.current > 0) {
        hitstopRef.current -= rawDt;
        rafId = requestAnimationFrame(frame);
        return;
      }
      const dt = rawDt;

      const W = 520;
      const H = 420;
      const curScore = gameRef.current === 'flappy' ? flappyRef.current.score : catchRef.current.score;
      const isFever = gameRef.current === 'catch' && catchRef.current.feverTimer > 0;
      // Smoothly transition across 3 Dead Cells biomes: Mossy Ramparts -> Clocktower Sanctum -> Astral Observatory!
      const biomePhase = Math.min(2, curScore / (gameRef.current === 'flappy' ? 6 : 20));
      const b1 = Math.min(1, biomePhase);
      const b2 = Math.max(0, Math.min(1, biomePhase - 1));

      const skyTop = isFever
        ? '#4c1d59'
        : lerpColor(lerpColor('#162a42', '#261442', b1), '#111b44', b2);
      const skyMid = isFever
        ? '#b53b76'
        : lerpColor(lerpColor('#2b5266', '#4c2666', b1), '#284a82', b2);
      const skyBot = isFever
        ? '#ffa86e'
        : lerpColor(lerpColor('#4f827c', '#82436b', b1), '#664a96', b2);

      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0.0, skyTop);
      sky.addColorStop(0.55, skyMid);
      sky.addColorStop(1.0, skyBot);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Astral Moon / Stained-Glass Rose Window behind architecture
      const moonX = 418;
      const moonY = 82;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 105);
      moonGlow.addColorStop(0, isFever ? 'rgba(255,220,120,0.85)' : b1 > 0.5 ? 'rgba(255,158,200,0.45)' : 'rgba(130,224,218,0.48)');
      moonGlow.addColorStop(1, 'rgba(20,10,40,0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 105, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isFever ? '#fff0a8' : '#e8f5ff';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
      ctx.fill();

      // Diagonal stained-glass light shafts cutting through gothic hall!
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const sx = 65 + i * 165;
        const shaft = ctx.createLinearGradient(sx, 0, sx + 95, H);
        shaft.addColorStop(0, isFever ? 'rgba(255,212,110,0.16)' : b1 > 0.5 ? 'rgba(255,120,185,0.12)' : 'rgba(110,232,216,0.11)');
        shaft.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shaft;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + 58, 0);
        ctx.lineTo(sx + 165, H);
        ctx.lineTo(sx + 85, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Distant stars & Clocktower rotating giant gears!
      ctx.fillStyle = 'rgba(255, 246, 210, 0.72)';
      for (let i = 0; i < 20; i++) {
        const sx = (i * 89 + 23) % W;
        const sy = 14 + ((i * 53) % 160);
        const tw = 0.5 + Math.sin(clock * 3.5 + i * 1.3) * 0.5;
        ctx.beginPath();
        ctx.arc(sx, sy, (1.1 + (i % 3) * 0.65) * tw, 0, Math.PI * 2);
        ctx.fill();
      }

      if (b1 > 0.15) {
        drawClockGear(ctx, 130, 150, 74, 12, clock * 0.25, `rgba(255, 198, 120, ${0.1 * b1})`);
        drawClockGear(ctx, 216, 208, 48, 9, -clock * 0.38, `rgba(255, 168, 198, ${0.1 * b1})`);
      }

      // Parallax Layer 1: Distant jagged mountain silhouette + gothic spires
      const scrollFar = clock * (gameRef.current === 'flappy' ? 16 : 5);
      ctx.fillStyle = lerpColor('#1d364a', '#2b1940', b1);
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = -1; i < 6; i++) {
        const px = i * 128 - ((scrollFar * 0.5) % 128);
        ctx.lineTo(px + 64, H - 195 - (i % 2) * 38);
        ctx.lineTo(px + 128, H - 110);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      const towerCol = lerpColor('#172c3c', '#26143a', b1);
      ctx.fillStyle = towerCol;
      for (let i = -1; i < 8; i++) {
        const bx = i * 96 - (scrollFar % 96);
        const bh = 135 + ((i * 37) % 80);
        ctx.fillRect(bx, H - bh, 68, bh);
        // Pointed gothic spire roof + turret crenellation
        ctx.beginPath();
        ctx.moveTo(bx - 4, H - bh);
        ctx.lineTo(bx + 34, H - bh - 46);
        ctx.lineTo(bx + 72, H - bh);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 200, 102, 0.72)';
        ctx.fillRect(bx + 31, H - bh + 20, 6, 18);
        ctx.fillStyle = towerCol;
      }

      // Parallax Layer 2: Curved stone rampart arches, mossy vines, hanging chains & banners
      const scrollMid = clock * (gameRef.current === 'flappy' ? 40 : 12);
      const archCol = lerpColor('#203847', '#351d47', b1);
      for (let i = -1; i < 6; i++) {
        const ax = i * 132 - (scrollMid % 132);
        ctx.fillStyle = archCol;
        ctx.fillRect(ax, 0, 18, H);
        // Curved gothic arch rib connecting pillars
        ctx.strokeStyle = archCol;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(ax + 75, 118, 58, Math.PI, Math.PI * 2);
        ctx.stroke();
        // Hanging iron chain
        ctx.strokeStyle = 'rgba(18, 14, 28, 0.65)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(ax + 112, 0);
        ctx.lineTo(ax + 112, 62 + (i % 2) * 28);
        ctx.stroke();
        ctx.setLineDash([]);
        // Draping mossy vine accent
        ctx.fillStyle = 'rgba(72, 181, 138, 0.32)';
        ctx.beginPath();
        ctx.ellipse(ax + 9, 138 + (i % 3) * 22, 7, 18, 0.15, 0, Math.PI * 2);
        ctx.fill();
        // Swaying royal crimson / teal banner
        const sway = Math.sin(clock * 2.4 + i) * 6;
        ctx.fillStyle = i % 2 === 0 ? '#9c224f' : '#2a6f75';
        ctx.beginPath();
        ctx.moveTo(ax + 54, 0);
        ctx.lineTo(ax + 80, 0);
        ctx.lineTo(ax + 80 + sway, 84);
        ctx.lineTo(ax + 67 + sway, 68);
        ctx.lineTo(ax + 54 + sway, 84);
        ctx.closePath();
        ctx.fill();
      }

      // Atmospheric glowing amber wall braziers
      drawBrazier(ctx, 88, 224, clock, 0.95);
      drawBrazier(ctx, 434, 212, clock + 1.4, 0.95);
      if (gameRef.current === 'catch') {
        drawBrazier(ctx, 260, 262, clock + 2.8, 0.78);
      }

      // Rising glowing embers & ghostly spores
      embersRef.current.forEach((em) => {
        em.x = (em.x + em.vx * dt + W) % W;
        em.y = (em.y + em.vy * dt + H) % H;
        const ex = em.x + Math.sin(clock * 2.8 + em.phase) * 6;
        ctx.fillStyle = em.gold ? 'rgba(255, 206, 98, 0.8)' : 'rgba(130, 240, 225, 0.72)';
        ctx.beginPath();
        ctx.arc(ex, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Update sparks, afterimages & popups
      const sparks = sparksRef.current;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += (sp.kind === 'ember' ? -30 : sp.kind === 'feather' ? 85 : 250) * dt;
        if (sp.life >= sp.maxLife) sparks.splice(i, 1);
      }
      const ghosts = afterImagesRef.current;
      for (let i = ghosts.length - 1; i >= 0; i--) {
        ghosts[i].life += dt;
        if (ghosts[i].life >= ghosts[i].maxLife) ghosts.splice(i, 1);
      }
      const popups = popupsRef.current;
      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.life += dt;
        pp.y += pp.vy * dt;
        pp.vy *= 0.94;
        if (pp.life >= pp.maxLife) popups.splice(i, 1);
      }

      ctx.save();

      // Render translucent Dead Cells dash afterimages
      for (const gh of ghosts) {
        const alpha = (1 - gh.life / gh.maxLife) * 0.36;
        drawCanvasDoro(ctx, gh.x, gh.y, gh.scale, {
          tilt: gh.tilt,
          facing: gh.facing,
          alpha,
          silhouette: gh.tint,
        });
      }

      if (gameRef.current === 'flappy') {
        const { next, events } = stepFlappyState(flappyRef.current, dt);
        flappyRef.current = next;

        updateScarf(next.doroX - 18, next.doroY + 4, -9.5, 4.5);

        if (next.status === 'playing') {
          ghostAcc += dt;
          if (ghostAcc > 0.14) {
            ghostAcc = 0;
            afterImagesRef.current.push({
              x: next.doroX - 4,
              y: next.doroY,
              tilt: next.doroTilt * 0.72,
              facing: 1,
              scale: 1.12,
              life: 0,
              maxLife: 0.22,
              tint: '#59ecff',
            });
          }
        }

        if (events.scored) {
          setHudScore(next.score);
          setHudCombo(next.combo);
          audioRef.current.playPipeScore(next.combo);
          spawnSparks(next.doroX + 18, next.doroY - 12, '#ffd666', 7, 'star');
          spawnPopup(next.doroX + 16, next.doroY - 30, next.combo >= 5 ? `+1 ★x${next.combo}` : '+1', '#ffe066', next.combo >= 5 ? 1.18 : 1);
          if (next.score % 5 === 0) audioRef.current.speakDoro('excited');
        }
        if (events.pickedOrange) {
          setHudOranges(next.oranges);
          audioRef.current.playOrangePickup(next.combo);
          spawnSparks(next.doroX + 10, next.doroY, '#ffaa44', 9, 'ember');
          spawnPopup(next.doroX + 10, next.doroY - 22, '+3c', '#ffcf66', 1.1);
        }
        if (events.crashed) {
          setHudStatus('gameover');
          hitstopRef.current = 0.06;
          audioRef.current.playCrashBonk();
          spawnSparks(next.doroX, next.doroY, '#ff5eb8', 16, 'star');
          spawnPopup(next.doroX, next.doroY - 30, 'BONK!', '#ff6e9c', 1.35);
          if (!rewardedRef.current) {
            rewardedRef.current = true;
            setRewarded(true);
            onFinishRef.current('flappy', next.score, next.oranges * 3);
          }
        }

        if (next.shake > 0) {
          ctx.translate((Math.random() - 0.5) * next.shake * 11, (Math.random() - 0.5) * next.shake * 11);
        }

        // Carved mossy gothic stone / brass-clockwork / candy-relic pillars!
        for (const p of next.pipes) {
          const topH = p.gapY - p.gapHeight / 2;
          const botY = p.gapY + p.gapHeight / 2;
          const botH = next.groundY - botY;

          const drawStonePillar = (x: number, y: number, w: number, h: number, capY: number) => {
            ctx.fillStyle = 'rgba(8, 6, 18, 0.42)';
            ctx.fillRect(x + 7, y, w, h);

            if (p.style === 'candy') {
              ctx.save();
              ctx.beginPath();
              ctx.rect(x, y, w, h);
              ctx.clip();
              ctx.fillStyle = '#3b1c2e';
              ctx.fillRect(x, y, w, h);
              ctx.fillStyle = '#e83b5a';
              for (let sy = y - 80; sy < y + h + 80; sy += 28) {
                ctx.beginPath();
                ctx.moveTo(x - 10, sy);
                ctx.lineTo(x + w + 10, sy + 24);
                ctx.lineTo(x + w + 10, sy + 36);
                ctx.lineTo(x - 10, sy + 12);
                ctx.closePath();
                ctx.fill();
              }
              ctx.restore();
            } else {
              const baseCol = p.style === 'milk' ? '#2c4154' : '#3a2d4c';
              const hiCol = p.style === 'milk' ? '#587f9e' : '#6c5887';
              ctx.fillStyle = baseCol;
              ctx.fillRect(x, y, w, h);
              // Left beveled rim catchlight
              ctx.fillStyle = hiCol;
              ctx.fillRect(x + 4, y, 10, h);
              // Carved masonry block lines
              ctx.strokeStyle = 'rgba(12, 8, 22, 0.55)';
              ctx.lineWidth = 2;
              for (let my = y + 26; my < y + h; my += 28) {
                ctx.beginPath();
                ctx.moveTo(x, my);
                ctx.lineTo(x + w, my);
                ctx.stroke();
              }
              // Glowing teal/amber rune core slit
              ctx.fillStyle = p.style === 'milk' ? 'rgba(102, 240, 255, 0.65)' : 'rgba(255, 200, 92, 0.65)';
              ctx.fillRect(x + w * 0.5 - 3, y + 18, 6, Math.max(0, h - 36));
            }

            ctx.strokeStyle = '#140e1f';
            ctx.lineWidth = 3;
            ctx.strokeRect(x, y, w, h);

            // Heavy carved cap + mossy/gold lip
            ctx.fillStyle = p.style === 'candy' ? '#d4a64a' : '#263640';
            ctx.fillRect(x - 6, capY, w + 12, 22);
            ctx.fillStyle = p.style === 'candy' ? '#ffe082' : p.style === 'milk' ? '#5fd4b0' : '#ff9f43';
            ctx.fillRect(x - 4, capY + 2, w + 8, 5);
            ctx.strokeRect(x - 6, capY, w + 12, 22);
          };

          drawStonePillar(p.x, -4, p.width, topH + 4, topH - 22);
          drawStonePillar(p.x, botY, p.width, botH + 4, botY);
        }

        for (const c of next.collectibles) {
          if (!c.collected) drawRelicOrange(ctx, c.x, c.y, c.radius, clock);
        }

        // Wet mossy cobblestone rampart floor
        ctx.fillStyle = '#25383c';
        ctx.fillRect(0, next.groundY, W, 12);
        ctx.fillStyle = '#1a202c';
        ctx.fillRect(0, next.groundY + 12, W, H - next.groundY - 12);
        ctx.fillStyle = '#48b58a';
        ctx.fillRect(0, next.groundY, W, 4);

        // Energy scarf + Flappy Doro!
        drawEnergyScarf(ctx, scarfRef.current, false);
        drawCanvasDoro(ctx, next.doroX, next.doroY, 1.16, {
          tilt: Math.max(-0.48, Math.min(0.62, next.doroTilt * 0.72)),
          squashY: 1 + next.flapSquash * 0.18,
          expression: next.status === 'gameover' ? 'dizzy' : next.flapSquash > 0.35 ? 'flap' : 'normal',
          withWings: true,
          wingPhase: next.status === 'playing' ? clock * 21 : clock * 8,
          hat: hatRef.current,
          clock,
        });
      } else {
        // -------------------------------------------------------------------
        // Doro Catch — Gothic Rampart Courtyard!
        // -------------------------------------------------------------------
        const { next, events } = stepCatchState(catchRef.current, dt);
        catchRef.current = next;

        updateScarf(
          next.doroX - next.doroFacing * 14,
          H - 74,
          -next.doroFacing * 9,
          isFever ? 5.5 : 3.2
        );

        setHudScore(next.score);
        setHudOranges(next.oranges);
        setHudCombo(next.combo);
        setHudTime(Math.ceil(next.timeLeft));
        setHudFever(next.feverTimer > 0);
        setHudFeverPct(next.feverTimer > 0 ? Math.min(100, (next.feverTimer / 5.5) * 100) : Math.min(100, (next.combo / 8) * 100));

        if (events.caughtGood) {
          audioRef.current.playOrangePickup(next.combo);
          spawnSparks(next.doroX, H - 80, '#ffd666', 7, 'star');
          spawnPopup(next.doroX, H - 118, next.combo >= 5 ? `COMBO x${next.combo}` : '+1', '#ffe066', next.combo >= 5 ? 1.14 : 0.96);
        }
        if (events.caughtGift) {
          hitstopRef.current = 0.035;
          audioRef.current.playJingle();
          audioRef.current.speakDoro('festive');
          spawnSparks(next.doroX, H - 84, '#ffd24c', 16, 'star');
          spawnPopup(next.doroX, H - 126, 'RELIC +5!', '#ffd24c', 1.35);
        }
        if (events.caughtBonk) {
          hitstopRef.current = 0.04;
          audioRef.current.playCrashBonk();
          spawnSparks(next.doroX, H - 80, '#ff4d7d', 12, 'ember');
          spawnPopup(next.doroX, H - 122, 'ZAP -2', '#ff6e9c', 1.24);
        }
        if (events.startedFever) {
          audioRef.current.playFeverFanfare();
          audioRef.current.speakDoro('excited');
          spawnPopup(next.doroX, H - 144, 'FEVER!', '#ff96dc', 1.44);
        }
        if (events.finished) {
          setHudStatus('gameover');
          audioRef.current.playLevelUp();
          if (!rewardedRef.current) {
            rewardedRef.current = true;
            setRewarded(true);
            onFinishRef.current('catch', next.score, next.oranges);
          }
        }

        if (next.shake > 0) {
          ctx.translate((Math.random() - 0.5) * next.shake * 11, (Math.random() - 0.5) * next.shake * 11);
        }

        // Wet cobblestone courtyard with torch/gold specular reflections!
        const floorY = H - 46;
        ctx.fillStyle = '#202836';
        ctx.fillRect(0, floorY, W, 46);
        ctx.fillStyle = isFever ? '#ffd24c' : '#52b895';
        ctx.fillRect(0, floorY, W, 4);
        for (let sx = 0; sx < W; sx += 36) {
          ctx.fillStyle = sx % 72 === 0 ? 'rgba(255, 196, 110, 0.14)' : 'rgba(130, 224, 215, 0.08)';
          ctx.fillRect(sx + 4, floorY + 8, 28, 12);
        }

        // Grounded drop shadows beneath falling relics
        for (const it of next.items) {
          const proximity = Math.max(0.15, Math.min(1, (it.y + 30) / floorY));
          ctx.fillStyle = `rgba(10, 6, 20, ${proximity * 0.45})`;
          ctx.beginPath();
          ctx.ellipse(it.x, floorY + 4, 18 * proximity, 4.5 * proximity, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const it of next.items) {
          if (it.kind === 'orange') {
            drawRelicOrange(ctx, it.x, it.y, it.radius, clock);
          } else if (it.kind === 'gift') {
            drawRelicGift(ctx, it.x, it.y, clock);
          } else if (it.kind === 'cake') {
            ctx.save();
            ctx.translate(it.x, it.y);
            ctx.fillStyle = '#ffd5e7';
            ctx.strokeStyle = '#211329';
            ctx.lineWidth = 2.5;
            ctx.fillRect(-14, -6, 28, 18);
            ctx.strokeRect(-14, -6, 28, 18);
            ctx.fillStyle = '#ff4d88';
            ctx.beginPath();
            ctx.arc(0, -10, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          } else if (it.kind === 'milk') {
            // Glowing cerulean alchemy flask!
            ctx.save();
            ctx.translate(it.x, it.y);
            const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
            g.addColorStop(0, 'rgba(102, 232, 255, 0.55)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e8f9ff';
            ctx.strokeStyle = '#1b1626';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 4, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#52d1ff';
            ctx.beginPath();
            ctx.arc(0, 5, 8.5, 0, Math.PI);
            ctx.fill();
            ctx.fillStyle = '#c49664';
            ctx.fillRect(-4, -12, 8, 6);
            ctx.strokeRect(-4, -12, 8, 6);
            ctx.restore();
          } else {
            // Storm Void Wraith hazard w/ flickering lightning arc!
            ctx.save();
            ctx.translate(it.x, it.y);
            const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
            g.addColorStop(0, 'rgba(180, 62, 255, 0.52)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, 28, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#381e52';
            ctx.strokeStyle = '#12081c';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(-8, 1, 11, 0, Math.PI * 2);
            ctx.arc(8, 1, 11, 0, Math.PI * 2);
            ctx.arc(0, -5, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ff4d7d';
            ctx.fillRect(-7, -4, 5, 3);
            ctx.fillRect(2, -4, 5, 3);
            if (Math.sin(clock * 30 + it.id) > -0.25) {
              ctx.fillStyle = '#ffe45e';
              ctx.beginPath();
              ctx.moveTo(2, 8);
              ctx.lineTo(-5, 18);
              ctx.lineTo(0, 18);
              ctx.lineTo(-3, 27);
              ctx.lineTo(6, 15);
              ctx.lineTo(1, 15);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }
        }

        const drawShadow = (sx: number, w: number) => {
          ctx.fillStyle = 'rgba(8, 4, 18, 0.52)';
          ctx.beginPath();
          ctx.ellipse(sx, floorY + 4, w, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
        };

        if (isFever) {
          [-64, 64].forEach((offset) => {
            drawShadow(next.doroX + offset, 20);
            drawCanvasDoro(ctx, next.doroX + offset, H - 72 + Math.abs(Math.sin(clock * 14)) * -10, 0.62, {
              expression: 'happy',
              facing: next.doroFacing,
              hat: hatRef.current,
              clock,
            });
          });
        }

        drawEnergyScarf(ctx, scarfRef.current, isFever);
        drawShadow(next.doroX, 34);
        drawCanvasDoro(ctx, next.doroX, H - 78 - Math.abs(Math.sin(clock * 10)) * 4, 1.05, {
          expression: next.shake > 0.2 ? 'dizzy' : isFever ? 'happy' : 'normal',
          facing: next.doroFacing,
          squashY: 1 + (isFever ? Math.sin(clock * 18) * 0.08 : 0),
          hat: hatRef.current,
          clock,
        });
      }

      // Draw sparks (stars, feathers, glowing embers)
      for (const sp of sparks) {
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sp.x, sp.y);
        ctx.fillStyle = sp.color;
        if (sp.kind === 'star') {
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
            const r = sp.size * (0.7 + alpha * 0.5);
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            ctx.lineTo(Math.cos(a + Math.PI / 5) * r * 0.45, Math.sin(a + Math.PI / 5) * r * 0.45);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, sp.size * (sp.kind === 'feather' ? 1.5 : 1) * alpha, sp.size * (sp.kind === 'feather' ? 0.55 : 1) * alpha, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Floating high-contrast combat/reward popups
      for (const pp of popups) {
        const alpha = 1 - pp.life / pp.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.min(1, alpha * 1.4);
        ctx.translate(pp.x, pp.y);
        ctx.scale(pp.scale, pp.scale);
        ctx.font = '900 17px "Fredoka", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#140c1f';
        ctx.lineWidth = 4.5;
        ctx.lineJoin = 'round';
        ctx.strokeText(pp.text, 0, 0);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, 0, 0);
        ctx.restore();
      }

      // Subtle atmospheric edge vignette framing the Dead Cells hall!
      const vig = ctx.createRadialGradient(W / 2, H / 2, 175, W / 2, H / 2, 340);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(10, 6, 22, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [spawnPopup, spawnSparks]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameRef.current !== 'catch' || catchRef.current.status !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    catchRef.current = { ...catchRef.current, targetX: ((e.clientX - rect.left) / rect.width) * 520 };
  };

  const best = game === 'flappy' ? bestFlappy : bestCatch;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#180f24]/65 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Doro Minigames"
    >
      <div className="doro-card flex w-full max-w-[560px] flex-col gap-3 rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="tab-flappy"
              onClick={() => {
                audio.playUiPop(1.05);
                onSelectGame('flappy');
              }}
              className={`doro-btn font-display rounded-xl border-2 border-[#2b1b2e] px-3.5 py-1.5 text-sm font-bold cursor-pointer ${
                game === 'flappy' ? 'bg-[#f7b3d6] shadow-[0_3px_0_#2b1b2e]' : 'bg-white'
              }`}
            >
              Flappy Doro
            </button>
            <button
              type="button"
              data-testid="tab-catch"
              onClick={() => {
                audio.playUiPop(1.15);
                onSelectGame('catch');
              }}
              className={`doro-btn font-display rounded-xl border-2 border-[#2b1b2e] px-3.5 py-1.5 text-sm font-bold cursor-pointer ${
                game === 'catch' ? 'bg-[#d8d0ff] shadow-[0_3px_0_#2b1b2e]' : 'bg-white'
              }`}
            >
              Doro Catch
            </button>
          </div>
          <div className="flex items-center gap-2">
            {rewardMult > 1.01 && (
              <span className="rounded-lg border border-[#2b1b2e]/25 bg-[#ffe999] px-2 py-0.5 text-[11px] font-extrabold text-[#2b1b2e] tabular-nums">
                {rewardMult.toFixed(2)}x RPG
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close minigame"
              className="doro-btn flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#2b1b2e] bg-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 rounded-xl border-2 border-[#2b1b2e]/15 bg-[#faf1f6] px-3.5 py-1.5 text-xs font-extrabold text-[#2b1b2e] tabular-nums">
          <div className="flex items-center justify-between">
            <span>Score: {hudScore}</span>
            <span>Relics: {hudOranges}</span>
            {hudCombo > 1 && <span className="text-[#c44583]">x{hudCombo}</span>}
            {game === 'catch' && (
              <span className={hudFever ? 'text-[#d94885]' : ''}>
                {hudFever ? 'FEVER!' : `${hudTime}s`}
              </span>
            )}
            <span className="flex items-center gap-1 text-[#6e5478]">
              <Trophy className="h-3.5 w-3.5 text-[#d99b1e]" />
              {best}
            </span>
          </div>
          {game === 'catch' && (
            <div className="h-2 w-full overflow-hidden rounded-full border border-[#2b1b2e]/30 bg-white">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${hudFeverPct}%`,
                  background: hudFever
                    ? 'linear-gradient(90deg,#ff6eb4,#ffd24c,#9b8ee0)'
                    : 'linear-gradient(90deg,#f7b3d6,#ffaa5c)',
                }}
              />
            </div>
          )}
        </div>

        <div className="relative overflow-hidden rounded-2xl border-[2.5px] border-[#2b1b2e] bg-[#0e1a2b]">
          <canvas
            ref={canvasRef}
            width={520}
            height={420}
            onPointerDown={handleAction}
            onPointerMove={handlePointerMove}
            data-testid="minigame-canvas"
            className="block h-auto w-full touch-none select-none cursor-pointer"
          />

          {hudStatus === 'ready' && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-14 bg-[#0b0714]/25">
              <div className="doro-card rounded-2xl px-5 py-3 text-center">
                <p className="font-display text-2xl font-bold text-[#2b1b2e]">
                  {game === 'flappy' ? 'Flappy Doro' : 'Doro Catch!'}
                </p>
                <p className="mt-1 text-xs font-bold text-[#6e5478]">
                  {game === 'flappy'
                    ? 'Tap, Click, or press Space to soar through the Ramparts!'
                    : 'Click to start · Catch oranges & relics (+5), dodge storm wraiths!'}
                </p>
              </div>
            </div>
          )}

          {hudStatus === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b0714]/45 p-4">
              <div className="doro-card flex flex-col items-center gap-2 rounded-2xl px-6 py-4 text-center">
                <p className="font-display text-2xl font-bold text-[#2b1b2e]">
                  {game === 'flappy' ? 'Bonk!' : 'Run Complete!'}
                </p>
                <p className="text-sm font-extrabold text-[#6e5478] tabular-nums">
                  Score {hudScore} · Relics {hudOranges}
                </p>
                {rewarded && (
                  <p className="rounded-lg bg-[#fff0f7] px-2.5 py-1 text-xs font-extrabold text-[#c44583]">
                    RPG rewards sent to Doro!
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => resetGame(game)}
                  className="doro-btn font-display mt-1 flex items-center gap-1.5 rounded-xl border-2 border-[#2b1b2e] bg-[#f7b3d6] px-5 py-2 text-sm font-bold text-[#2b1b2e] shadow-[0_3px_0_#2b1b2e] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
