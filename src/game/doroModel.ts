import * as THREE from 'three';
import {
  BOW_COLORS,
  type BowColorId,
  type DoroPose,
  type DoroReaction,
  type HatId,
  type PetMood,
  type TouchZone,
} from './petLogic';
import {
  createBlushTexture,
  createDoroEyeTexture,
  createDoroPlushTextures,
  createHairRibbonTextures,
  createRoseBunTexture,
  createSoftToonRamp,
} from './textures';

const INK_COLOR = 0x2b1b2e;

/**
 * Damped harmonic spring for juicy secondary motion, squash-stretch, hair lag & bow flutter!
 */
class Spring {
  public value: number;
  public velocity = 0;

  constructor(initial = 0) {
    this.value = initial;
  }

  public step(target: number, stiffness: number, damping: number, dt: number): number {
    if (dt <= 0) return this.value;
    const clampedDt = Math.min(dt, 0.04);
    const force = (target - this.value) * stiffness;
    this.velocity += (force - this.velocity * damping) * clampedDt;
    this.value += this.velocity * clampedDt;
    return this.value;
  }

  public impulse(dv: number): void {
    this.velocity += dv;
  }
}

/**
 * Clean uniform-thickness anime inverted-hull outline shader.
 */
function makeUniformOutlineMaterial(thickness: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(INK_COLOR) },
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      void main() {
        vec3 n = normalize(normal);
        vec3 extruded = position + n * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
}

function addOutlinedMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  outlineThickness = 0.013,
  outlineCache?: Map<number, THREE.ShaderMaterial>,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  if (outlineThickness > 0) {
    let oMat = outlineCache?.get(outlineThickness);
    if (!oMat) {
      oMat = makeUniformOutlineMaterial(outlineThickness);
      outlineCache?.set(outlineThickness, oMat);
    }
    const outline = new THREE.Mesh(geometry, oMat);
    outline.castShadow = false;
    outline.receiveShadow = false;
    mesh.add(outline);
  }
  parent.add(mesh);
  return mesh;
}

/**
 * Builds a sleek, flattened, tapered 3D anime hair ribbon geometry along a spline curve.
 * Outward-facing winding verified: (b-a) x (d-a) = tan x dTheta = outward normal!
 */
function createHairRibbonGeometry(
  curvePoints: THREE.Vector3[],
  widthProfile: (t: number) => number,
  thicknessProfile: (t: number) => number,
  headCenter: THREE.Vector3,
  lengthSegs = 20,
  ringSegs = 12
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(curvePoints);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const out = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= lengthSegs; i++) {
    const t = i / lengthSegs;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan).normalize();

    out.subVectors(pt, headCenter).normalize();
    side.crossVectors(tan, out);
    if (side.lengthSq() < 1e-4) {
      side.set(1, 0, 0);
    } else {
      side.normalize();
    }
    out.crossVectors(side, tan).normalize();

    const halfW = widthProfile(t);
    const halfD = thicknessProfile(t);

    for (let j = 0; j <= ringSegs; j++) {
      const s = j / ringSegs;
      const angle = s * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const localSide = cosA * halfW;
      const ridge = sinA > 0 ? Math.pow(sinA, 0.7) * halfD * 1.18 : sinA * halfD * 0.48;
      const hugOffset = -cosA * cosA * halfD * 0.24;

      positions.push(
        pt.x + side.x * localSide + out.x * (ridge + hugOffset),
        pt.y + side.y * localSide + out.y * (ridge + hugOffset),
        pt.z + side.z * localSide + out.z * (ridge + hugOffset)
      );
      uvs.push(Math.abs(cosA * 0.5 + 0.5), t);
    }
  }

  const stride = ringSegs + 1;
  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single sculpted cupped rose petal for Doro's signature Dorothy rose bun.
 */
function createRosePetalGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.22, 0.05, 0.28, 0.24, 0.16, 0.35);
  shape.bezierCurveTo(0.08, 0.41, -0.08, 0.41, -0.16, 0.35);
  shape.bezierCurveTo(-0.28, 0.24, -0.22, 0.05, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 10,
  });
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const cup = x * x * 1.4 + y * y * 0.42;
    const lipCurl = Math.max(0, y - 0.25) * 0.34;
    pos.setZ(i, z - cup + lipCurl);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculpted pinched ribbon bow loop.
 */
function createBowLoopGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.025);
  shape.bezierCurveTo(0.09, 0.03, 0.24, 0.16, 0.32, 0.09);
  shape.bezierCurveTo(0.38, 0.02, 0.38, -0.11, 0.29, -0.14);
  shape.bezierCurveTo(0.19, -0.17, 0.08, -0.08, 0, -0.025);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setZ(i, z - Math.abs(x) * 0.16);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a notched V-cut ribbon tail.
 */
function createRibbonTailGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.048, 0.16);
  shape.lineTo(0.048, 0.16);
  shape.lineTo(0.074, -0.16);
  shape.lineTo(0.0, -0.082);
  shape.lineTo(-0.074, -0.16);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  geo.translate(0, -0.12, -0.012);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Iconic squished wide-cheek mochi potato head matching the real Nikke Doro silhouette!
 * Flatter soft brow + extra plump low cheeks + deep soft chin tucked seamlessly into chest.
 */
function deformMochiHeadPoint(x: number, y: number, z: number, target: THREE.Vector3): THREE.Vector3 {
  const normY = y / 0.84;
  // Plump cheeks sit slightly lower and wider than generic sphere heads
  const cheekPuff = Math.exp(-Math.pow((normY + 0.28) / 0.42, 2));
  const browFlatten = normY > 0.45 ? (normY - 0.45) * 0.14 : 0;
  const dx = x * (1.1 + cheekPuff * 0.16);
  const dy = y * (0.86 - browFlatten);
  const dz = z > 0 ? z * (0.9 + cheekPuff * 0.06) : z * 0.88;
  return target.set(dx, dy, dz);
}

function createMochiHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.84, 38, 30);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    deformMochiHeadPoint(pos.getX(i), pos.getY(i), pos.getZ(i), tmp);
    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a curved face decal patch sampled directly on the sculpted mochi head surface
 * plus outward clearance along the surface normal (zero clipping from any angle!).
 */
function createMochiPatchGeometry(
  yawCenter: number,
  pitchCenter: number,
  halfWidthAngle: number,
  halfHeightAngle: number,
  clearance = 0.026,
  segs = 12
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1, 1, segs, segs);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2;
    const v = pos.getY(i) * 2;
    const yaw = yawCenter + u * halfWidthAngle;
    const pitch = pitchCenter + v * halfHeightAngle;

    const sx = Math.sin(yaw) * Math.cos(pitch) * 0.84;
    const sy = Math.sin(pitch) * 0.84;
    const sz = Math.cos(yaw) * Math.cos(pitch) * 0.84;

    deformMochiHeadPoint(sx, sy, sz, p);
    n.copy(p).normalize();
    p.addScaledVector(n, clearance);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export interface DoroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  frontRightPaw: THREE.Group;
  frontLeftPaw: THREE.Group;
  backRightPaw: THREE.Group;
  backLeftPaw: THREE.Group;
  bowGroup: THREE.Group;
  mouthAnchor: THREE.Object3D;
  bubbleAnchor: THREE.Object3D;
  interactables: THREE.Mesh[];
  setBowColor: (id: BowColorId) => void;
  setHat: (id: HatId) => void;
  triggerReaction: (reaction: DoroReaction, duration?: number) => void;
  update: (params: {
    dt: number;
    elapsed: number;
    pose: DoroPose;
    mood: PetMood;
    mouthOpen: number;
    lookTargetX: number;
    lookTargetY: number;
  }) => void;
  dispose: () => void;
}

/**
 * High-depth sculpted 3D Doro (Goddess of Victory: Nikke meme) character model
 * with damped spring secondary motion, anticipation/follow-through, squash-and-stretch,
 * expressive idle personality cycles, and unmistakable chunky pink Doro bangs + rose bun!
 */
export function createDoroModel(): DoroRig {
  const root = new THREE.Group();
  root.name = 'doro_root';

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'doro_body_pivot';
  root.add(bodyPivot);

  const outlineCache = new Map<number, THREE.ShaderMaterial>();
  const toonRamp = createSoftToonRamp();
  const plushTex = createDoroPlushTextures();
  const hairTexSet = createHairRibbonTextures();
  const roseBunTex = createRoseBunTexture();
  const blushTex = createBlushTexture();

  const eyeTextures = {
    normal: createDoroEyeTexture('normal'),
    happy: createDoroEyeTexture('happy'),
    blink: createDoroEyeTexture('blink'),
    sleep: createDoroEyeTexture('sleep'),
    surprised: createDoroEyeTexture('surprised'),
    heart: createDoroEyeTexture('heart'),
    dizzy: createDoroEyeTexture('dizzy'),
  };

  // Pure snowy marshmallow plush with HD velvet fiber texture & soft bump feel!
  const bodyMat = new THREE.MeshToonMaterial({
    map: plushTex.map,
    bumpMap: plushTex.bumpMap,
    bumpScale: 0.008,
    color: 0xffffff,
    emissive: 0x5c5766,
    emissiveIntensity: 0.48,
    gradientMap: toonRamp,
  });

  const pawPadMat = new THREE.MeshToonMaterial({
    color: 0xf7b2cb,
    gradientMap: toonRamp,
  });

  const hairMat = new THREE.MeshToonMaterial({
    map: hairTexSet.map,
    bumpMap: hairTexSet.bumpMap,
    bumpScale: 0.012,
    color: 0xffffff,
    emissive: 0x26121f,
    emissiveIntensity: 0.16,
    gradientMap: toonRamp,
  });

  const roseBunMat = new THREE.MeshToonMaterial({
    map: roseBunTex,
    color: 0xffffff,
    emissive: 0x24111d,
    emissiveIntensity: 0.15,
    gradientMap: toonRamp,
  });

  const bowMat = new THREE.MeshToonMaterial({
    color: 0x8d85de,
    bumpMap: plushTex.bumpMap,
    bumpScale: 0.007,
    emissive: 0x1a153a,
    emissiveIntensity: 0.2,
    gradientMap: toonRamp,
  });

  const inkMat = new THREE.MeshBasicMaterial({ color: INK_COLOR });
  const mouthInnerMat = new THREE.MeshBasicMaterial({ color: 0x5e1f3a });
  const tongueMat = new THREE.MeshBasicMaterial({ color: 0xf484a5 });

  // -------------------------------------------------------------------------
  // 1. Plumper Marshmallow Bean Loaf Body (iconic chubby rump + soft chest!)
  // -------------------------------------------------------------------------
  const bodyProfile = [
    new THREE.Vector2(0.0, -0.98),
    new THREE.Vector2(0.36, -0.94),
    new THREE.Vector2(0.64, -0.74),
    new THREE.Vector2(0.76, -0.34),
    new THREE.Vector2(0.74, 0.1),
    new THREE.Vector2(0.66, 0.48),
    new THREE.Vector2(0.5, 0.78),
    new THREE.Vector2(0.3, 0.94),
    new THREE.Vector2(0.0, 0.98),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyProfile, 34);
  bodyGeo.scale(1.06, 1.0, 1.02);
  const bodyMesh = addOutlinedMesh(bodyPivot, bodyGeo, bodyMat, 0.015, outlineCache);
  bodyMesh.position.set(0, 0.56, -0.2);
  bodyMesh.rotation.x = Math.PI * 0.46;

  // Seamless chest blend under chibi chin (eliminates neck gap!)
  const chestGeo = new THREE.SphereGeometry(0.58, 22, 18);
  chestGeo.scale(1.1, 0.9, 0.98);
  const chest = addOutlinedMesh(bodyPivot, chestGeo, bodyMat, 0.014, outlineCache);
  chest.position.set(0, 0.56, 0.34);

  // -------------------------------------------------------------------------
  // 2. Stubby Tapered Paws (with soft pink paw pads!)
  // -------------------------------------------------------------------------
  const makePaw = (name: string, length = 0.48, radius = 0.2): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;
    const pawProfile = [
      new THREE.Vector2(0.0, -length * 0.92),
      new THREE.Vector2(radius * 0.74, -length * 0.88),
      new THREE.Vector2(radius * 0.96, -length * 0.68),
      new THREE.Vector2(radius * 0.88, -length * 0.24),
      new THREE.Vector2(radius * 1.06, 0.02),
      new THREE.Vector2(radius * 0.82, 0.14),
      new THREE.Vector2(0.0, 0.16),
    ];
    const geo = new THREE.LatheGeometry(pawProfile, 18);
    addOutlinedMesh(g, geo, bodyMat, 0.014, outlineCache);

    const padGeo = new THREE.SphereGeometry(radius * 0.46, 12, 10);
    padGeo.scale(1.0, 0.34, 0.92);
    const pad = new THREE.Mesh(padGeo, pawPadMat);
    pad.position.set(0, -length * 0.9, radius * 0.14);
    g.add(pad);
    return g;
  };

  const frontRightPaw = makePaw('front_right_paw', 0.54, 0.215);
  frontRightPaw.position.set(-0.39, 0.54, 0.52);
  bodyPivot.add(frontRightPaw);

  const frontLeftPaw = makePaw('front_left_paw', 0.54, 0.215);
  frontLeftPaw.position.set(0.39, 0.54, 0.52);
  bodyPivot.add(frontLeftPaw);

  const backRightPaw = makePaw('back_right_paw', 0.48, 0.23);
  backRightPaw.position.set(-0.48, 0.46, -0.78);
  bodyPivot.add(backRightPaw);

  const backLeftPaw = makePaw('back_left_paw', 0.48, 0.23);
  backLeftPaw.position.set(0.48, 0.46, -0.78);
  bodyPivot.add(backLeftPaw);

  // -------------------------------------------------------------------------
  // 3. Adorable Fluffy Marshmallow Pom-Pom Tail (ONE cute chubby fluffy ball!)
  // -------------------------------------------------------------------------
  const tailPivot = new THREE.Group();
  tailPivot.name = 'doro_pompom_tail';
  tailPivot.position.set(0, 0.68, -1.1);
  bodyPivot.add(tailPivot);

  // A single cute chubby fluffy ball! Perfectly proportioned marshmallow pom-pom
  const pomBallGeo = new THREE.SphereGeometry(0.275, 28, 22);
  pomBallGeo.scale(1.08, 1.05, 1.0);
  addOutlinedMesh(tailPivot, pomBallGeo, bodyMat, 0.014, outlineCache);

  // -------------------------------------------------------------------------
  // 4. Sculpted Wide-Cheek Mochi Head (low, snug, unmistakably Doro!)
  // -------------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.name = 'doro_head_pivot';
  headPivot.position.set(0, 0.96, 0.6);
  bodyPivot.add(headPivot);

  const bubbleAnchor = new THREE.Object3D();
  bubbleAnchor.position.set(0, 1.54, 0.08);
  headPivot.add(bubbleAnchor);

  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.position.set(0, -0.14, 0.85);
  headPivot.add(mouthAnchor);

  const headGeo = createMochiHeadGeometry();
  addOutlinedMesh(headPivot, headGeo, bodyMat, 0.015, outlineCache);

  // -------------------------------------------------------------------------
  // 5. Iconic Doro Face Proportions:
  //    Slightly lower tilted violet eyes, HUGE soft rosy cheek blush, compact HIGH `:3` mouth!
  // -------------------------------------------------------------------------
  const leftEyeMat = new THREE.MeshBasicMaterial({
    map: eyeTextures.normal,
    transparent: true,
    depthWrite: false,
  });
  const rightEyeMat = new THREE.MeshBasicMaterial({
    map: eyeTextures.normal,
    transparent: true,
    depthWrite: false,
  });

  // Slightly fuller, closer, rounder iconic Nikke Doro eyes!
  const leftEyeGeo = createMochiPatchGeometry(0.3, -0.065, 0.255, 0.285, 0.03);
  const rightEyeGeo = createMochiPatchGeometry(-0.3, -0.065, 0.255, 0.285, 0.03);

  const leftEye = new THREE.Mesh(leftEyeGeo, leftEyeMat);
  leftEye.renderOrder = 3;
  headPivot.add(leftEye);

  const rightEye = new THREE.Mesh(rightEyeGeo, rightEyeMat);
  rightEye.renderOrder = 3;
  headPivot.add(rightEye);

  // HUGE soft rosy blush cushions wrapping the lower plump cheeks!
  const blushMat = new THREE.MeshBasicMaterial({
    map: blushTex,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  });
  const leftBlushGeo = createMochiPatchGeometry(0.53, -0.35, 0.38, 0.3, 0.025);
  const rightBlushGeo = createMochiPatchGeometry(-0.53, -0.35, 0.38, 0.3, 0.025);

  const leftBlush = new THREE.Mesh(leftBlushGeo, blushMat);
  leftBlush.renderOrder = 2;
  headPivot.add(leftBlush);

  const rightBlush = new THREE.Mesh(rightBlushGeo, blushMat);
  rightBlush.renderOrder = 2;
  headPivot.add(rightBlush);

  // Compact dainty `:3` cat mouth nestled HIGH right between the lower eyes!
  const wSmileGroup = new THREE.Group();
  wSmileGroup.position.set(0, -0.175, 0.822);
  headPivot.add(wSmileGroup);

  const leftWCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.024, 0.012),
    new THREE.Vector3(0.045, -0.036, 0.008),
    new THREE.Vector3(0.095, 0.004, -0.008),
  ]);
  const rightWCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.024, 0.012),
    new THREE.Vector3(-0.045, -0.036, 0.008),
    new THREE.Vector3(-0.095, 0.004, -0.008),
  ]);
  wSmileGroup.add(new THREE.Mesh(new THREE.TubeGeometry(leftWCurve, 12, 0.018, 8, false), inkMat));
  wSmileGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rightWCurve, 12, 0.018, 8, false), inkMat));

  // Animated Open Speaking/Eating Mouth
  const openMouthGroup = new THREE.Group();
  openMouthGroup.position.set(0, -0.19, 0.825);
  openMouthGroup.visible = false;
  headPivot.add(openMouthGroup);

  const mouthRing = new THREE.Mesh(new THREE.CircleGeometry(0.135, 18), inkMat);
  mouthRing.scale.set(1.06, 0.9, 1);
  openMouthGroup.add(mouthRing);

  const mouthFill = new THREE.Mesh(new THREE.CircleGeometry(0.104, 18), mouthInnerMat);
  mouthFill.position.z = 0.005;
  mouthFill.scale.set(1.06, 0.9, 1);
  openMouthGroup.add(mouthFill);

  const tongue = new THREE.Mesh(new THREE.CircleGeometry(0.072, 16), tongueMat);
  tongue.position.set(0, -0.04, 0.01);
  tongue.scale.set(1.15, 0.65, 1);
  openMouthGroup.add(tongue);

  // -------------------------------------------------------------------------
  // 6. Sculpted Chunky Overlapping Nikke Doro Hair Shell (with spring pivot!)
  // -------------------------------------------------------------------------
  const hairGroup = new THREE.Group();
  hairGroup.name = 'doro_hair';
  headPivot.add(hairGroup);

  const headCenter = new THREE.Vector3(0, 0.02, -0.05);

  // Smooth crown/rear hair skull cap tucked cleanly behind bangs & rose bun
  const capGeo = new THREE.SphereGeometry(0.87, 32, 24);
  capGeo.scale(1.12, 0.88, 0.98);
  const cap = addOutlinedMesh(hairGroup, capGeo, hairMat, 0.011, outlineCache);
  cap.position.set(0, 0.13, -0.3);

  // Full rear Dorothy bob mantle for rich 360° silhouette
  const mantleGeo = new THREE.SphereGeometry(0.88, 28, 22);
  mantleGeo.scale(1.16, 0.94, 0.8);
  const mantle = addOutlinedMesh(hairGroup, mantleGeo, hairMat, 0.011, outlineCache);
  mantle.position.set(0, -0.08, -0.38);

  const addRibbon = (
    pts: THREE.Vector3[],
    wPeak: number,
    dPeak: number,
    wRoot = 0.18
  ) => {
    const geo = createHairRibbonGeometry(
      pts,
      (t) =>
        t < 0.3
          ? THREE.MathUtils.lerp(wRoot, wPeak, t / 0.3)
          : THREE.MathUtils.lerp(wPeak, 0.02, Math.pow((t - 0.3) / 0.7, 1.2)),
      (t) =>
        t < 0.38
          ? THREE.MathUtils.lerp(dPeak * 0.78, dPeak, t / 0.38)
          : THREE.MathUtils.lerp(dPeak, 0.015, (t - 0.38) / 0.62),
      headCenter
    );
    addOutlinedMesh(hairGroup, geo, hairMat, 0.011, outlineCache);
  };

  // Signature thick diagonal sweeping Doro forehead swoosh!
  addRibbon(
    [
      new THREE.Vector3(-0.46, 0.8, 0.06),
      new THREE.Vector3(0.06, 0.77, 0.46),
      new THREE.Vector3(0.56, 0.56, 0.64),
      new THREE.Vector3(0.88, 0.1, 0.5),
      new THREE.Vector3(0.86, -0.38, 0.42),
      new THREE.Vector3(0.62, -0.64, 0.42),
    ],
    0.31,
    0.15,
    0.24
  );

  // Chunky overlapping center-left Doro fringe mass
  addRibbon(
    [
      new THREE.Vector3(-0.26, 0.8, 0.24),
      new THREE.Vector3(-0.18, 0.56, 0.68),
      new THREE.Vector3(-0.12, 0.28, 0.78),
      new THREE.Vector3(-0.2, 0.14, 0.75),
    ],
    0.24,
    0.115,
    0.2
  );

  // Chunky overlapping center-right Doro fringe mass
  addRibbon(
    [
      new THREE.Vector3(0.04, 0.8, 0.28),
      new THREE.Vector3(0.18, 0.56, 0.69),
      new THREE.Vector3(0.24, 0.28, 0.77),
      new THREE.Vector3(0.14, 0.13, 0.75),
    ],
    0.23,
    0.112,
    0.19
  );

  // Tight filler lock uniting the bangs into one cohesive anime fringe!
  addRibbon(
    [
      new THREE.Vector3(-0.08, 0.8, 0.3),
      new THREE.Vector3(0.02, 0.54, 0.74),
      new THREE.Vector3(0.06, 0.3, 0.8),
    ],
    0.19,
    0.105,
    0.16
  );

  // Wide temple-covering left brow lock
  addRibbon(
    [
      new THREE.Vector3(-0.48, 0.76, 0.18),
      new THREE.Vector3(-0.52, 0.48, 0.64),
      new THREE.Vector3(-0.44, 0.24, 0.72),
      new THREE.Vector3(-0.52, 0.1, 0.66),
    ],
    0.24,
    0.115,
    0.2
  );

  // Close-hugging left cheek panel curling neatly inward along Doro's jawline!
  addRibbon(
    [
      new THREE.Vector3(-0.62, 0.62, 0.08),
      new THREE.Vector3(-0.96, 0.16, 0.28),
      new THREE.Vector3(-0.96, -0.28, 0.36),
      new THREE.Vector3(-0.74, -0.54, 0.44),
      new THREE.Vector3(-0.46, -0.58, 0.48),
    ],
    0.34,
    0.15,
    0.25
  );

  // Close-hugging right cheek panel curling neatly inward!
  addRibbon(
    [
      new THREE.Vector3(0.62, 0.62, 0.08),
      new THREE.Vector3(0.96, 0.16, 0.26),
      new THREE.Vector3(0.96, -0.28, 0.34),
      new THREE.Vector3(0.76, -0.54, 0.42),
      new THREE.Vector3(0.52, -0.58, 0.46),
    ],
    0.32,
    0.145,
    0.24
  );

  // Back-side flowing hair lock flares for rich 360° orbit depth
  [-0.95, -0.48, 0.0, 0.48, 0.95].forEach((ang, idx) => {
    const sx = Math.sin(ang) * 0.82;
    const sz = -Math.cos(ang) * 0.82 - 0.12;
    addRibbon(
      [
        new THREE.Vector3(sx * 0.52, 0.7, sz * 0.5),
        new THREE.Vector3(sx * 1.06, 0.18, sz * 1.02),
        new THREE.Vector3(sx * 1.14, -0.34, sz * 1.08),
        new THREE.Vector3(sx * 0.96, -0.68 - (idx % 2) * 0.08, sz * 1.04),
      ],
      0.34,
      0.135,
      0.26
    );
  });

  // Left-side Dorothy hair volume puff balancing the right rose bun
  const leftBunPuffGeo = new THREE.SphereGeometry(0.38, 24, 20);
  leftBunPuffGeo.scale(1.15, 0.92, 0.96);
  const leftBunPuff = addOutlinedMesh(hairGroup, leftBunPuffGeo, hairMat, 0.011, outlineCache);
  leftBunPuff.position.set(-0.52, 0.68, -0.06);
  leftBunPuff.rotation.set(0.24, 0.18, 0.32);

  // -------------------------------------------------------------------------
  // 7. Signature Dorothy Blooming Rose Bun (with crisp swirl!) + Fluttering Bow!
  // -------------------------------------------------------------------------
  const bunGroup = new THREE.Group();
  bunGroup.name = 'doro_rose_bun';
  bunGroup.position.set(0.24, 0.9, 0.04);
  bunGroup.rotation.set(0.36, -0.1, -0.2);
  headPivot.add(bunGroup);

  // Plush round rose bun showcasing the bold stylized Dorothy swirl ink art facing camera!
  const bunCoreGeo = new THREE.SphereGeometry(0.42, 28, 22);
  bunCoreGeo.scale(1.16, 0.88, 1.06);
  const bunCore = addOutlinedMesh(bunGroup, bunCoreGeo, roseBunMat, 0.013, outlineCache);
  // Rotate +X UV center to +Z (YXZ order) first, then tilt gently up toward the viewer!
  bunCore.rotation.order = 'YXZ';
  bunCore.rotation.set(-0.62, -Math.PI * 0.5, 0.0);

  const petalGeo = createRosePetalGeometry();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = addOutlinedMesh(bunGroup, petalGeo, roseBunMat, 0.008, outlineCache);
    p.scale.set(0.86, 0.66, 0.78);
    p.position.set(Math.cos(a) * 0.24, -0.1, Math.sin(a) * 0.24);
    p.rotation.set(0.95, -a + Math.PI / 2, 0.14);
  }

  // Prominent Periwinkle Ribbon Bow tucked cleanly on the right side of the rose bun!
  const bowGroup = new THREE.Group();
  bowGroup.name = 'doro_ribbon_bow';
  bowGroup.position.set(0.44, -0.06, 0.22);
  bowGroup.rotation.set(0.14, 0.34, -0.34);
  bunGroup.add(bowGroup);

  const knotGeo = new THREE.SphereGeometry(0.088, 14, 12);
  knotGeo.scale(1.0, 1.15, 0.85);
  addOutlinedMesh(bowGroup, knotGeo, bowMat, 0.012, outlineCache);

  const bowLoopGeo = createBowLoopGeometry();
  const loopL = addOutlinedMesh(bowGroup, bowLoopGeo, bowMat, 0.011, outlineCache);
  loopL.position.set(0.19, 0.04, -0.01);
  loopL.rotation.z = 0.2;

  const loopR = addOutlinedMesh(bowGroup, bowLoopGeo, bowMat, 0.011, outlineCache);
  loopR.scale.x = -1;
  loopR.position.set(-0.19, 0.04, -0.01);
  loopR.rotation.z = -0.2;

  const tailRibbonGeo = createRibbonTailGeometry();
  const ribbonTailL = addOutlinedMesh(bowGroup, tailRibbonGeo, bowMat, 0.01, outlineCache);
  ribbonTailL.position.set(0.06, -0.04, -0.02);
  ribbonTailL.rotation.z = 0.44;

  const ribbonTailR = addOutlinedMesh(bowGroup, tailRibbonGeo, bowMat, 0.01, outlineCache);
  ribbonTailR.position.set(-0.06, -0.04, -0.02);
  ribbonTailR.rotation.z = -0.44;

  // -------------------------------------------------------------------------
  // 8. Unlockable Accessories / Hats
  // -------------------------------------------------------------------------
  const hats: Record<Exclude<HatId, 'none'>, THREE.Group> = {
    sprout: new THREE.Group(),
    santa: new THREE.Group(),
    antlers: new THREE.Group(),
    elf: new THREE.Group(),
    wreath: new THREE.Group(),
    halo: new THREE.Group(),
    sunglasses: new THREE.Group(),
    headphones: new THREE.Group(),
    crown: new THREE.Group(),
    witch: new THREE.Group(),
    chef: new THREE.Group(),
    cowboy: new THREE.Group(),
    party: new THREE.Group(),
    sakura: new THREE.Group(),
    beret: new THREE.Group(),
  };

  // --- Sprout Hat (curly seedling stem + beveled leaves + glistening dewdrop!) ---
  const sproutStemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, 0.16, 0.02),
    new THREE.Vector3(-0.03, 0.32, 0.03),
    new THREE.Vector3(0.01, 0.44, 0.04),
  ]);
  const sproutMat = new THREE.MeshToonMaterial({ color: 0x42c262, gradientMap: toonRamp });
  addOutlinedMesh(hats.sprout, new THREE.TubeGeometry(sproutStemCurve, 12, 0.032, 8, false), sproutMat, 0.011, outlineCache);

  const sproutTipGroup = new THREE.Group();
  sproutTipGroup.position.set(0.01, 0.44, 0.04);
  hats.sprout.add(sproutTipGroup);

  const leafGeo = new THREE.SphereGeometry(0.16, 14, 10);
  leafGeo.scale(1.7, 0.32, 0.76);
  const leafL = addOutlinedMesh(sproutTipGroup, leafGeo, sproutMat, 0.01, outlineCache);
  leafL.position.set(-0.2, 0.02, 0.0);
  leafL.rotation.set(0.1, 0.2, 0.48);
  const leafR = addOutlinedMesh(sproutTipGroup, leafGeo, sproutMat, 0.01, outlineCache);
  leafR.position.set(0.18, 0.02, 0.0);
  leafR.rotation.set(-0.1, -0.2, -0.42);

  const dewMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 0.85,
    roughness: 0.05,
    ior: 1.33,
    clearcoat: 1.0,
  });
  const dew = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), dewMat);
  dew.position.set(0.18, 0.06, 0.04);
  sproutTipGroup.add(dew);

  hats.sprout.position.set(-0.26, 0.9, 0.08);
  headPivot.add(hats.sprout);

  // --- Cool Shades (sleek beveled dark-onyx aviator frames + gradient polarized mirror lenses!) ---
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x18141f, roughness: 0.22, metalness: 0.88 });
  const goldAccentMat = new THREE.MeshStandardMaterial({ color: 0xffd24d, roughness: 0.18, metalness: 0.95 });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x140f22,
    roughness: 0.04,
    metalness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.9,
  });

  const lensShape = new THREE.Shape();
  lensShape.moveTo(-0.18, -0.13);
  lensShape.lineTo(0.18, -0.13);
  lensShape.bezierCurveTo(0.24, -0.13, 0.24, 0.13, 0.18, 0.13);
  lensShape.lineTo(-0.18, 0.13);
  lensShape.bezierCurveTo(-0.24, 0.13, -0.24, -0.13, -0.18, -0.13);

  const lensGeo = new THREE.ExtrudeGeometry(lensShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  lensGeo.center();

  // Positioned at z = 1.05 so lenses hover outside bangs/cheeks with ZERO facial penetration
  const lensL = new THREE.Mesh(lensGeo, lensMat);
  lensL.position.set(0.31, -0.04, 1.05);
  lensL.rotation.set(-0.06, 0.18, -0.04);

  const lensR = new THREE.Mesh(lensGeo, lensMat);
  lensR.position.set(-0.31, -0.04, 1.05);
  lensR.rotation.set(-0.06, -0.18, 0.04);

  const goldStudGeo = new THREE.SphereGeometry(0.024, 8, 8);
  const studL = new THREE.Mesh(goldStudGeo, goldAccentMat);
  studL.position.set(0.52, 0.06, 1.02);
  const studR = new THREE.Mesh(goldStudGeo, goldAccentMat);
  studR.position.set(-0.52, 0.06, 1.02);

  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), frameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.01, 1.07);

  const browBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.94, 8), frameMat);
  browBar.rotation.z = Math.PI / 2;
  browBar.position.set(0, 0.08, 1.04);

  // Temples sweep outside outer cheeks cleanly
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 8), frameMat);
  armL.rotation.x = Math.PI / 2;
  armL.rotation.y = -0.34;
  armL.position.set(0.58, 0.03, 0.72);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 8), frameMat);
  armR.rotation.x = Math.PI / 2;
  armR.rotation.y = 0.34;
  armR.position.set(-0.58, 0.03, 0.72);

  hats.sunglasses.add(lensL, lensR, bridge, browBar, studL, studR, armL, armR);
  headPivot.add(hats.sunglasses);

  // --- Cat-Ear DJ Headphones (padded leatherette band + metallic gimbals + illuminated LED rings!) ---
  const hpBandMat = new THREE.MeshStandardMaterial({ color: 0x3d3552, roughness: 0.65, metalness: 0.1 });
  const hpSilverMat = new THREE.MeshStandardMaterial({ color: 0xd6d3e8, roughness: 0.2, metalness: 0.88 });
  const hpCupMat = new THREE.MeshToonMaterial({ color: 0xffb8d8, gradientMap: toonRamp });
  const hpPadMat = new THREE.MeshStandardMaterial({ color: 0x221a2c, roughness: 0.85, metalness: 0.05 });
  const hpLedMat = new THREE.MeshBasicMaterial({ color: 0x86f7ff });

  // Wide 1.22 radius arch clearing top hair & rose bun
  const bandTorus = new THREE.TorusGeometry(1.22, 0.075, 12, 32, Math.PI * 0.96);
  const band = addOutlinedMesh(hats.headphones, bandTorus, hpBandMat, 0.013, outlineCache);
  band.position.set(0, 0.32, -0.04);
  band.rotation.z = Math.PI * 0.02;

  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 0.25 + (i / 4) * Math.PI * 0.46;
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), hpPadMat);
    pad.scale.set(1.4, 0.5, 0.8);
    pad.position.set(Math.cos(a) * 1.16, Math.sin(a) * 1.16 + 0.32, -0.04);
    pad.rotation.z = a - Math.PI / 2;
    hats.headphones.add(pad);
  }

  // Earcups positioned outside hair locks at x = ±1.12
  [-1, 1].forEach((side) => {
    const cupGroup = new THREE.Group();
    cupGroup.position.set(side * 1.12, 0.12, 0.02);

    const fork = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 16, Math.PI), hpSilverMat);
    fork.rotation.y = Math.PI / 2;
    cupGroup.add(fork);

    const shellGeo = new THREE.CylinderGeometry(0.27, 0.29, 0.14, 22);
    shellGeo.rotateZ(Math.PI / 2);
    addOutlinedMesh(cupGroup, shellGeo, hpCupMat, 0.012, outlineCache);

    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 24), hpLedMat);
    ledRing.rotation.y = Math.PI / 2;
    ledRing.position.x = side * 0.072;
    cupGroup.add(ledRing);

    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 10, 24), hpPadMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.x = side * -0.05;
    cupGroup.add(cushion);

    hats.headphones.add(cupGroup);
  });

  const earMat = new THREE.MeshToonMaterial({ color: 0xffb8d8, gradientMap: toonRamp });
  const earInnerMat = new THREE.MeshBasicMaterial({ color: 0x86f7ff });
  [-1, 1].forEach((side) => {
    const earG = new THREE.Group();
    earG.position.set(side * 0.72, 1.48, -0.04);
    earG.rotation.z = side * -0.32;

    const outerEar = addOutlinedMesh(earG, new THREE.ConeGeometry(0.18, 0.34, 4), earMat, 0.012, outlineCache);
    outerEar.rotation.y = Math.PI * 0.25;

    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), earInnerMat);
    innerEar.rotation.y = Math.PI * 0.25;
    innerEar.position.z = 0.04;
    earG.add(innerEar);

    hats.headphones.add(earG);
  });

  headPivot.add(hats.headphones);

  // --- Royal Imperial Crown (polished filigree gold + crimson velvet cap + pearls & gems!) ---
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffc938, roughness: 0.18, metalness: 0.92 });
  const crownVelvetMat = new THREE.MeshToonMaterial({ color: 0x9b1b36, gradientMap: toonRamp });
  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfffcf5, roughness: 0.1, metalness: 0.25 });
  const rubyMat = new THREE.MeshStandardMaterial({ color: 0xff204e, roughness: 0.08, metalness: 0.3 });
  const sapphireMat = new THREE.MeshStandardMaterial({ color: 0x2478ff, roughness: 0.08, metalness: 0.3 });

  const velvetDome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), crownVelvetMat);
  velvetDome.scale.set(1.0, 0.8, 1.0);
  velvetDome.position.y = 0.14;
  hats.crown.add(velvetDome);

  const crownBase = addOutlinedMesh(hats.crown, new THREE.CylinderGeometry(0.34, 0.28, 0.18, 20), crownMat, 0.012, outlineCache);
  crownBase.position.y = 0.09;

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), crownMat);
    bead.position.set(Math.cos(a) * 0.31, 0.01, Math.sin(a) * 0.31);
    hats.crown.add(bead);
  }

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const peak = addOutlinedMesh(hats.crown, new THREE.ConeGeometry(0.11, 0.26, 4), crownMat, 0.011, outlineCache);
    peak.position.set(Math.cos(a) * 0.28, 0.26, Math.sin(a) * 0.28);
    peak.rotation.y = a + Math.PI / 4;

    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), pearlMat);
    pearl.position.set(Math.cos(a) * 0.28, 0.4, Math.sin(a) * 0.28);
    hats.crown.add(pearl);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), i % 2 === 0 ? rubyMat : sapphireMat);
    gem.position.set(Math.cos(a + 0.3) * 0.32, 0.09, Math.sin(a + 0.3) * 0.32);
    hats.crown.add(gem);
  }

  // Elevated to y = 1.22 — sits proudly on head without penetrating hair or bun
  hats.crown.position.set(-0.24, 1.22, 0.02);
  hats.crown.rotation.set(-0.06, 0.04, 0.18);
  headPivot.add(hats.crown);

  // --- Santa Hat (velvet crimson bent cone + plush fur brim + holly berries + bouncy pom-pom!) ---
  const santaRedMat = new THREE.MeshToonMaterial({ color: 0xd92d47, gradientMap: toonRamp });
  const santaFurMat = new THREE.MeshToonMaterial({
    map: plushTex.map,
    bumpMap: plushTex.bumpMap,
    bumpScale: 0.01,
    color: 0xfffcf9,
    gradientMap: toonRamp,
  });

  const santaBrim = addOutlinedMesh(
    hats.santa,
    new THREE.TorusGeometry(0.48, 0.145, 14, 30),
    santaFurMat,
    0.012,
    outlineCache
  );
  santaBrim.rotation.x = Math.PI / 2;

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tuft = addOutlinedMesh(hats.santa, new THREE.SphereGeometry(0.12, 10, 8), santaFurMat, 0.01, outlineCache);
    tuft.position.set(Math.cos(a) * 0.49, -0.01, Math.sin(a) * 0.49);
  }

  const hollyLeafMat = new THREE.MeshToonMaterial({ color: 0x22874c, gradientMap: toonRamp });
  const hollyBerryMat = new THREE.MeshStandardMaterial({ color: 0xff1f3d, roughness: 0.1, metalness: 0.2 });
  [-0.12, 0.12].forEach((off) => {
    const hLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 4), hollyLeafMat);
    hLeaf.rotation.z = off * 4;
    hLeaf.position.set(0.46, 0.08, 0.2 + off);
    hats.santa.add(hLeaf);
  });
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), hollyBerryMat);
  b1.position.set(0.48, 0.1, 0.18);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), hollyBerryMat);
  b2.position.set(0.48, 0.1, 0.24);
  hats.santa.add(b1, b2);

  const santaBase = addOutlinedMesh(hats.santa, new THREE.ConeGeometry(0.45, 0.64, 20), santaRedMat, 0.013, outlineCache);
  santaBase.position.set(-0.04, 0.31, -0.04);
  santaBase.rotation.set(-0.18, 0, 0.24);

  const santaTipGroup = new THREE.Group();
  santaTipGroup.position.set(-0.22, 0.58, -0.14);
  hats.santa.add(santaTipGroup);

  const santaFold = addOutlinedMesh(santaTipGroup, new THREE.ConeGeometry(0.23, 0.6, 16), santaRedMat, 0.012, outlineCache);
  santaFold.position.set(-0.24, -0.06, -0.16);
  santaFold.rotation.set(-0.55, 0, 1.38);

  const santaPom = addOutlinedMesh(santaTipGroup, new THREE.SphereGeometry(0.18, 16, 14), santaFurMat, 0.012, outlineCache);
  santaPom.position.set(-0.54, -0.16, -0.32);

  // Positioned cleanly atop head at y = 1.20 with zero clipping
  hats.santa.position.set(-0.24, 1.20, 0.02);
  hats.santa.rotation.set(-0.08, 0.04, 0.22);
  headPivot.add(hats.santa);

  // --- Reindeer Antlers + Glowing Rudolph Red Nose! ---
  const bandCocoaMat = new THREE.MeshToonMaterial({ color: 0x683c24, gradientMap: toonRamp });
  const antlerMat = new THREE.MeshToonMaterial({ color: 0x8a5432, gradientMap: toonRamp });
  const earInnerPinkMat = new THREE.MeshToonMaterial({ color: 0xffb5cc, gradientMap: toonRamp });
  const rudolphNoseMat = new THREE.MeshStandardMaterial({
    color: 0xff253b,
    emissive: 0xff2435,
    emissiveIntensity: 0.76,
    roughness: 0.15,
    metalness: 0.1,
  });

  // Wide 1.12 radius arch clearing head volume
  const antlerBand = addOutlinedMesh(
    hats.antlers,
    new THREE.TorusGeometry(1.12, 0.068, 12, 28, Math.PI * 0.94),
    bandCocoaMat,
    0.012,
    outlineCache
  );
  antlerBand.position.set(0, 0.36, -0.02);
  antlerBand.rotation.z = Math.PI * 0.03;

  [-1, 1].forEach((side) => {
    const antlerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.52, 1.22, 0.04),
      new THREE.Vector3(side * 0.72, 1.55, 0.06),
      new THREE.Vector3(side * 0.94, 1.95, 0.02),
    ]);
    addOutlinedMesh(hats.antlers, new THREE.TubeGeometry(antlerCurve, 12, 0.06, 8, false), antlerMat, 0.011, outlineCache);

    const tine1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.68, 1.45, 0.05),
      new THREE.Vector3(side * 0.98, 1.62, 0.18),
    ]);
    addOutlinedMesh(hats.antlers, new THREE.TubeGeometry(tine1, 8, 0.044, 7, false), antlerMat, 0.01, outlineCache);

    const tine2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.82, 1.72, 0.04),
      new THREE.Vector3(side * 0.62, 1.95, 0.14),
    ]);
    addOutlinedMesh(hats.antlers, new THREE.TubeGeometry(tine2, 8, 0.04, 7, false), antlerMat, 0.01, outlineCache);

    const earG = new THREE.Group();
    earG.position.set(side * 0.82, 1.08, -0.02);
    earG.rotation.z = side * -0.52;
    const earOuter = addOutlinedMesh(earG, new THREE.SphereGeometry(0.18, 12, 10), bandCocoaMat, 0.011, outlineCache);
    earOuter.scale.set(1.3, 0.65, 0.55);
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), earInnerPinkMat);
    earInner.scale.set(1.2, 0.5, 0.35);
    earInner.position.set(0, 0, 0.03);
    earG.add(earInner);
    hats.antlers.add(earG);

    const sprig = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 4), hollyLeafMat);
    sprig.position.set(side * 0.52, 1.20, 0.08);
    sprig.rotation.z = side * -0.8;
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), hollyBerryMat);
    berry.position.set(side * 0.48, 1.18, 0.11);
    hats.antlers.add(sprig, berry);
  });

  const rudolphNose = addOutlinedMesh(
    hats.antlers,
    new THREE.SphereGeometry(0.11, 18, 16),
    rudolphNoseMat,
    0.01,
    outlineCache
  );
  rudolphNose.position.set(0, -0.04, 0.98);
  headPivot.add(hats.antlers);

  // --- Elf Hat (emerald festive cone + red/gold trim + swinging jingle bell!) ---
  const elfGreenMat = new THREE.MeshToonMaterial({ color: 0x239b5d, gradientMap: toonRamp });
  const elfGoldMat = new THREE.MeshStandardMaterial({ color: 0xffd24d, roughness: 0.2, metalness: 0.88 });
  const elfRedMat = new THREE.MeshToonMaterial({ color: 0xdb324b, gradientMap: toonRamp });

  const elfBrim = addOutlinedMesh(
    hats.elf,
    new THREE.TorusGeometry(0.44, 0.1, 12, 28),
    elfRedMat,
    0.012,
    outlineCache
  );
  elfBrim.rotation.x = Math.PI / 2;

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isGreenTab = i % 2 === 1;
    const tab = addOutlinedMesh(hats.elf, new THREE.ConeGeometry(0.12, 0.22, 4), isGreenTab ? elfGreenMat : elfRedMat, 0.01, outlineCache);
    tab.position.set(Math.cos(a) * 0.46, -0.08, Math.sin(a) * 0.46);
    tab.rotation.x = Math.PI;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), elfGoldMat);
    dot.position.set(Math.cos(a) * 0.46, -0.19, Math.sin(a) * 0.46);
    hats.elf.add(tab, dot);
  }

  const elfCone = addOutlinedMesh(hats.elf, new THREE.ConeGeometry(0.41, 0.74, 18), elfGreenMat, 0.013, outlineCache);
  elfCone.position.set(-0.08, 0.35, -0.02);
  elfCone.rotation.set(-0.14, 0, 0.34);

  const elfTipGroup = new THREE.Group();
  elfTipGroup.position.set(-0.28, 0.64, -0.1);
  hats.elf.add(elfTipGroup);

  const elfBell = addOutlinedMesh(elfTipGroup, new THREE.SphereGeometry(0.14, 16, 14), elfGoldMat, 0.011, outlineCache);
  elfBell.position.set(-0.16, 0.02, -0.04);
  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 16), elfGoldMat);
  bellRim.position.set(-0.16, 0.02, -0.04);
  bellRim.rotation.x = Math.PI / 2;
  elfTipGroup.add(bellRim);

  // Positioned atop head at y = 1.20 with zero clipping
  hats.elf.position.set(-0.22, 1.20, 0.02);
  hats.elf.rotation.set(-0.06, 0.04, 0.24);
  headPivot.add(hats.elf);

  // --- Holly Wreath Crown (evergreen ring + glossy red berries + mini ribbon bow!) ---
  const wreathPineMat = new THREE.MeshToonMaterial({ color: 0x1f7846, gradientMap: toonRamp });
  const wreathBerryMat = new THREE.MeshStandardMaterial({ color: 0xff1e3a, roughness: 0.1, metalness: 0.2 });
  const wreathGoldMat = new THREE.MeshStandardMaterial({ color: 0xffcb47, roughness: 0.2, metalness: 0.85 });
  const wreathBowMat = new THREE.MeshToonMaterial({ color: 0xdb2b45, gradientMap: toonRamp });

  const wreathRing = addOutlinedMesh(
    hats.wreath,
    new THREE.TorusGeometry(0.58, 0.115, 14, 32),
    wreathPineMat,
    0.012,
    outlineCache
  );
  wreathRing.rotation.x = Math.PI / 2;

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = addOutlinedMesh(hats.wreath, new THREE.ConeGeometry(0.09, 0.22, 4), wreathPineMat, 0.008, outlineCache);
    leaf.scale.set(1.4, 0.4, 0.9);
    leaf.position.set(Math.cos(a) * 0.61, 0.04, Math.sin(a) * 0.61);
    leaf.rotation.set(Math.PI / 2, -a + Math.PI / 2, 0);

    const berryA = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), wreathBerryMat);
    berryA.position.set(Math.cos(a + 0.12) * 0.64, 0.07, Math.sin(a + 0.12) * 0.64);
    const berryB = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), wreathBerryMat);
    berryB.position.set(Math.cos(a + 0.18) * 0.58, 0.09, Math.sin(a + 0.18) * 0.58);

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), wreathGoldMat);
    star.position.set(Math.cos(a + 0.28) * 0.62, 0.05, Math.sin(a + 0.28) * 0.62);

    hats.wreath.add(leaf, berryA, berryB, star);
  }

  const wBowL = addOutlinedMesh(hats.wreath, new THREE.SphereGeometry(0.12, 10, 8), wreathBowMat, 0.009, outlineCache);
  wBowL.scale.set(1.3, 0.7, 0.6);
  wBowL.position.set(-0.11, 0.08, 0.68);
  const wBowR = addOutlinedMesh(hats.wreath, new THREE.SphereGeometry(0.12, 10, 8), wreathBowMat, 0.009, outlineCache);
  wBowR.scale.set(1.3, 0.7, 0.6);
  wBowR.position.set(0.11, 0.08, 0.68);
  const wKnot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), wreathBowMat);
  wKnot.position.set(0, 0.08, 0.7);
  hats.wreath.add(wKnot);

  // Positioned around crown at y = 1.22 with zero clipping
  hats.wreath.position.set(-0.02, 1.22, 0.0);
  hats.wreath.rotation.set(0.12, 0, 0.06);
  headPivot.add(hats.wreath);

  // --- Angel Halo (floating radiant gold ring with orbiting sacred stars!) ---
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xffe873,
    emissive: 0xffcf38,
    emissiveIntensity: 0.82,
    roughness: 0.14,
    metalness: 0.92,
  });
  const haloGemMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff6d4,
    emissiveIntensity: 0.6,
    roughness: 0.05,
    metalness: 0.2,
  });

  const haloRing = addOutlinedMesh(
    hats.halo,
    new THREE.TorusGeometry(0.65, 0.065, 14, 36),
    haloMat,
    0.01,
    outlineCache
  );
  haloRing.rotation.x = Math.PI / 2;

  const haloSparkGeo = new THREE.OctahedronGeometry(0.09, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const gem = new THREE.Mesh(haloSparkGeo, haloGemMat);
    gem.position.set(Math.cos(a) * 0.84, 0.04, Math.sin(a) * 0.84);
    gem.rotation.y = a;
    haloRing.add(gem);
  }

  // Floats at y = 1.62 well above hair & rose bun
  hats.halo.position.set(0, 1.62, -0.02);
  hats.halo.rotation.x = 0.08;
  headPivot.add(hats.halo);

  // --- NEW 1. Archmage Witch Hat (midnight velvet + leather buckle band + dangling moon!) ---
  const witchVelvetMat = new THREE.MeshToonMaterial({ color: 0x331f4d, gradientMap: toonRamp });
  const witchLeatherMat = new THREE.MeshStandardMaterial({ color: 0x1c1626, roughness: 0.8 });
  const witchGoldMat = new THREE.MeshStandardMaterial({ color: 0xffd24d, roughness: 0.2, metalness: 0.9 });

  const witchBrim = addOutlinedMesh(hats.witch, new THREE.CylinderGeometry(0.72, 0.74, 0.04, 30), witchVelvetMat, 0.012, outlineCache);
  const witchBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.09, 22), witchLeatherMat);
  witchBelt.position.y = 0.06;
  const witchBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 6, 12), witchGoldMat);
  witchBuckle.position.set(0, 0.06, 0.46);
  hats.witch.add(witchBelt, witchBuckle);

  const witchCone = addOutlinedMesh(hats.witch, new THREE.ConeGeometry(0.42, 0.72, 20), witchVelvetMat, 0.013, outlineCache);
  witchCone.position.set(-0.06, 0.38, -0.04);
  witchCone.rotation.set(-0.16, 0, 0.22);

  const witchTipGroup = new THREE.Group();
  witchTipGroup.position.set(-0.24, 0.68, -0.12);
  hats.witch.add(witchTipGroup);

  const witchFold = addOutlinedMesh(witchTipGroup, new THREE.ConeGeometry(0.24, 0.52, 16), witchVelvetMat, 0.012, outlineCache);
  witchFold.position.set(-0.18, 0.02, -0.14);
  witchFold.rotation.set(-0.52, 0, 1.25);

  const moonGeo = new THREE.TorusGeometry(0.09, 0.028, 8, 16, Math.PI * 1.5);
  const witchMoon = new THREE.Mesh(moonGeo, witchGoldMat);
  witchMoon.position.set(-0.42, -0.08, -0.28);
  witchTipGroup.add(witchMoon);

  hats.witch.position.set(-0.24, 1.20, 0.02);
  hats.witch.rotation.set(-0.08, 0.05, 0.2);
  headPivot.add(hats.witch);

  // --- NEW 2. Pastry Chef Toque (pleated tall band + 8 billowing puffs + gold whisk pin!) ---
  const chefMat = new THREE.MeshToonMaterial({
    map: plushTex.map,
    bumpMap: plushTex.bumpMap,
    bumpScale: 0.008,
    color: 0xffffff,
    gradientMap: toonRamp,
  });
  const chefBase = addOutlinedMesh(hats.chef, new THREE.CylinderGeometry(0.36, 0.38, 0.18, 24), chefMat, 0.011, outlineCache);
  chefBase.position.y = 0.09;

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const puff = addOutlinedMesh(hats.chef, new THREE.SphereGeometry(0.22, 12, 10), chefMat, 0.01, outlineCache);
    puff.scale.set(1.0, 1.35, 1.0);
    puff.position.set(Math.cos(a) * 0.24, 0.32, Math.sin(a) * 0.24);
    hats.chef.add(puff);
  }
  const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), chefMat);
  topCap.position.y = 0.42;
  hats.chef.add(topCap);

  const whiskBadge = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 6, 12), goldAccentMat);
  whiskBadge.position.set(0, 0.09, 0.39);
  hats.chef.add(whiskBadge);

  hats.chef.position.set(-0.24, 1.22, 0.02);
  hats.chef.rotation.set(-0.06, 0.02, 0.15);
  headPivot.add(hats.chef);

  // --- NEW 3. Wild West Stetson (rich saddle brown suede + curved brim + silver star!) ---
  const suedeMat = new THREE.MeshToonMaterial({ color: 0x784826, gradientMap: toonRamp });
  const silverStarMat = new THREE.MeshStandardMaterial({ color: 0xd8d8e8, roughness: 0.18, metalness: 0.92 });
  const cowboyBandMat = new THREE.MeshStandardMaterial({ color: 0x361f12, roughness: 0.75 });

  const cowboyBrim = addOutlinedMesh(hats.cowboy, new THREE.CylinderGeometry(0.68, 0.7, 0.04, 26), suedeMat, 0.012, outlineCache);
  cowboyBrim.scale.set(1.18, 1.0, 0.88);

  [-1, 1].forEach((side) => {
    const curl = addOutlinedMesh(hats.cowboy, new THREE.CylinderGeometry(0.18, 0.18, 0.65, 12, 1, true, 0, Math.PI), suedeMat, 0.01, outlineCache);
    curl.position.set(side * 0.58, 0.12, 0);
    curl.rotation.set(Math.PI / 2, 0, side * -0.2);
    curl.scale.set(0.6, 1.0, 0.6);
  });

  const crownMain = addOutlinedMesh(hats.cowboy, new THREE.CylinderGeometry(0.36, 0.4, 0.34, 20), suedeMat, 0.012, outlineCache);
  crownMain.position.y = 0.18;
  crownMain.scale.set(1.15, 1.0, 0.88);

  const cowBand = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.415, 0.06, 20), cowboyBandMat);
  cowBand.position.y = 0.06;
  cowBand.scale.set(1.15, 1.0, 0.88);
  const sheriffStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), silverStarMat);
  sheriffStar.position.set(0, 0.06, 0.43);
  hats.cowboy.add(cowBand, sheriffStar);

  hats.cowboy.position.set(-0.22, 1.20, 0.02);
  hats.cowboy.rotation.set(-0.08, 0.02, 0.18);
  headPivot.add(hats.cowboy);

  // --- NEW 4. Party Celebration Cone (rainbow metallic spiral + crepe frills + foil pom-pom!) ---
  const partyMat = new THREE.MeshToonMaterial({ color: 0xff3b7c, gradientMap: toonRamp });
  const partyGoldMat = new THREE.MeshStandardMaterial({ color: 0xffd24d, roughness: 0.15, metalness: 0.88 });
  const partyCone = addOutlinedMesh(hats.party, new THREE.ConeGeometry(0.34, 0.78, 20), partyMat, 0.012, outlineCache);
  partyCone.position.y = 0.38;

  const partyFrill = addOutlinedMesh(hats.party, new THREE.TorusGeometry(0.36, 0.07, 8, 24), partyGoldMat, 0.01, outlineCache);
  partyFrill.rotation.x = Math.PI / 2;

  const partyTipPom = new THREE.Group();
  partyTipPom.position.set(0, 0.78, 0);
  hats.party.add(partyTipPom);
  const pomCenter = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), partyGoldMat);
  partyTipPom.add(pomCenter);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const strand = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 4), partyGoldMat);
    strand.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0);
    strand.rotation.z = -a;
    partyTipPom.add(strand);
  }

  hats.party.position.set(-0.24, 1.20, 0.02);
  hats.party.rotation.set(-0.08, 0.04, 0.22);
  headPivot.add(hats.party);

  // --- NEW 5. Sakura Blossom Pin (triple 5-petal sakura + golden pearls + dangling tassels!) ---
  const sakuraPetalMat = new THREE.MeshToonMaterial({ color: 0xffadc9, gradientMap: toonRamp });
  const sakuraLeafMat = new THREE.MeshToonMaterial({ color: 0x58b872, gradientMap: toonRamp });
  const sakuraPearlMat = new THREE.MeshStandardMaterial({ color: 0xfffcf2, roughness: 0.1, metalness: 0.3 });

  const blossomPositions: [number, number, number, number][] = [
    [0, 0, 0, 0.22],
    [-0.14, 0.14, 0.04, 0.18],
    [0.15, 0.12, 0.03, 0.17],
  ];
  blossomPositions.forEach(([bx, by, bz, bScale]) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, by, bz);
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const petal = addOutlinedMesh(bGroup, new THREE.SphereGeometry(bScale * 0.58, 10, 8), sakuraPetalMat, 0.008, outlineCache);
      petal.scale.set(1.4, 0.35, 0.9);
      petal.position.set(Math.cos(pa) * bScale * 0.6, Math.sin(pa) * bScale * 0.6, 0);
      petal.rotation.z = pa;
    }
    const centerPearl = new THREE.Mesh(new THREE.SphereGeometry(bScale * 0.32, 10, 8), sakuraPearlMat);
    centerPearl.position.z = 0.04;
    bGroup.add(centerPearl);
    hats.sakura.add(bGroup);
  });

  const sLeaf = addOutlinedMesh(hats.sakura, new THREE.SphereGeometry(0.14, 10, 8), sakuraLeafMat, 0.008, outlineCache);
  sLeaf.scale.set(1.6, 0.3, 0.8);
  sLeaf.position.set(-0.28, 0.02, -0.02);
  sLeaf.rotation.z = 0.6;

  const sakuraTasselGroup = new THREE.Group();
  sakuraTasselGroup.position.set(0, -0.16, 0.02);
  hats.sakura.add(sakuraTasselGroup);
  const tasselCord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 6), goldAccentMat);
  tasselCord.position.y = -0.19;
  const tasselBell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), goldAccentMat);
  tasselBell.position.y = -0.38;
  sakuraTasselGroup.add(tasselCord, tasselBell);

  hats.sakura.position.set(-0.52, 0.98, 0.22);
  hats.sakura.rotation.set(0.12, -0.32, 0.38);
  headPivot.add(hats.sakura);

  // --- NEW 6. Strawberry Beret (textured red felt + yellow seeds + star calyx leaf & stem!) ---
  const beretMat = new THREE.MeshToonMaterial({
    map: plushTex.map,
    bumpMap: plushTex.bumpMap,
    bumpScale: 0.01,
    color: 0xd92b45,
    gradientMap: toonRamp,
  });
  const beretDome = addOutlinedMesh(hats.beret, new THREE.SphereGeometry(0.44, 20, 16), beretMat, 0.012, outlineCache);
  beretDome.scale.set(1.18, 0.48, 1.18);
  beretDome.position.y = 0.12;

  // Embroidered yellow seed dots
  const seedMat = new THREE.MeshStandardMaterial({ color: 0xffdf59, roughness: 0.4 });
  for (let s = 0; s < 14; s++) {
    const sa = (s / 14) * Math.PI * 2 + (s % 2) * 0.2;
    const sr = 0.28 + (s % 3) * 0.08;
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), seedMat);
    seed.position.set(Math.cos(sa) * sr, 0.18 + Math.sin((s % 3) * 1.2) * 0.06, Math.sin(sa) * sr);
    hats.beret.add(seed);
  }

  // Green 5-point star calyx + stem on top
  const calyxMat = new THREE.MeshToonMaterial({ color: 0x3da857, gradientMap: toonRamp });
  for (let c = 0; c < 5; c++) {
    const ca = (c / 5) * Math.PI * 2;
    const cLeaf = addOutlinedMesh(hats.beret, new THREE.ConeGeometry(0.06, 0.18, 4), calyxMat, 0.008, outlineCache);
    cLeaf.position.set(Math.cos(ca) * 0.12, 0.26, Math.sin(ca) * 0.12);
    cLeaf.rotation.set(Math.PI / 2, -ca + Math.PI / 2, 0);
  }
  const berryStem = addOutlinedMesh(hats.beret, new THREE.CylinderGeometry(0.022, 0.025, 0.14, 6), calyxMat, 0.008, outlineCache);
  berryStem.position.set(0, 0.32, 0);
  berryStem.rotation.z = 0.25;

  hats.beret.position.set(-0.24, 1.20, 0.02);
  hats.beret.rotation.set(-0.06, 0.02, 0.24);
  headPivot.add(hats.beret);

  Object.values(hats).forEach((h) => {
    h.visible = false;
  });

  // -------------------------------------------------------------------------
  // 9. Raycast Hit Zones (Layer 1)
  // -------------------------------------------------------------------------
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const interactables: THREE.Mesh[] = [];

  const registerZone = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    pos: [number, number, number],
    zone: TouchZone
  ) => {
    const m = new THREE.Mesh(geo, hitMat);
    m.position.set(...pos);
    m.userData.touchZone = zone;
    m.layers.set(1);
    parent.add(m);
    interactables.push(m);
  };

  registerZone(headPivot, new THREE.SphereGeometry(0.95, 10, 10), [0, 0.32, 0.0], 'head');
  registerZone(headPivot, new THREE.SphereGeometry(0.54, 10, 10), [0, -0.1, 0.62], 'face');
  registerZone(bodyPivot, new THREE.SphereGeometry(0.78, 10, 10), [0, 0.52, -0.18], 'tummy');
  registerZone(bodyPivot, new THREE.BoxGeometry(1.12, 0.52, 1.38), [0, 0.26, 0.05], 'paws');

  // -------------------------------------------------------------------------
  // Spring-Physics Secondary Motion & Personality Animation State
  // -------------------------------------------------------------------------
  const bodyYSpring = new Spring(0);
  const bodyRotYSpring = new Spring(-1.02);
  const bodyRotZSpring = new Spring(-0.06);
  const bodyRotXSpring = new Spring(0.05);
  const bodyPosZSpring = new Spring(-0.05);
  const headXSpring = new Spring(0.02);
  const headYSpring = new Spring(0.88);
  const headZSpring = new Spring(0.16);
  const squashYSpring = new Spring(1);

  // Secondary jiggle springs (lag behind primary motion for lush anime life!)
  const hairSwayZSpring = new Spring(0);
  const hairSwayXSpring = new Spring(0);
  const bunJiggleSpring = new Spring(0);
  const bowFlutterSpring = new Spring(0);

  let currentReaction: DoroReaction = 'none';
  let reactionTimer = 0;
  let reactionDuration = 0.6;
  let playMoveIndex = 0;
  let blinkCountdown = 2.6;
  let blinkTimer = 0;

  // Idle personality cycle: alternates curious tilt, happy wiggle, tiny hop, sleepy stretch
  let idleBehavior: 'rest' | 'curious' | 'tippytap' | 'wink' = 'rest';
  let idleTimer = 3.2;

  const setBowColor = (id: BowColorId) => {
    const entry = BOW_COLORS.find((b) => b.id === id);
    if (entry) bowMat.color.set(entry.hex);
  };

  const setHat = (id: HatId) => {
    (Object.keys(hats) as Exclude<HatId, 'none'>[]).forEach((key) => {
      hats[key].visible = key === id;
    });
  };

  const triggerReaction = (reaction: DoroReaction, duration = 0.9) => {
    currentReaction = reaction;
    reactionDuration = duration;
    reactionTimer = duration;

    if (reaction === 'boop') {
      squashYSpring.impulse(-5.8);
      headXSpring.impulse(-4.5);
      bunJiggleSpring.impulse(6.2);
      bowFlutterSpring.impulse(7.5);
    } else if (reaction === 'hop' || reaction === 'play') {
      playMoveIndex = (playMoveIndex + 1) % 3;
      squashYSpring.impulse(playMoveIndex === 0 ? 6.2 : 4.6);
      bodyYSpring.impulse(playMoveIndex === 0 ? 3.8 : 2.6);
      hairSwayXSpring.impulse(-4.5);
      bunJiggleSpring.impulse(5.5);
      bowFlutterSpring.impulse(6.0);
    } else if (reaction === 'pet') {
      squashYSpring.impulse(-2.8);
      headZSpring.impulse(2.8);
      bowFlutterSpring.impulse(4.0);
    } else if (reaction === 'tickle') {
      bodyRotZSpring.impulse(5.5);
      bunJiggleSpring.impulse(-5.5);
      squashYSpring.impulse(3.0);
    } else if (reaction === 'bath') {
      bodyRotZSpring.impulse(6.5);
      hairSwayZSpring.impulse(6.0);
    } else if (reaction === 'eat') {
      headXSpring.impulse(3.6);
      squashYSpring.impulse(-2.2);
    }
  };

  const update: DoroRig['update'] = ({
    dt,
    elapsed,
    pose,
    mood,
    mouthOpen,
    lookTargetX,
    lookTargetY,
  }) => {
    const damp = (cur: number, target: number, lambda: number) =>
      THREE.MathUtils.damp(cur, target, lambda, dt);

    if (reactionTimer > 0) {
      reactionTimer = Math.max(0, reactionTimer - dt);
      if (reactionTimer === 0) currentReaction = 'none';
    }

    const rProgress = reactionDuration > 0 ? 1 - reactionTimer / reactionDuration : 1;

    // Blinking
    blinkCountdown -= dt;
    if (blinkCountdown <= 0) {
      blinkTimer = 0.14;
      blinkCountdown = 2.4 + Math.random() * 2.8;
    }
    if (blinkTimer > 0) blinkTimer = Math.max(0, blinkTimer - dt);

    // Idle personality transitions (gives Doro genuine living charm!)
    idleTimer -= dt;
    if (idleTimer <= 0) {
      const roll = Math.random();
      idleBehavior =
        pose === 'sleep' || pose === 'dance'
          ? 'rest'
          : roll < 0.42
          ? 'rest'
          : roll < 0.68
          ? 'curious'
          : roll < 0.88
          ? 'tippytap'
          : 'wink';
      idleTimer = idleBehavior === 'rest' ? 3.0 + Math.random() * 2.5 : 1.9 + Math.random() * 1.4;
    }

    let targetBodyY = 0;
    let targetBodyRotY = 0;
    let targetBodyRotZ = 0;
    let targetBodyRotX = 0;
    let targetBodyPosZ = 0;
    let targetHeadX = 0;
    let targetHeadY = 0;
    let targetHeadZ = 0;
    let targetSquashY = 1.0;

    let frX = 0;
    let frZ = 0;
    let flX = 0;
    let flZ = 0;
    let brX = 0;
    let blX = 0;

    const breathe = Math.sin(elapsed * 2.35);

    if (pose === 'chill') {
      // Iconic 3/4 side-lounging Nikke Doro pose with rich organic breathing & idle charm!
      targetBodyY = 0.04 + breathe * 0.022;
      targetBodyRotY = -1.0;
      targetBodyRotZ = -0.05 + Math.sin(elapsed * 1.1) * 0.02;
      targetBodyRotX = 0.04 + breathe * 0.015;
      targetBodyPosZ = -0.04;
      targetSquashY = 1.0 - breathe * 0.028;

      targetHeadY = 0.88 + lookTargetX * 0.24;
      targetHeadZ = 0.14 + Math.sin(elapsed * 1.45) * 0.045;
      targetHeadX = 0.02 + lookTargetY * 0.14 + breathe * 0.02;

      // Iconic chin-prop & lounging paws with lively foot swings
      frX = -0.82 + breathe * 0.06;
      frZ = -0.32;
      flX = -1.08 + Math.sin(elapsed * 1.8) * 0.08;
      flZ = 0.24;
      brX = 0.72 + Math.sin(elapsed * 2.6) * 0.1;
      blX = 0.9 + Math.sin(elapsed * 3.4) * 0.22;

      if (idleBehavior === 'curious') {
        targetHeadZ += 0.18;
        targetHeadY += Math.sin(elapsed * 2.0) * 0.12;
      } else if (idleBehavior === 'tippytap') {
        targetBodyY += Math.abs(Math.sin(elapsed * 9.0)) * 0.08;
        brX += Math.sin(elapsed * 9.0) * 0.35;
        blX -= Math.sin(elapsed * 9.0) * 0.35;
      }
    } else if (pose === 'sleep') {
      const snore = Math.sin(elapsed * 1.3);
      targetBodyY = -0.17 + snore * 0.032;
      targetBodyRotY = -0.74;
      targetBodyRotZ = -0.05;
      targetBodyRotX = 0.08 + snore * 0.02;
      targetSquashY = 0.94 - snore * 0.04;
      targetHeadX = 0.34 + snore * 0.04;
      targetHeadZ = 0.19;
      targetHeadY = 0.58;
      frX = -1.2;
      frZ = -0.26;
      flX = -1.2;
      flZ = 0.26;
      brX = 1.1;
      blX = 1.1;
    } else if (pose === 'dance') {
      // Multi-move kawaii dance choreography cycling every ~3.2s!
      const beat = elapsed * 8.4;
      const bounce = Math.abs(Math.sin(beat));
      const move = Math.floor(elapsed / 3.2) % 4;
      const phaseInMove = (elapsed % 3.2) / 3.2;

      if (move === 0) {
        // Disco groove: big bouncy hop & sweeping side sway
        targetBodyY = bounce * 0.44;
        targetSquashY = 0.9 + (bounce > 0.35 ? 0.18 : -0.1);
        targetBodyRotY = -0.35 + Math.sin(beat * 0.5) * 0.48;
        targetBodyRotZ = Math.sin(beat * 0.5) * 0.25;
        targetBodyRotX = Math.sin(beat) * 0.1;
        targetHeadZ = Math.sin(beat * 0.5 + 0.35) * 0.28;
        targetHeadY = 0.28 + Math.sin(beat * 0.5) * 0.28;
        targetHeadX = Math.sin(beat) * 0.11 - 0.06;
        frX = -0.95 + Math.sin(beat) * 1.15;
        flX = -0.95 - Math.sin(beat) * 1.15;
        frZ = -0.46;
        flZ = 0.46;
        brX = Math.sin(beat) * 0.55;
        blX = -Math.sin(beat) * 0.55;
      } else if (move === 1) {
        // Full 360° celebratory twirl!
        targetBodyY = bounce * 0.32 + Math.sin(phaseInMove * Math.PI) * 0.22;
        targetSquashY = 0.94 + Math.abs(Math.cos(beat)) * 0.14;
        targetBodyRotY = -0.4 + phaseInMove * Math.PI * 2;
        targetBodyRotZ = Math.sin(beat) * 0.14;
        targetHeadZ = 0.18 * Math.sin(beat * 0.5);
        targetHeadY = 0.25;
        frX = -1.25;
        flX = -1.25;
        frZ = -0.65;
        flZ = 0.65;
        brX = Math.sin(beat * 1.5) * 0.42;
        blX = -Math.sin(beat * 1.5) * 0.42;
      } else if (move === 2) {
        // Caramelldansen hip wiggle + paw wave!
        targetBodyY = Math.abs(Math.sin(beat * 1.0)) * 0.26;
        targetSquashY = 0.92 + Math.abs(Math.sin(beat)) * 0.12;
        targetBodyRotY = -0.32 + Math.sin(beat * 0.5) * 0.22;
        targetBodyRotZ = Math.sin(beat * 0.5) * 0.32;
        targetHeadZ = -Math.sin(beat * 0.5) * 0.36;
        targetHeadX = -0.08 + Math.sin(beat) * 0.1;
        targetHeadY = 0.26;
        frX = -1.45 + Math.sin(beat) * 0.4;
        flX = -1.45 + Math.sin(beat) * 0.4;
        frZ = -0.35 + Math.sin(beat * 0.5) * 0.35;
        flZ = 0.35 + Math.sin(beat * 0.5) * 0.35;
        brX = Math.sin(beat * 0.5) * 0.38;
        blX = -Math.sin(beat * 0.5) * 0.38;
      } else {
        // Double-hop rave bounce!
        const jumpArc = Math.abs(Math.sin(beat * 0.75));
        targetBodyY = Math.pow(jumpArc, 0.85) * 0.58;
        targetSquashY = 0.88 + jumpArc * 0.24;
        targetBodyRotY = -0.32 + Math.cos(beat * 0.375) * 0.34;
        targetBodyRotX = -jumpArc * 0.14;
        targetHeadZ = Math.sin(beat * 0.75) * 0.24;
        targetHeadY = 0.3;
        frX = -1.35;
        flX = -1.35;
        frZ = -0.5;
        flZ = 0.5;
        brX = 0.65;
        blX = 0.65;
      }
    } else {
      targetBodyY = breathe * 0.025;
      targetSquashY = 1.0 - breathe * 0.024;
      targetBodyRotY = -0.44;
      targetHeadX = lookTargetY * 0.22;
      targetHeadY = 0.42 + lookTargetX * 0.28;
      targetHeadZ = -lookTargetX * 0.06 + Math.sin(elapsed * 1.6) * 0.04;
      frX = -0.14;
      flX = -0.14;
      if (idleBehavior === 'curious') targetHeadZ += 0.2;
      if (idleBehavior === 'tippytap') {
        frX = -0.5 + Math.sin(elapsed * 11) * 0.3;
        flX = -0.5 - Math.sin(elapsed * 11) * 0.3;
      }
    }

    // Layered expressive reactions with anticipation & follow-through!
    if (currentReaction === 'pet') {
      targetHeadZ += Math.sin(elapsed * 12) * 0.14;
      targetHeadX -= 0.09;
      targetBodyY += 0.05;
      targetSquashY *= 0.94 + Math.sin(elapsed * 12) * 0.03;
      frX = -0.95 + Math.sin(elapsed * 9) * 0.2;
      flX = -0.95 - Math.sin(elapsed * 9) * 0.2;
    } else if (currentReaction === 'boop') {
      const recoil = Math.sin(rProgress * Math.PI);
      targetHeadX -= recoil * 0.38;
      targetHeadZ += Math.sin(elapsed * 22) * 0.09 * (1 - rProgress);
      targetBodyPosZ -= recoil * 0.22;
      targetSquashY *= 1 - recoil * 0.12;
    } else if (currentReaction === 'tickle') {
      targetBodyRotZ += Math.sin(elapsed * 28) * 0.22;
      targetBodyRotY += Math.cos(elapsed * 14) * 0.18;
      targetBodyY += Math.abs(Math.sin(elapsed * 19)) * 0.16;
      frX = -1.1 + Math.sin(elapsed * 24) * 0.6;
      flX = -1.1 - Math.sin(elapsed * 24) * 0.6;
      brX = 0.6 + Math.sin(elapsed * 22) * 0.35;
      blX = 0.6 - Math.sin(elapsed * 22) * 0.35;
    } else if (currentReaction === 'hop' || currentReaction === 'play') {
      if (playMoveIndex === 0) {
        // Super-hop with midair 360° joy spin!
        if (rProgress < 0.16) {
          const c = rProgress / 0.16;
          targetBodyY -= c * 0.16;
          targetSquashY *= 1 - c * 0.2;
        } else {
          const air = (rProgress - 0.16) / 0.84;
          const arc = Math.sin(air * Math.PI);
          targetBodyY += arc * 0.96;
          targetBodyRotY += air * Math.PI * 2;
          targetBodyRotX -= arc * 0.22;
          targetSquashY *= 0.9 + arc * 0.26;
          frX = -1.25;
          flX = -1.25;
          brX = 0.72;
          blX = 0.72;
        }
      } else if (playMoveIndex === 1) {
        // Zoomies! Frantic darting wiggle + happy paddling paws
        targetBodyY += Math.abs(Math.sin(elapsed * 18)) * 0.28;
        targetBodyRotZ += Math.sin(elapsed * 22) * 0.24;
        targetBodyRotY += Math.sin(elapsed * 11) * 0.52;
        targetHeadZ += Math.cos(elapsed * 20) * 0.22;
        frX = -1.0 + Math.sin(elapsed * 26) * 0.75;
        flX = -1.0 - Math.sin(elapsed * 26) * 0.75;
        brX = Math.sin(elapsed * 26) * 0.65;
        blX = -Math.sin(elapsed * 26) * 0.65;
      } else {
        // Playful pounce: wiggle-butt windup -> forward joyful leap!
        if (rProgress < 0.34) {
          const w = rProgress / 0.34;
          targetBodyY -= w * 0.18;
          targetBodyRotX += w * 0.2;
          targetBodyRotZ += Math.sin(elapsed * 32) * 0.18;
          targetSquashY *= 1 - w * 0.2;
          frX = -0.35;
          flX = -0.35;
        } else {
          const air = (rProgress - 0.34) / 0.66;
          const arc = Math.sin(air * Math.PI);
          targetBodyY += arc * 0.68;
          targetBodyPosZ += arc * 0.42;
          targetBodyRotX -= arc * 0.28;
          targetSquashY *= 0.94 + arc * 0.2;
          frX = -1.35;
          flX = -1.35;
          brX = 0.85;
          blX = 0.85;
        }
      }
    } else if (currentReaction === 'eat') {
      const chomp = Math.sin(elapsed * 22);
      targetHeadX += chomp * 0.16;
      targetBodyY += Math.abs(chomp) * 0.08;
      targetSquashY *= 0.96 + Math.abs(chomp) * 0.06;
      frX = -0.95;
      flX = -0.95;
    } else if (currentReaction === 'bath') {
      const shake = Math.sin(elapsed * 24);
      targetBodyRotZ += shake * 0.19;
      targetHeadZ += Math.cos(elapsed * 26) * 0.2;
      targetBodyY += Math.abs(shake) * 0.08;
    } else if (currentReaction === 'listen') {
      targetHeadZ = 0.28;
      targetHeadX = -0.06;
      targetBodyY += 0.04;
    } else if (currentReaction === 'talk' || mouthOpen > 0.05) {
      targetHeadX -= mouthOpen * 0.12;
      targetBodyY += mouthOpen * 0.12;
      targetSquashY *= 1 + mouthOpen * 0.07;
    }

    // Step primary spring physics!
    const prevHeadY = headYSpring.value;
    const prevBodyY = bodyYSpring.value;

    const by = bodyYSpring.step(targetBodyY, 210, 14, dt);
    const bry = bodyRotYSpring.step(targetBodyRotY, 150, 13, dt);
    const brz = bodyRotZSpring.step(targetBodyRotZ, 175, 12, dt);
    const brx = bodyRotXSpring.step(targetBodyRotX, 165, 13, dt);
    const bpz = bodyPosZSpring.step(targetBodyPosZ, 160, 14, dt);
    const hx = headXSpring.step(targetHeadX, 200, 13, dt);
    const hy = headYSpring.step(targetHeadY, 190, 13, dt);
    const hz = headZSpring.step(targetHeadZ, 195, 13, dt);
    const sy = THREE.MathUtils.clamp(squashYSpring.step(targetSquashY, 260, 15, dt), 0.74, 1.32);

    // Volume-conserving squash & stretch!
    const sxz = 1 / Math.sqrt(sy);

    bodyPivot.position.set(0, by, bpz);
    bodyPivot.rotation.set(brx, bry, brz);
    bodyPivot.scale.set(sxz, sy, sxz);

    headPivot.rotation.set(hx, hy, hz);

    // Secondary lag springs: hair, rose bun, and bow bounce AFTER head/body move!
    const headVelY = dt > 0 ? (hy - prevHeadY) / dt : 0;
    const bodyVelY = dt > 0 ? (by - prevBodyY) / dt : 0;

    const hairSwayZ = hairSwayZSpring.step(
      THREE.MathUtils.clamp(-brz * 0.35 - headVelY * 0.032, -0.14, 0.14),
      130,
      9,
      dt
    );
    const hairSwayX = hairSwayXSpring.step(
      THREE.MathUtils.clamp(-bodyVelY * 0.045, -0.12, 0.12),
      140,
      9.5,
      dt
    );
    hairGroup.rotation.set(hairSwayX, 0, hairSwayZ);

    const bunBounce = bunJiggleSpring.step(
      THREE.MathUtils.clamp(bodyVelY * 0.06, -0.18, 0.18),
      160,
      8.5,
      dt
    );
    bunGroup.position.y = 0.9 + bunBounce * 0.25;
    bunGroup.rotation.z = -0.2 + hairSwayZ * 1.45;

    const bowFlutter = bowFlutterSpring.step(
      Math.sin(elapsed * 5.2 + brz * 4) * 0.06 + Math.abs(bodyVelY) * 0.05,
      190,
      8,
      dt
    );
    bowGroup.rotation.z = -0.34 + bowFlutter;

    // Hat secondary animations (bouncy tips, radiant halo hover, Rudolph glow, sprout sway, LED pulse & charms!)
    sproutTipGroup.rotation.z = hairSwayZ * 1.8 + Math.sin(elapsed * 5.2) * 0.08;
    sproutTipGroup.rotation.x = hairSwayX * 1.2;
    hpLedMat.color.setHSL(0.52 + Math.sin(elapsed * 2.5) * 0.04, 0.9, 0.65 + Math.sin(elapsed * 4.0) * 0.12);
    santaTipGroup.rotation.z = hairSwayZ * 2.1 + Math.sin(elapsed * 4.5) * 0.08;
    santaTipGroup.rotation.x = hairSwayX * 1.4;
    elfTipGroup.rotation.z = hairSwayZ * 2.5 + Math.sin(elapsed * 6.0) * 0.11;
    witchTipGroup.rotation.z = hairSwayZ * 2.2 + Math.sin(elapsed * 4.8) * 0.09;
    witchTipGroup.rotation.x = hairSwayX * 1.4;
    partyTipPom.rotation.z = hairSwayZ * 2.4 + Math.sin(elapsed * 6.8) * 0.14;
    sakuraTasselGroup.rotation.z = hairSwayZ * 2.8 + Math.sin(elapsed * 5.5) * 0.12;
    hats.halo.position.y = 1.62 + Math.sin(elapsed * 2.8) * 0.065;
    haloRing.rotation.z = elapsed * 0.65;
    rudolphNoseMat.emissiveIntensity = 0.58 + Math.sin(elapsed * 5.2) * 0.34;

    // Articulated paws
    frontRightPaw.rotation.x = damp(frontRightPaw.rotation.x, frX, 12);
    frontRightPaw.rotation.z = damp(frontRightPaw.rotation.z, frZ, 12);
    frontLeftPaw.rotation.x = damp(frontLeftPaw.rotation.x, flX, 12);
    frontLeftPaw.rotation.z = damp(frontLeftPaw.rotation.z, flZ, 12);
    backRightPaw.rotation.x = damp(backRightPaw.rotation.x, brX, 12);
    backLeftPaw.rotation.x = damp(backLeftPaw.rotation.x, blX, 12);

    // Cute single chubby fluffy pom-pom tail bounce & wiggle!
    const wagSpeed =
      pose === 'dance' || currentReaction === 'pet' || mood === 'ecstatic'
        ? 14.0
        : pose === 'sleep'
        ? 0.9
        : 5.5;
    const wagAmp = pose === 'sleep' ? 0.05 : pose === 'dance' ? 0.38 : 0.22;
    tailPivot.rotation.y = Math.sin(elapsed * wagSpeed) * wagAmp;
    tailPivot.rotation.x = -0.06 + Math.cos(elapsed * wagSpeed * 0.5) * 0.12;
    const pomBounce = 1 + Math.sin(elapsed * wagSpeed) * (pose === 'dance' ? 0.14 : 0.07);
    tailPivot.scale.set(1.08 * (2 - pomBounce), 1.05 * pomBounce, 1.0);

    // Expressive eyes
    let desiredEyeTex = eyeTextures.normal;
    if (pose === 'sleep') {
      desiredEyeTex = eyeTextures.sleep;
    } else if (currentReaction === 'pet' || currentReaction === 'eat') {
      desiredEyeTex = eyeTextures.heart;
    } else if (currentReaction === 'tickle' || currentReaction === 'bath' || pose === 'dance') {
      desiredEyeTex = eyeTextures.happy;
    } else if (currentReaction === 'boop') {
      desiredEyeTex = eyeTextures.dizzy;
    } else if (currentReaction === 'hop' || currentReaction === 'play' || currentReaction === 'listen') {
      desiredEyeTex = eyeTextures.surprised;
    } else if (blinkTimer > 0) {
      desiredEyeTex = eyeTextures.blink;
    }

    if (leftEyeMat.map !== desiredEyeTex) {
      leftEyeMat.map = desiredEyeTex;
      rightEyeMat.map = desiredEyeTex;
      leftEyeMat.needsUpdate = true;
      rightEyeMat.needsUpdate = true;
    }

    // Cheeky idle wink on left eye!
    if (idleBehavior === 'wink' && pose !== 'sleep' && currentReaction === 'none' && blinkTimer === 0) {
      if (rightEyeMat.map !== eyeTextures.happy) {
        rightEyeMat.map = eyeTextures.happy;
        rightEyeMat.needsUpdate = true;
      }
    }

    const targetBlush =
      currentReaction === 'pet' || currentReaction === 'tickle' || pose === 'dance' ? 1.0 : 0.88;
    blushMat.opacity = damp(blushMat.opacity, targetBlush, 8);

    // Lip-synced `:3` / open mouth
    const eatChew = currentReaction === 'eat' ? Math.abs(Math.sin(elapsed * 22)) * 0.85 : 0;
    const laughOpen = currentReaction === 'tickle' ? 0.65 + Math.sin(elapsed * 20) * 0.2 : 0;
    const finalMouth = Math.max(mouthOpen, eatChew, laughOpen);

    if (finalMouth > 0.08) {
      wSmileGroup.visible = false;
      openMouthGroup.visible = true;
      openMouthGroup.scale.set(0.74 + finalMouth * 0.42, 0.36 + finalMouth * 0.94, 1);
    } else {
      wSmileGroup.visible = true;
      openMouthGroup.visible = false;
    }
  };

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    outlineCache.forEach((m) => m.dispose());
    toonRamp.dispose();
    plushTex.map.dispose();
    plushTex.bumpMap.dispose();
    hairTexSet.map.dispose();
    hairTexSet.bumpMap.dispose();
    roseBunTex.dispose();
    blushTex.dispose();
    Object.values(eyeTextures).forEach((t) => t.dispose());
  };

  return {
    root,
    bodyPivot,
    headPivot,
    tailPivot,
    frontRightPaw,
    frontLeftPaw,
    backRightPaw,
    backLeftPaw,
    bowGroup,
    mouthAnchor,
    bubbleAnchor,
    interactables,
    setBowColor,
    setHat,
    triggerReaction,
    update,
    dispose,
  };
}
