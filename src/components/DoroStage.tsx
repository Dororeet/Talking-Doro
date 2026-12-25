import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createDoroModel, type DoroRig } from '../game/doroModel';
import { createDoroSwarm, type DoroSwarmController } from '../game/doroSwarm';
import { createCozyRoom, type CozyRoomRig } from '../game/roomScene';
import { type RoomState } from '../game/roomDecor';
import {
  createBeachBallTexture,
  createParticleSpriteTexture,
} from '../game/textures';
import {
  type BowColorId,
  type DoroPose,
  type DoroReaction,
  type FoodId,
  type GameScreenState,
  type HatId,
  type PetMood,
  type TouchZone,
} from '../game/petLogic';

export type StageCommand =
  | { id: number; type: 'reaction'; reaction: DoroReaction; duration?: number }
  | { id: number; type: 'feed'; foodId: FoodId; color: string; accent: string }
  | { id: number; type: 'bath' }
  | { id: number; type: 'play' }
  | { id: number; type: 'burst'; kind: 'heart' | 'star' | 'note' | 'bubble'; count: number }
  | { id: number; type: 'resetCamera' };

interface DoroStageProps {
  screenState: GameScreenState;
  pose: DoroPose;
  mood: PetMood;
  bowColor: BowColorId;
  hat: HatId;
  room: RoomState;
  swarmCount?: number;
  command: StageCommand | null;
  getMouthAmplitude: () => number;
  onTouchDoro: (zone: TouchZone, isRub: boolean) => void;
  onBubbleScreenPos?: (pos: { x: number; y: number; visible: boolean }) => void;
}

interface PoolParticle {
  sprite: THREE.Sprite;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  baseScale: number;
  spin: number;
  kind: 'heart' | 'star' | 'bubble' | 'note' | 'zzz';
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

// Reusable scratch math objects (zero allocations inside tick)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _pointer = new THREE.Vector2();

export function DoroStage({
  screenState,
  pose,
  mood,
  bowColor,
  hat,
  room,
  swarmCount = 0,
  command,
  getMouthAmplitude,
  onTouchDoro,
  onBubbleScreenPos,
}: DoroStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store changing React props in refs so WebGLRenderer NEVER remounts
  const screenStateRef = useRef(screenState);
  const poseRef = useRef(pose);
  const moodRef = useRef(mood);
  const bowRef = useRef(bowColor);
  const hatRef = useRef(hat);
  const roomPropRef = useRef(room);
  const swarmCountRef = useRef(swarmCount);
  const getMouthRef = useRef(getMouthAmplitude);
  const onTouchRef = useRef(onTouchDoro);
  const onBubblePosRef = useRef(onBubbleScreenPos);

  screenStateRef.current = screenState;
  poseRef.current = pose;
  moodRef.current = mood;
  bowRef.current = bowColor;
  hatRef.current = hat;
  roomPropRef.current = room;
  swarmCountRef.current = swarmCount;
  getMouthRef.current = getMouthAmplitude;
  onTouchRef.current = onTouchDoro;
  onBubblePosRef.current = onBubbleScreenPos;

  const commandHandlerRef = useRef<((cmd: StageCommand) => void) | null>(null);
  const rigRef = useRef<DoroRig | null>(null);
  const roomRigRef = useRef<CozyRoomRig | null>(null);
  const swarmRef = useRef<DoroSwarmController | null>(null);
  const swarmCameraPullRef = useRef<((count: number) => void) | null>(null);

  useEffect(() => {
    rigRef.current?.setBowColor(bowColor);
  }, [bowColor]);

  useEffect(() => {
    rigRef.current?.setHat(hat);
  }, [hat]);

  useEffect(() => {
    roomRigRef.current?.applyRoom(room);
  }, [room]);

  useEffect(() => {
    if (swarmRef.current) {
      swarmRef.current.setSwarmCount(swarmCount);
      if (swarmCount > 0) swarmRef.current.cheer();
    }
    swarmCameraPullRef.current?.(swarmCount);
  }, [swarmCount]);

  useEffect(() => {
    if (command && commandHandlerRef.current) {
      commandHandlerRef.current(command);
    }
  }, [command]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(1, container.clientWidth || window.innerWidth || 800);
    const height = Math.max(1, container.clientHeight || window.innerHeight || 600);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      });
    } catch (err) {
      console.error('WebGL init failed:', err);
      setContextLost(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl(renderer.getContext());
    renderer.setClearColor(0xf6edf3, 1);
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    // Scene & Fog matched to soft sunlit pastel sky/wall
    const scene = new THREE.Scene();
    const bgDay = new THREE.Color(0xf6edf3);
    const bgSleep = new THREE.Color(0x28233a);
    const bgDance = new THREE.Color(0x3a2a54);
    scene.background = bgDay.clone();
    scene.fog = new THREE.Fog(0xf6edf3, 12, 26);

    // Studio environment map scaled gently so pastel materials keep rich saturation
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      scene.environmentIntensity = 0.24;
      pmrem.dispose();
    } catch (err) {
      console.warn('RoomEnvironment skipped:', err);
    }

    // Camera framed for 3/4 view showing Doro's full lounging body, paws, tail, rose bun & bow
    const getResponsiveFov = (aspect: number) => (aspect < 1 ? Math.min(68, 38 / Math.max(0.55, aspect * 0.92)) : 38);
    const camera = new THREE.PerspectiveCamera(getResponsiveFov(width / height), width / height, 0.1, 45);
    const titleCamPos = new THREE.Vector3(-0.95, 2.08, 6.25);
    const titleTarget = new THREE.Vector3(-0.52, 0.96, -0.15);
    const playCamPos = new THREE.Vector3(0.65, 2.24, 6.1);
    const playTarget = new THREE.Vector3(0.08, 0.96, -0.15);
    const swarmCamPos = new THREE.Vector3(0.6, 2.82, 8.0);
    const ultraCamPos = new THREE.Vector3(0.4, 3.42, 9.75);
    const swarmTarget = new THREE.Vector3(0.0, 0.88, -0.25);

    camera.position.copy(screenStateRef.current === 'title' ? titleCamPos : playCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(screenStateRef.current === 'title' ? titleTarget : playTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 11.2;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minAzimuthAngle = -Math.PI * 0.65;
    controls.maxAzimuthAngle = Math.PI * 0.65;
    controls.update();

    let camTransitionActive = false;
    let camTargetPos = playCamPos.clone();
    let camTargetLook = playTarget.clone();
    let lastScreenState = screenStateRef.current;

    controls.addEventListener('start', () => {
      camTransitionActive = false;
    });

    // Studio 3-point warm/cool lighting rig (balanced so toon Doro glows marshmallow white & room stays cozy!)
    const hemi = new THREE.HemisphereLight(0xf2f4ff, 0xe8ccba, 0.82);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.12);
    keyLight.position.set(-4.2, 6.8, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    const sd = 5.5;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf0b5e0, 0.42);
    rimLight.position.set(4.0, 3.8, -3.5);
    scene.add(rimLight);

    // Room & Character
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const room = createCozyRoom(maxAniso);
    room.applyRoom(roomPropRef.current);
    roomRigRef.current = room;
    scene.add(room.group);

    const doro = createDoroModel();
    doro.setBowColor(bowRef.current);
    doro.setHat(hatRef.current);
    scene.add(doro.root);
    rigRef.current = doro;

    const swarm = createDoroSwarm();
    swarm.setSwarmCount(swarmCountRef.current);
    scene.add(swarm.root);
    swarmRef.current = swarm;

    swarmCameraPullRef.current = (count: number) => {
      if (screenStateRef.current !== 'playing') return;
      camTransitionActive = true;
      if (count >= 48) {
        camTargetPos.copy(ultraCamPos);
        camTargetLook.copy(swarmTarget);
      } else if (count >= 12) {
        camTargetPos.copy(swarmCamPos);
        camTargetLook.copy(swarmTarget);
      } else {
        camTargetPos.copy(playCamPos);
        camTargetLook.copy(playTarget);
      }
    };

    // -----------------------------------------------------------------------
    // Interactive 3D Props: Bouncing Beach Ball + Flying Snack Treat
    // -----------------------------------------------------------------------
    const ballTex = createBeachBallTexture();
    const ballGeo = new THREE.SphereGeometry(0.38, 20, 18);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.05,
    });
    const toyBall = new THREE.Mesh(ballGeo, ballMat);
    toyBall.visible = false;
    toyBall.castShadow = !isSoftwareGl;
    scene.add(toyBall);

    let ballActiveTimer = 0;
    const ballPos = new THREE.Vector3(1.5, 0.38, 1.0);
    const ballVel = new THREE.Vector3();

    const snackGroup = new THREE.Group();
    snackGroup.visible = false;
    const snackMainMat = new THREE.MeshStandardMaterial({ color: 0xff9638, roughness: 0.42 });
    const snackAccentMat = new THREE.MeshStandardMaterial({ color: 0x4e9c53, roughness: 0.55 });
    const snackSphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), snackMainMat);
    const snackLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), snackAccentMat);
    snackLeaf.position.set(0.06, 0.26, 0);
    snackLeaf.rotation.z = -0.45;
    snackGroup.add(snackSphere, snackLeaf);
    scene.add(snackGroup);

    let snackFlight = -1; // 0..1 while flying to Doro's mouth

    // -----------------------------------------------------------------------
    // Zero-GC Pooled Particle Ring Buffer (Hearts, Stars, Bubbles, Notes, Zzz)
    // -----------------------------------------------------------------------
    const particleTextures = {
      heart: createParticleSpriteTexture('heart'),
      star: createParticleSpriteTexture('star'),
      bubble: createParticleSpriteTexture('bubble'),
      note: createParticleSpriteTexture('note'),
      zzz: createParticleSpriteTexture('zzz'),
    };
    const pool: PoolParticle[] = [];
    const poolSize = 36;
    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.SpriteMaterial({
        map: particleTextures.heart,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      pool.push({
        sprite,
        active: false,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        baseScale: 0.4,
        spin: 0,
        kind: 'heart',
      });
    }
    let poolCursor = 0;

    const spawnParticle = (
      kind: PoolParticle['kind'],
      originX: number,
      originY: number,
      originZ: number,
      spread = 0.7,
      scale = 0.42
    ) => {
      const p = pool[poolCursor];
      poolCursor = (poolCursor + 1) % poolSize;
      p.active = true;
      p.kind = kind;
      p.life = 0;
      p.maxLife = kind === 'bubble' ? 1.8 + Math.random() * 0.8 : 1.0 + Math.random() * 0.45;
      p.vx = (Math.random() - 0.5) * spread;
      p.vy = kind === 'bubble' ? 0.8 + Math.random() * 0.7 : 0.9 + Math.random() * 0.55;
      p.vz = (Math.random() - 0.5) * spread * 0.7;
      p.baseScale = scale * (0.8 + Math.random() * 0.45);
      p.spin = (Math.random() - 0.5) * 2;
      p.sprite.material.map = particleTextures[kind];
      p.sprite.material.opacity = 1;
      p.sprite.position.set(originX, originY, originZ);
      p.sprite.scale.setScalar(0.1);
      p.sprite.visible = true;
    };

    const spawnBurst = (kind: PoolParticle['kind'], count: number, centerY = 1.65) => {
      for (let i = 0; i < count; i++) {
        spawnParticle(
          kind,
          (Math.random() - 0.5) * 1.1,
          centerY + (Math.random() - 0.5) * 0.6,
          0.35 + (Math.random() - 0.5) * 0.6,
          kind === 'bubble' ? 1.5 : 1.2,
          kind === 'bubble' ? 0.48 : 0.36
        );
      }
    };

    // Expose command dispatcher to React
    commandHandlerRef.current = (cmd) => {
      if (cmd.type === 'reaction') {
        doro.triggerReaction(cmd.reaction, cmd.duration ?? 0.9);
        if (cmd.reaction !== 'none' && cmd.reaction !== 'listen') swarm.cheer();
      } else if (cmd.type === 'feed') {
        snackMainMat.color.set(cmd.color);
        snackAccentMat.color.set(cmd.accent);
        snackFlight = 0;
        snackGroup.visible = true;
        doro.triggerReaction('eat', 1.35);
        swarm.cheer();
      } else if (cmd.type === 'bath') {
        doro.triggerReaction('bath', 1.4);
        spawnBurst('bubble', 16, 1.15);
        swarm.cheer();
      } else if (cmd.type === 'play') {
        ballActiveTimer = 3.2;
        toyBall.visible = true;
        ballPos.set(1.65, 2.2, 1.45);
        ballVel.set(-1.35, 1.2, -0.7);
        doro.triggerReaction('play', 1.1);
        spawnBurst('star', 8, 1.5);
        swarm.cheer();
      } else if (cmd.type === 'burst') {
        spawnBurst(cmd.kind, cmd.count, cmd.kind === 'bubble' ? 1.2 : 1.75);
        if (cmd.count >= 6) swarm.cheer();
      } else if (cmd.type === 'resetCamera') {
        camTransitionActive = true;
        camTargetPos.copy(
          swarmCountRef.current >= 36
            ? ultraCamPos
            : swarmCountRef.current >= 8
            ? swarmCamPos
            : playCamPos
        );
        camTargetLook.copy(swarmCountRef.current >= 8 ? swarmTarget : playTarget);
      }
    };

    // -----------------------------------------------------------------------
    // Pointer Raycasting on Layer 1 for Petting/Rubbing/Tapping Doro!
    // -----------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let lookTargetX = 0;
    let lookTargetY = 0;
    let pointerDown = false;
    let downX = 0;
    let downY = 0;
    let dragDist = 0;
    let lastRubTime = 0;
    let rubbingZone: TouchZone | null = null;

    const getNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return _pointer;
    };

    const pickZone = (clientX: number, clientY: number): TouchZone | null => {
      raycaster.setFromCamera(getNDC(clientX, clientY), camera);
      const hits = raycaster.intersectObjects(doro.interactables, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.touchZone as TouchZone) ?? 'head';
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDown = true;
      downX = ev.clientX;
      downY = ev.clientY;
      dragDist = 0;
      const zone = pickZone(ev.clientX, ev.clientY);
      if (zone) {
        rubbingZone = zone;
        if (screenStateRef.current === 'playing') {
          controls.enabled = false;
        }
      } else {
        rubbingZone = null;
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const ndc = getNDC(ev.clientX, ev.clientY);
      lookTargetX = THREE.MathUtils.clamp(ndc.x, -1, 1);
      lookTargetY = THREE.MathUtils.clamp(-ndc.y, -1, 1);

      if (pointerDown) {
        const dx = ev.clientX - downX;
        const dy = ev.clientY - downY;
        dragDist = Math.hypot(dx, dy);

        // Rubbing Doro's head smoothly triggers purring & hearts!
        if (
          screenStateRef.current === 'playing' &&
          rubbingZone === 'head' &&
          dragDist > 18 &&
          performance.now() - lastRubTime > 480
        ) {
          lastRubTime = performance.now();
          doro.triggerReaction('pet', 0.85);
          spawnBurst('heart', 4, 1.9);
          onTouchRef.current('head', true);
        }
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (pointerDown && dragDist < 12 && rubbingZone && screenStateRef.current === 'playing') {
        const zone = rubbingZone;
        if (zone === 'head') {
          doro.triggerReaction('pet', 0.85);
          spawnBurst('heart', 5, 1.95);
        } else if (zone === 'face') {
          doro.triggerReaction('boop', 0.75);
          spawnBurst('star', 4, 1.35);
        } else if (zone === 'tummy') {
          doro.triggerReaction('tickle', 0.95);
          spawnBurst('note', 4, 1.25);
        } else {
          doro.triggerReaction('hop', 0.8);
          spawnBurst('star', 5, 0.8);
        }
        onTouchRef.current(zone, false);
        swarm.cheer();
      }
      pointerDown = false;
      rubbingZone = null;
      controls.enabled = true;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = getResponsiveFov(camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch (err) {
        console.warn('Shader precompile skipped:', err);
      }
    }

    // -----------------------------------------------------------------------
    // Render Loop (paced with afterDraw on software WebGL!)
    // -----------------------------------------------------------------------
    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let elapsed = 0;
    let ambientTimer = 0;
    let lastBubbleEmit = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl?.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      const sState = screenStateRef.current;
      const curPose = poseRef.current;

      if (sState !== lastScreenState) {
        lastScreenState = sState;
        camTransitionActive = true;
        if (sState === 'title') {
          camTargetPos.copy(titleCamPos);
          camTargetLook.copy(titleTarget);
        } else {
          camTargetPos.copy(playCamPos);
          camTargetLook.copy(playTarget);
        }
      }

      if (sState !== 'paused') {
        elapsed += dt;
      }

      // Smooth camera transition from Title -> Playing
      if (camTransitionActive) {
        const k = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(camTargetPos, k);
        controls.target.lerp(camTargetLook, k);
        if (
          camera.position.distanceTo(camTargetPos) < 0.025 &&
          controls.target.distanceTo(camTargetLook) < 0.025
        ) {
          camTransitionActive = false;
        }
      }

      controls.update();

      // Dynamic Lighting & Room Mood (Day / Cozy Bedtime Lamp / Dance Party!)
      const targetBg = curPose === 'sleep' ? bgSleep : curPose === 'dance' ? bgDance : bgDay;
      (scene.background as THREE.Color).lerp(targetBg, 1 - Math.exp(-3.5 * dt));
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }

      const targetHemi = curPose === 'sleep' ? 0.24 : curPose === 'dance' ? 0.42 : 0.82;
      const targetKey = curPose === 'sleep' ? 0.14 : curPose === 'dance' ? 0.5 : 1.12;
      const targetLamp = curPose === 'sleep' ? 2.6 : 0.45;
      hemi.intensity = THREE.MathUtils.damp(hemi.intensity, targetHemi, 4, dt);
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, targetKey, 4, dt);
      room.lampLight.intensity = THREE.MathUtils.damp(room.lampLight.intensity, targetLamp, 4, dt);
      room.lampBulbMat.emissiveIntensity = curPose === 'sleep' ? 1.8 : 0.5;
      room.lampShadeMat.emissiveIntensity = curPose === 'sleep' ? 0.95 : 0.3;
      room.sunBeamMat.opacity = curPose === 'sleep' ? 0.0 : curPose === 'dance' ? 0.03 : 0.1;

      if (curPose === 'dance') {
        room.partyLights[0].intensity = 2.6 + Math.sin(elapsed * 7.5) * 1.1;
        room.partyLights[1].intensity = 2.6 + Math.cos(elapsed * 7.5) * 1.1;
        room.partyLights[0].position.x = Math.sin(elapsed * 2.5) * 3.2;
        room.partyLights[1].position.x = -Math.sin(elapsed * 2.5) * 3.2;
      } else {
        room.partyLights[0].intensity = THREE.MathUtils.damp(room.partyLights[0].intensity, 0, 6, dt);
        room.partyLights[1].intensity = THREE.MathUtils.damp(room.partyLights[1].intensity, 0, 6, dt);
      }

      // Ambient particles for Sleep (Zzz) and Dance (Music Notes)
      if (sState === 'playing') {
        ambientTimer += dt;
        if (curPose === 'sleep' && ambientTimer > 0.95) {
          ambientTimer = 0;
          spawnParticle('zzz', 0.45, 1.55, 0.45, 0.25, 0.42);
        } else if (curPose === 'dance' && ambientTimer > 0.42) {
          ambientTimer = 0;
          spawnParticle('note', (Math.random() - 0.5) * 1.8, 1.45, 0.35, 0.6, 0.38);
        }
      }

      // Update Doro articulated 3D rig
      const mouthOpen = sState === 'playing' ? getMouthRef.current() : 0;
      doro.update({
        dt: sState === 'paused' ? 0 : dt,
        elapsed,
        pose: sState === 'title' ? 'chill' : curPose,
        mood: moodRef.current,
        mouthOpen,
        lookTargetX,
        lookTargetY,
      });

      room.update(elapsed, sState === 'title' ? 'chill' : curPose);

      swarm.update(
        sState === 'paused' ? 0 : dt,
        elapsed,
        sState === 'title' ? 'chill' : curPose,
        lookTargetX
      );

      // Keep contact shadow anchored smoothly beneath Doro's bounce
      const doroHopScale = THREE.MathUtils.clamp(1 - doro.bodyPivot.position.y * 0.4, 0.55, 1.08);
      room.contactShadow.scale.setScalar(doroHopScale);

      // Update flying snack arc
      if (snackFlight >= 0) {
        snackFlight += dt * 1.55;
        doro.mouthAnchor.getWorldPosition(_v3B);
        _v3A.set(0.0, 0.7, 3.1);
        const t = Math.min(1, snackFlight);
        snackGroup.position.lerpVectors(_v3A, _v3B, t);
        snackGroup.position.y += Math.sin(t * Math.PI) * 1.15;
        snackGroup.rotation.y += dt * 7;
        snackGroup.scale.setScalar(1 - t * 0.55);
        if (snackFlight >= 1) {
          snackFlight = -1;
          snackGroup.visible = false;
          spawnBurst('star', 6, _v3B.y);
        }
      }

      // Update bouncing pastel beach ball
      if (ballActiveTimer > 0) {
        ballActiveTimer -= dt;
        ballVel.y -= 9.5 * dt;
        ballPos.addScaledVector(ballVel, dt);
        if (ballPos.y < 0.38) {
          ballPos.y = 0.38;
          ballVel.y = Math.abs(ballVel.y) * 0.74;
          ballVel.x *= 0.94;
          ballVel.z *= 0.94;
        }
        if (Math.abs(ballPos.x) > 2.6) ballVel.x *= -0.85;
        if (ballPos.z < -2.1 || ballPos.z > 2.4) ballVel.z *= -0.85;
        toyBall.position.copy(ballPos);
        toyBall.rotation.x += ballVel.z * dt * 2.5;
        toyBall.rotation.z -= ballVel.x * dt * 2.5;
        if (ballActiveTimer <= 0) toyBall.visible = false;
      }

      // Update pooled particles
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        const progress = p.life / p.maxLife;
        if (progress >= 1) {
          p.active = false;
          p.sprite.visible = false;
          continue;
        }
        p.sprite.position.x += p.vx * dt;
        p.sprite.position.y += p.vy * dt;
        p.sprite.position.z += p.vz * dt;
        if (p.kind === 'bubble') {
          p.vx += Math.sin(elapsed * 4 + i) * 0.3 * dt;
        } else {
          p.vy -= 0.45 * dt;
        }
        const grow = progress < 0.2 ? progress / 0.2 : 1;
        const fade = progress > 0.65 ? 1 - (progress - 0.65) / 0.35 : 1;
        p.sprite.scale.setScalar(p.baseScale * grow * (0.9 + progress * 0.25));
        p.sprite.material.opacity = fade;
        p.sprite.material.rotation += p.spin * dt;
      }

      renderer.render(scene, camera);

      // Project Doro's speech bubble anchor safely (throttled ~12Hz to avoid React churn)
      if (onBubblePosRef.current && now - lastBubbleEmit > 80) {
        lastBubbleEmit = now;
        doro.bubbleAnchor.getWorldPosition(_v3A);
        _v3A.project(camera);
        const visible = _v3A.z >= -1 && _v3A.z <= 1;
        const w = mountRef.current?.clientWidth || window.innerWidth;
        const h = mountRef.current?.clientHeight || window.innerHeight;
        onBubblePosRef.current({
          x: ((_v3A.x + 1) / 2) * w,
          y: ((-_v3A.y + 1) / 2) * h,
          visible,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      controls.dispose();
      doro.dispose();
      swarm.dispose();
      room.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      ballTex.dispose();
      snackSphere.geometry.dispose();
      snackLeaf.geometry.dispose();
      snackMainMat.dispose();
      snackAccentMat.dispose();
      Object.values(particleTextures).forEach((t) => t.dispose());
      pool.forEach((p) => p.sprite.material.dispose());
      envTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rigRef.current = null;
      roomRigRef.current = null;
      swarmRef.current = null;
      swarmCameraPullRef.current = null;
      commandHandlerRef.current = null;
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f6edf3]">
      <div
        ref={mountRef}
        data-testid="doro-canvas-mount"
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f6edf3]/95 p-6 text-center">
          <div className="doro-card max-w-sm rounded-3xl p-6">
            <img
              src="/assets/aistudio/Doro_chilling_3_2db328d9.png"
              alt="Doro chilling"
              className="mx-auto mb-3 h-28 w-28 object-contain"
            />
            <h2 className="font-display text-xl font-bold">Restoring 3D View</h2>
            <p className="mt-1 text-sm text-[#614c69]">
              Doro is stretching while WebGL wakes back up.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="doro-btn font-display mt-4 rounded-xl border-2 border-[#2b1b2e] bg-[#f7b3d6] px-5 py-2 text-sm font-bold shadow-[0_3px_0_#2b1b2e] cursor-pointer"
            >
              Reload
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
