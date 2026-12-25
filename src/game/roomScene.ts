import * as THREE from 'three';
import {
  createContactShadowTexture,
  createFabricTextures,
  createLeafTexture,
  createPosterFallbackTexture,
  createRugTextures,
  createWallpaperTexture,
  createWindowSkyTexture,
  createWoodFloorTextures,
} from './textures';
import {
  createThemedFloorTexture,
  createThemedRugTexture,
  createThemedSkyTexture,
  createThemedWallTexture,
} from './roomThemes';
import { createRoomDecorCollection } from './roomDecorMeshes';
import {
  type RoomFloorId,
  type RoomRugId,
  type RoomSkyId,
  type RoomState,
  type RoomWallId,
} from './roomDecor';

export interface CozyRoomRig {
  group: THREE.Group;
  lampBulbMat: THREE.MeshStandardMaterial;
  lampShadeMat: THREE.MeshStandardMaterial;
  lampLight: THREE.PointLight;
  partyLights: THREE.PointLight[];
  sunBeamMat: THREE.MeshBasicMaterial;
  contactShadow: THREE.Mesh;
  applyRoom: (room: RoomState) => void;
  update: (elapsed: number, pose: 'chill' | 'idle' | 'dance' | 'sleep') => void;
  dispose: () => void;
}

function createDustMoteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
  g.addColorStop(0.4, 'rgba(255, 232, 185, 0.45)');
  g.addColorStop(1, 'rgba(255, 232, 185, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.35, 'rgba(235, 245, 255, 0.85)');
  g.addColorStop(1, 'rgba(215, 235, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(16, 16, 15, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
  g.addColorStop(0.45, 'rgba(255, 250, 245, 0.25)');
  g.addColorStop(1, 'rgba(255, 250, 245, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds Doro's AAA sunlit living room diorama:
 * - Crown molding, paneled wainscoting, thick baseboards, sculpted trim
 * - Rounded piped sofa cushions with draped pastel knit blanket throw
 * - Window curtains with tie-back sashes & sill succulent pot
 * - Live-swappable HD themes (5 walls, 4 floors, 4 rugs, 4 window skies)
 * - 24 toggleable composite animated 3D room accessories (each w/ 3 variants)
 * - Floating golden sunlit dust motes
 */
export function createCozyRoom(maxAnisotropy: number): CozyRoomRig {
  const group = new THREE.Group();
  group.name = 'cozy_room';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Floor (HD 1024px wood planks w/ bump + satin wax roughness!)
  const floorTex = createWoodFloorTextures(maxAnisotropy);
  track(floorTex.map);
  track(floorTex.bumpMap);
  track(floorTex.roughnessMap);

  const floorGeo = track(new THREE.PlaneGeometry(18, 18));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex.map,
      bumpMap: floorTex.bumpMap,
      bumpScale: 0.028,
      roughnessMap: floorTex.roughnessMap,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.05,
    })
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // HD 1024px circular plush braided rug with tactile knit bump map
  const rugTexSet = createRugTextures(maxAnisotropy);
  track(rugTexSet.map);
  track(rugTexSet.bumpMap);
  const rugGeo = track(new THREE.CircleGeometry(2.65, 64));
  const rugMat = track(
    new THREE.MeshStandardMaterial({
      map: rugTexSet.map,
      bumpMap: rugTexSet.bumpMap,
      bumpScale: 0.028,
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const rug = new THREE.Mesh(rugGeo, rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.022;
  rug.receiveShadow = true;
  group.add(rug);

  // Subtle decorative braided rim around rug
  const rugRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.64, 0.04, 8, 64)),
    track(new THREE.MeshStandardMaterial({ color: 0xfff5fa, roughness: 0.95 }))
  );
  rugRim.rotation.x = Math.PI / 2;
  rugRim.position.y = 0.025;
  group.add(rugRim);

  // Contact shadow disc right beneath Doro
  const shadowTex = track(createContactShadowTexture());
  const shadowGeo = track(new THREE.CircleGeometry(1.48, 32));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.036;
  group.add(contactShadow);

  // Walls + AAA architectural trim (crown molding, chair rail, baseboard, wainscot stiles)
  const wallpaperTex = track(createWallpaperTexture(maxAnisotropy));
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: wallpaperTex,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );
  const wainscotMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6d4e4,
      roughness: 0.76,
      metalness: 0.02,
    })
  );
  const panelBevelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4eaf3,
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  const trimWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xbf9978,
      roughness: 0.56,
      metalness: 0.04,
    })
  );
  const crownMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf6,
      roughness: 0.48,
      metalness: 0.02,
    })
  );

  // Back wall
  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(16, 7.6, 0.25)), wallMat);
  backWall.position.set(0, 3.8, -5.2);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Side walls (open front so orbit controls never block view)
  const leftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.25, 7.6, 13)), wallMat);
  leftWall.position.set(-7.9, 3.8, 1.2);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.25, 7.6, 13)), wallMat);
  rightWall.position.set(7.9, 3.8, 1.2);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Ceiling crown molding cornice
  const backCrown = new THREE.Mesh(track(new THREE.BoxGeometry(16, 0.28, 0.36)), crownMat);
  backCrown.position.set(0, 7.35, -5.06);
  const leftCrown = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.28, 13)), crownMat);
  leftCrown.position.set(-7.76, 7.35, 1.2);
  const rightCrown = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.28, 13)), crownMat);
  rightCrown.position.set(7.76, 7.35, 1.2);
  group.add(backCrown, leftCrown, rightCrown);

  // Corner pilasters for crisp architectural framing
  const pilasterGeo = track(new THREE.BoxGeometry(0.36, 7.5, 0.36));
  const pilasterL = new THREE.Mesh(pilasterGeo, crownMat);
  pilasterL.position.set(-7.7, 3.75, -5.05);
  const pilasterR = new THREE.Mesh(pilasterGeo, crownMat);
  pilasterR.position.set(7.7, 3.75, -5.05);
  group.add(pilasterL, pilasterR);

  // Wainscoting lower panels + chair rail + baseboard + raised panel trim
  const backWainscot = new THREE.Mesh(track(new THREE.BoxGeometry(15.8, 1.38, 0.32)), wainscotMat);
  backWainscot.position.set(0, 0.69, -5.14);
  const rail = new THREE.Mesh(track(new THREE.BoxGeometry(15.8, 0.13, 0.4)), trimWoodMat);
  rail.position.set(0, 1.4, -5.1);
  const baseboard = new THREE.Mesh(track(new THREE.BoxGeometry(15.8, 0.22, 0.42)), crownMat);
  baseboard.position.set(0, 0.11, -5.1);
  group.add(backWainscot, rail, baseboard);

  // Raised wainscot picture-frame panels across back wall
  const panelFrameGeo = track(new THREE.BoxGeometry(1.55, 0.86, 0.04));
  for (let i = -4; i <= 4; i++) {
    const pf = new THREE.Mesh(panelFrameGeo, panelBevelMat);
    pf.position.set(i * 1.72, 0.78, -4.97);
    group.add(pf);
  }

  const leftWainscot = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 1.38, 13)), wainscotMat);
  leftWainscot.position.set(-7.84, 0.69, 1.2);
  const leftRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.13, 13)), trimWoodMat);
  leftRail.position.set(-7.8, 1.4, 1.2);
  const leftBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.22, 13)), crownMat);
  leftBase.position.set(-7.8, 0.11, 1.2);

  const rightWainscot = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 1.38, 13)), wainscotMat);
  rightWainscot.position.set(7.84, 0.69, 1.2);
  const rightRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.13, 13)), trimWoodMat);
  rightRail.position.set(7.8, 1.4, 1.2);
  const rightBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.22, 13)), crownMat);
  rightBase.position.set(7.8, 0.11, 1.2);
  group.add(leftWainscot, leftRail, leftBase, rightWainscot, rightRail, rightBase);

  // -------------------------------------------------------------------------
  // Sunlit Window on Back-Left Wall (w/ curtain tie-backs & sill succulent!)
  // -------------------------------------------------------------------------
  const winGroup = new THREE.Group();
  winGroup.position.set(-3.3, 3.45, -5.02);
  group.add(winGroup);

  const skyTex = track(createWindowSkyTexture());
  const skyMat = track(new THREE.MeshBasicMaterial({ map: skyTex }));
  const skyPane = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 2.55)), skyMat);
  skyPane.position.z = 0.01;
  winGroup.add(skyPane);

  const frameMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 }));
  const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(3.52, 0.2, 0.24)), frameMat);
  topBar.position.set(0, 1.35, 0.06);
  const botSill = new THREE.Mesh(track(new THREE.BoxGeometry(3.75, 0.22, 0.44)), frameMat);
  botSill.position.set(0, -1.35, 0.16);
  const sideBarL = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 2.7, 0.24)), frameMat);
  sideBarL.position.set(-1.66, 0, 0.06);
  const sideBarR = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 2.7, 0.24)), frameMat);
  sideBarR.position.set(1.66, 0, 0.06);
  const mullionV = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.55, 0.12)), frameMat);
  mullionV.position.z = 0.07;
  const mullionH = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.1, 0.12)), frameMat);
  mullionH.position.z = 0.07;
  // Curtain rod w/ brass finials
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe6c178, roughness: 0.26, metalness: 0.82 })
  );
  const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 4.35, 10)), brassMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 1.62, 0.22);
  const finL = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 10, 8)), brassMat);
  finL.position.set(-2.2, 1.62, 0.22);
  const finR = finL.clone();
  finR.position.x = 2.2;
  winGroup.add(topBar, botSill, sideBarL, sideBarR, mullionV, mullionH, rod, finL, finR);

  // Soft pleated pastel curtains + gold tie-back sashes
  const curtainMat = track(new THREE.MeshStandardMaterial({ color: 0xf7dce9, roughness: 0.88 }));
  const curtGeo = track(new THREE.CylinderGeometry(0.24, 0.36, 3.45, 16));
  curtGeo.scale(1.0, 1.0, 0.5);
  const curtL = new THREE.Mesh(curtGeo, curtainMat);
  curtL.position.set(-1.86, -0.1, 0.24);
  const curtR = new THREE.Mesh(curtGeo, curtainMat);
  curtR.position.set(1.86, -0.1, 0.24);
  const sashGeo = track(new THREE.TorusGeometry(0.28, 0.032, 8, 16));
  sashGeo.scale(1.05, 0.85, 0.5);
  const sashL = new THREE.Mesh(sashGeo, brassMat);
  sashL.rotation.x = Math.PI / 2;
  sashL.position.set(-1.86, -0.25, 0.26);
  const sashR = sashL.clone();
  sashR.position.x = 1.86;
  winGroup.add(curtL, curtR, sashL, sashR);

  // Mini window sill succulent pot
  const sillPot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0xffe4d6, roughness: 0.55 }))
  );
  sillPot.position.set(1.12, -1.14, 0.2);
  const sillLeaf = new THREE.Mesh(
    track(new THREE.DodecahedronGeometry(0.14, 0)),
    track(new THREE.MeshStandardMaterial({ color: 0x6ec285, roughness: 0.65 }))
  );
  sillLeaf.position.set(1.12, -0.96, 0.2);
  winGroup.add(sillPot, sillLeaf);

  // Falling 3D snow particles outside the window pane
  const snowCount = 56;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowSways = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = -1.5 + Math.random() * 3.0;
    snowPositions[i * 3 + 1] = -1.2 + Math.random() * 2.4;
    snowPositions[i * 3 + 2] = 0.04;
    snowSpeeds[i] = 0.22 + Math.random() * 0.35;
    snowSways[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowTex = track(createSnowflakeTexture());
  const snowMat = track(
    new THREE.PointsMaterial({
      map: snowTex,
      size: 0.12,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  winGroup.add(snowPoints);

  // Layered soft volumetric sunbeam planes slanting into the room
  const sunBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfff3d1,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const sunBeam = new THREE.Mesh(track(new THREE.PlaneGeometry(3.4, 5.4)), sunBeamMat);
  sunBeam.position.set(-1.55, 2.35, -2.55);
  sunBeam.rotation.set(-0.68, 0.44, 0.1);
  const sunBeam2 = new THREE.Mesh(track(new THREE.PlaneGeometry(2.6, 4.8)), sunBeamMat);
  sunBeam2.position.set(-1.95, 2.05, -2.15);
  sunBeam2.rotation.set(-0.72, 0.36, 0.08);
  group.add(sunBeam, sunBeam2);

  // Floating sunlit golden dust motes
  const dustCount = 46;
  const dustBase = new Float32Array(dustCount * 3);
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const x = -4.2 + ((i * 1.73) % 7.4);
    const y = 0.6 + ((i * 0.91) % 4.3);
    const z = -4.2 + ((i * 1.27) % 5.6);
    dustBase[i * 3] = x;
    dustBase[i * 3 + 1] = y;
    dustBase[i * 3 + 2] = z;
    dustPos[i * 3] = x;
    dustPos[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = z;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustTex = track(createDustMoteTexture());
  const dustMat = track(
    new THREE.PointsMaterial({
      map: dustTex,
      size: 0.16,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // -------------------------------------------------------------------------
  // Framed Wall Portrait of the User's Attached Doro Picture!
  // -------------------------------------------------------------------------
  const frameGroup = new THREE.Group();
  frameGroup.position.set(0.65, 3.45, -5.02);
  group.add(frameGroup);

  const outerFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.84, 1.62, 0.12)), trimWoodMat);
  const goldInlay = new THREE.Mesh(track(new THREE.BoxGeometry(1.66, 1.44, 0.13)), brassMat);
  frameGroup.add(outerFrame, goldInlay);

  const matBoard = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.56, 1.34)),
    track(new THREE.MeshStandardMaterial({ color: 0xfffafd, roughness: 0.9 }))
  );
  matBoard.position.z = 0.068;
  frameGroup.add(matBoard);

  const fallbackPoster = track(createPosterFallbackTexture());
  const posterMat = track(
    new THREE.MeshBasicMaterial({
      map: fallbackPoster,
      transparent: true,
    })
  );
  const posterPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(1.36, 1.14)), posterMat);
  posterPlane.position.z = 0.072;
  frameGroup.add(posterPlane);

  const loader = new THREE.TextureLoader();
  loader.load(
    '/assets/aistudio/Doro_chilling_3_2db328d9.png',
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      posterMat.map = tex;
      posterMat.needsUpdate = true;
      track(tex);
    },
    undefined,
    () => {
      // Keeps stylized procedural Doro fallback gracefully if offline
    }
  );

  // -------------------------------------------------------------------------
  // AAA Ceiling Brass Chandelier with Warm Frosted Glass Globes & Crystals
  // -------------------------------------------------------------------------
  const chandelier = new THREE.Group();
  chandelier.position.set(0, 5.85, -1.8);
  group.add(chandelier);

  const canopy = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.38, 0.08, 20)), brassMat);
  canopy.position.y = 1.45;
  const dropRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 1.35, 10)), brassMat);
  dropRod.position.y = 0.75;
  const hub = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 14, 12)), brassMat);
  const orbitalRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.78, 0.034, 10, 36)), brassMat);
  orbitalRing.rotation.x = Math.PI / 2;
  chandelier.add(canopy, dropRod, hub, orbitalRing);

  const globeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3db,
      emissive: 0xffdca6,
      emissiveIntensity: 0.82,
      roughness: 0.18,
    })
  );
  const crystalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.12,
      transparent: true,
      opacity: 0.88,
    })
  );

  const globeGeo = track(new THREE.SphereGeometry(0.15, 16, 14));
  const crystalGeo = track(new THREE.ConeGeometry(0.045, 0.16, 6));
  crystalGeo.rotateX(Math.PI);

  const globeCount = 5;
  for (let i = 0; i < globeCount; i++) {
    const angle = (i / globeCount) * Math.PI * 2;
    const gx = Math.cos(angle) * 0.78;
    const gz = Math.sin(angle) * 0.78;

    const spoke = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 8)), brassMat);
    spoke.position.set(gx / 2, 0, gz / 2);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = -angle;

    const globe = new THREE.Mesh(globeGeo, globeMat);
    globe.position.set(gx, 0.06, gz);

    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.position.set(gx, -0.16, gz);

    const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.024, 8, 8)), brassMat);
    finial.position.set(gx, -0.06, gz);

    chandelier.add(spoke, globe, crystal, finial);
  }

  const centerCrystal = new THREE.Mesh(crystalGeo, crystalMat);
  centerCrystal.position.y = -0.18;
  centerCrystal.scale.set(1.3, 1.3, 1.3);
  chandelier.add(centerCrystal);

  const chandelierLight = new THREE.PointLight(0xffdfa4, 0.62, 14, 1.3);
  chandelierLight.position.set(0, 5.75, -1.8);
  group.add(chandelierLight);

  // -------------------------------------------------------------------------
  // Plush Rounded Pastel Sofa behind Doro (Piped cushions + Knit blanket!)
  // -------------------------------------------------------------------------
  const sofa = new THREE.Group();
  sofa.position.set(0.2, 0, -3.55);
  group.add(sofa);

  const sofaFabric = createFabricTextures('#c4b2e3');
  track(sofaFabric.map);
  track(sofaFabric.bumpMap);
  const pillowFabric = createFabricTextures('#f0a2c5');
  track(pillowFabric.map);
  track(pillowFabric.bumpMap);

  const sofaMat = track(
    new THREE.MeshStandardMaterial({
      map: sofaFabric.map,
      bumpMap: sofaFabric.bumpMap,
      bumpScale: 0.024,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const cushionPinkMat = track(
    new THREE.MeshStandardMaterial({
      map: pillowFabric.map,
      bumpMap: pillowFabric.bumpMap,
      bumpScale: 0.022,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const pipingMat = track(new THREE.MeshStandardMaterial({ color: 0xe6dbf7, roughness: 0.88 }));

  const sofaBase = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.44, 1.65)), sofaMat);
  sofaBase.position.y = 0.36;
  sofaBase.castShadow = true;
  sofaBase.receiveShadow = true;
  sofa.add(sofaBase);

  // Twin plush seat cushions with soft front bolsters/piping
  const seatGeo = track(new THREE.BoxGeometry(1.94, 0.28, 1.48));
  const seatL = new THREE.Mesh(seatGeo, sofaMat);
  seatL.position.set(-0.99, 0.62, 0.08);
  seatL.castShadow = true;
  seatL.receiveShadow = true;
  const seatR = new THREE.Mesh(seatGeo, sofaMat);
  seatR.position.set(0.99, 0.62, 0.08);
  seatR.castShadow = true;
  seatR.receiveShadow = true;
  sofa.add(seatL, seatR);

  const frontPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 3.92, 10)), pipingMat);
  frontPipe.rotation.z = Math.PI / 2;
  frontPipe.position.set(0, 0.72, 0.8);
  sofa.add(frontPipe);

  // Draped pastel knit blanket throw over right sofa seat corner
  const throwMat = track(new THREE.MeshStandardMaterial({ color: 0xffe4f0, roughness: 0.95 }));
  const throwTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.08, 1.42)), throwMat);
  throwTop.position.set(1.22, 0.77, 0.14);
  throwTop.rotation.y = 0.06;
  const throwDrop = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.52, 0.08)), throwMat);
  throwDrop.position.set(1.26, 0.5, 0.83);
  throwDrop.rotation.x = -0.05;
  sofa.add(throwTop, throwDrop);

  // Blanket fringe tassels along the bottom drop edge
  const tasselGeo = track(new THREE.CylinderGeometry(0.014, 0.026, 0.08, 6));
  const tasselMat = track(new THREE.MeshStandardMaterial({ color: 0xffedf5, roughness: 0.95 }));
  for (let i = 0; i < 7; i++) {
    const tx = 0.86 + i * 0.13;
    const tassel = new THREE.Mesh(tasselGeo, tasselMat);
    tassel.position.set(tx, 0.22, 0.87);
    sofa.add(tassel);
  }

  // Rounded plush back cushions
  const sofaBack = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 1.18, 0.48)), sofaMat);
  sofaBack.position.set(0, 1.12, -0.62);
  sofaBack.castShadow = true;
  sofa.add(sofaBack);
  const backRoll = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 4.35, 14)), sofaMat);
  backRoll.rotation.z = Math.PI / 2;
  backRoll.position.set(0, 1.66, -0.62);
  sofa.add(backRoll);

  // 16 Chesterfield tufted button studs across sofa backrest
  const buttonGeo = track(new THREE.SphereGeometry(0.042, 8, 8));
  buttonGeo.scale(1.0, 1.0, 0.45);
  const buttonMat = track(new THREE.MeshStandardMaterial({ color: 0x937cb0, roughness: 0.7 }));
  const buttonRows = [
    { y: 0.96, xs: [-1.6, -1.14, -0.68, -0.23, 0.23, 0.68, 1.14, 1.6] },
    { y: 1.3, xs: [-1.37, -0.91, -0.45, 0, 0.45, 0.91, 1.37] },
  ];
  buttonRows.forEach(({ y, xs }) => {
    xs.forEach((x) => {
      const btn = new THREE.Mesh(buttonGeo, buttonMat);
      btn.position.set(x, y, -0.37);
      sofa.add(btn);
    });
  });

  // Rounded cylinder armrests
  const armGeo = track(new THREE.BoxGeometry(0.46, 0.86, 1.65));
  const armRollGeo = track(new THREE.CylinderGeometry(0.23, 0.23, 1.65, 14));
  const armL = new THREE.Mesh(armGeo, sofaMat);
  armL.position.set(-2.12, 0.68, 0);
  armL.castShadow = true;
  const armRollL = new THREE.Mesh(armRollGeo, sofaMat);
  armRollL.rotation.x = Math.PI / 2;
  armRollL.position.set(-2.12, 1.1, 0);
  const armR = new THREE.Mesh(armGeo, sofaMat);
  armR.position.set(2.12, 0.68, 0);
  armR.castShadow = true;
  const armRollR = new THREE.Mesh(armRollGeo, sofaMat);
  armRollR.rotation.x = Math.PI / 2;
  armRollR.position.set(2.12, 1.1, 0);
  sofa.add(armL, armRollL, armR, armRollR);

  // Accent throw pillows
  const pillowGeo = track(new THREE.BoxGeometry(0.76, 0.72, 0.24));
  const pillow1 = new THREE.Mesh(pillowGeo, cushionPinkMat);
  pillow1.position.set(-1.42, 1.02, -0.18);
  pillow1.rotation.set(-0.22, 0.25, 0.14);
  const pillow2 = new THREE.Mesh(pillowGeo, cushionPinkMat);
  pillow2.position.set(1.42, 1.02, -0.18);
  pillow2.rotation.set(-0.22, -0.22, -0.12);
  sofa.add(pillow1, pillow2);

  // 4 tapered wooden sofa legs with brass ferrules
  const legGeo = track(new THREE.CylinderGeometry(0.08, 0.055, 0.22, 10));
  [
    [-1.95, 0.11, 0.62],
    [1.95, 0.11, 0.62],
    [-1.95, 0.11, -0.62],
    [1.95, 0.11, -0.62],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, trimWoodMat);
    leg.position.set(lx, ly, lz);
    sofa.add(leg);
  });

  // -------------------------------------------------------------------------
  // Warm Floor Lamp (right side — glows golden during Sleep mode!)
  // -------------------------------------------------------------------------
  const lamp = new THREE.Group();
  lamp.position.set(3.45, 0, -2.95);
  group.add(lamp);

  const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.48, 0.1, 20)), brassMat);
  lampBase.position.y = 0.05;
  const lampPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 12)), brassMat);
  lampPole.position.y = 1.4;

  const lampShadeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff0d9,
      emissive: 0xffd28c,
      emissiveIntensity: 0.35,
      roughness: 0.82,
      side: THREE.DoubleSide,
    })
  );
  const shade = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.36, 0.58, 0.68, 20, 1, true)),
    lampShadeMat
  );
  shade.position.y = 2.86;
  const shadeTrim = new THREE.Mesh(track(new THREE.TorusGeometry(0.58, 0.02, 8, 24)), brassMat);
  shadeTrim.rotation.x = Math.PI / 2;
  shadeTrim.position.y = 2.52;

  const lampBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff7e0,
      emissive: 0xffd578,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    })
  );
  const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 12, 12)), lampBulbMat);
  bulb.position.y = 2.78;
  lamp.add(lampBase, lampPole, shade, shadeTrim, bulb);

  const lampLight = new THREE.PointLight(0xffcb78, 0.45, 10, 1.4);
  lampLight.position.set(3.45, 2.75, -2.7);
  group.add(lampLight);

  // -------------------------------------------------------------------------
  // Potted Indoor Plant (tucked softly left-forward so tree/gifts stay spacious!)
  // -------------------------------------------------------------------------
  const plant = new THREE.Group();
  plant.position.set(-4.2, 0, -1.65);
  group.add(plant);

  const potMat = track(new THREE.MeshStandardMaterial({ color: 0xe3987e, roughness: 0.86 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4a38, roughness: 0.97 }));
  const leafTex = track(createLeafTexture());
  const leafMat = track(
    new THREE.MeshStandardMaterial({
      map: leafTex,
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.02,
    })
  );

  const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.34, 0.72, 16)), potMat);
  pot.position.y = 0.36;
  pot.castShadow = true;
  const potRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.46, 0.06, 8, 20)), potMat);
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.7;
  const soil = new THREE.Mesh(track(new THREE.CircleGeometry(0.42, 16)), soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.68;
  plant.add(pot, potRim, soil);

  const leafGeo = track(new THREE.SphereGeometry(0.32, 12, 10));
  leafGeo.scale(0.85, 0.18, 1.45);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.03, 0.85, 6)), leafMat);
    stem.position.set(Math.cos(angle) * 0.18, 1.05, Math.sin(angle) * 0.18);
    stem.rotation.set(Math.sin(angle) * 0.32, 0, -Math.cos(angle) * 0.32);

    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(angle) * 0.42, 1.45 + (i % 2) * 0.16, Math.sin(angle) * 0.42);
    leaf.rotation.set(0.28, -angle + Math.PI / 2, 0);
    leaf.castShadow = true;
    plant.add(stem, leaf);
  }

  // -------------------------------------------------------------------------
  // Floating Wall Bookshelf (right wall area)
  // -------------------------------------------------------------------------
  const shelf = new THREE.Group();
  shelf.position.set(3.4, 3.25, -4.96);
  group.add(shelf);
  const plank = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.12, 0.56)), trimWoodMat);
  shelf.add(plank);

  const bookColors = [0xf2a2c4, 0x9b8ee0, 0x8cd6be, 0xffd77d, 0xf28fa0];
  bookColors.forEach((col, i) => {
    const h = 0.46 + (i % 3) * 0.1;
    const book = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.14, h, 0.36)),
      track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 }))
    );
    book.position.set(-0.68 + i * 0.16, 0.06 + h / 2, 0);
    shelf.add(book);
  });

  const shelfOrange = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.16, 12, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0xff9d42, roughness: 0.45 }))
  );
  shelfOrange.position.set(0.65, 0.22, 0.04);
  shelf.add(shelfOrange);

  // Side wooden tripod table w/ ceramic saucer, mug, hot cocoa, cinnamon stick, and mini Doro cookies
  const table = new THREE.Group();
  table.position.set(3.35, 0, -0.35);
  group.add(table);
  const tableTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.58, 0.56, 0.08, 22)), trimWoodMat);
  tableTop.position.y = 0.72;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  table.add(tableTop);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const tLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.032, 0.74, 8)), trimWoodMat);
    tLeg.position.set(Math.cos(a) * 0.36, 0.36, Math.sin(a) * 0.36);
    tLeg.rotation.z = Math.cos(a) * 0.12;
    tLeg.rotation.x = -Math.sin(a) * 0.12;
    table.add(tLeg);
  }

  // Ceramic saucer
  const ceramicMat = track(new THREE.MeshStandardMaterial({ color: 0xfff8fb, roughness: 0.22 }));
  const saucer = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.17, 0.025, 18)), ceramicMat);
  saucer.position.set(-0.08, 0.77, 0.06);
  table.add(saucer);

  // Ceramic mug with handle
  const mug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.095, 0.22, 16)), ceramicMat);
  mug.position.set(-0.08, 0.88, 0.06);
  const mugHandle = new THREE.Mesh(track(new THREE.TorusGeometry(0.065, 0.018, 8, 14, Math.PI * 1.3)), ceramicMat);
  mugHandle.position.set(-0.19, 0.88, 0.06);
  mugHandle.rotation.y = Math.PI / 2;
  table.add(mug, mugHandle);

  // Hot cocoa liquid surface
  const cocoaMat = track(new THREE.MeshStandardMaterial({ color: 0x3d2112, roughness: 0.24 }));
  const cocoa = new THREE.Mesh(track(new THREE.CylinderGeometry(0.098, 0.098, 0.02, 16)), cocoaMat);
  cocoa.position.set(-0.08, 0.97, 0.06);
  table.add(cocoa);

  // 3 mini floating marshmallow cubes
  const mallowMat = track(new THREE.MeshStandardMaterial({ color: 0xfffaea, roughness: 0.55 }));
  const mallowGeo = track(new THREE.BoxGeometry(0.036, 0.036, 0.036));
  const m1 = new THREE.Mesh(mallowGeo, mallowMat);
  m1.position.set(-0.11, 0.99, 0.04);
  m1.rotation.set(0.1, 0.2, 0.05);
  const m2 = new THREE.Mesh(mallowGeo, mallowMat);
  m2.position.set(-0.05, 0.99, 0.08);
  m2.rotation.set(-0.08, 0.35, 0.12);
  const m3 = new THREE.Mesh(mallowGeo, mallowMat);
  m3.position.set(-0.08, 0.99, 0.02);
  m3.rotation.set(0.15, -0.25, 0.08);
  table.add(m1, m2, m3);

  // Cinnamon stick resting on mug rim
  const cinnamonMat = track(new THREE.MeshStandardMaterial({ color: 0x6e3a1f, roughness: 0.78 }));
  const cinnamon = new THREE.Mesh(track(new THREE.CylinderGeometry(0.013, 0.013, 0.15, 6)), cinnamonMat);
  cinnamon.position.set(-0.04, 1.01, 0.09);
  cinnamon.rotation.set(0.42, 0.2, -0.32);
  table.add(cinnamon);

  // Plate of mini Doro cookies with royal icing
  const plate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.2, 0.025, 18)), ceramicMat);
  plate.position.set(0.24, 0.77, -0.05);
  const cookieMat = track(new THREE.MeshStandardMaterial({ color: 0xd8a168, roughness: 0.76 }));
  const icingMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
  const cookieBowMat = track(new THREE.MeshStandardMaterial({ color: 0xf58aa8, roughness: 0.4 }));

  const cookieGeo = track(new THREE.CylinderGeometry(0.062, 0.062, 0.018, 14));
  const icingGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 14));
  const cookieBowGeo = track(new THREE.SphereGeometry(0.014, 8, 8));

  // Cookie 1
  const ck1 = new THREE.Mesh(cookieGeo, cookieMat);
  ck1.position.set(0.21, 0.79, -0.07);
  const ic1 = new THREE.Mesh(icingGeo, icingMat);
  ic1.position.set(0.21, 0.8, -0.07);
  const bow1 = new THREE.Mesh(cookieBowGeo, cookieBowMat);
  bow1.position.set(0.21, 0.806, -0.07);
  // Cookie 2
  const ck2 = new THREE.Mesh(cookieGeo, cookieMat);
  ck2.position.set(0.28, 0.79, -0.03);
  ck2.rotation.y = 0.4;
  const ic2 = new THREE.Mesh(icingGeo, icingMat);
  ic2.position.set(0.28, 0.8, -0.03);
  const bow2 = new THREE.Mesh(cookieBowGeo, cookieBowMat);
  bow2.position.set(0.28, 0.806, -0.03);
  table.add(plate, ck1, ic1, bow1, ck2, ic2, bow2);

  // 3 Rising steam particles above the hot cocoa
  const steamTex = track(createSteamTexture());
  const steamGeo = track(new THREE.PlaneGeometry(0.08, 0.14));
  const steamMat = track(
    new THREE.MeshBasicMaterial({
      map: steamTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const steamWisps: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const sw = new THREE.Mesh(steamGeo, steamMat);
    sw.position.set(-0.08, 1.05 + i * 0.08, 0.06);
    table.add(sw);
    steamWisps.push(sw);
  }

  // Party disco point lights (only turned up during Dance mode!)
  const partyPink = new THREE.PointLight(0xff79c6, 0, 12);
  partyPink.position.set(-2.4, 3.6, 1.5);
  const partyLilac = new THREE.PointLight(0x8be9fd, 0, 12);
  partyLilac.position.set(2.4, 3.6, 1.5);
  group.add(partyPink, partyLilac);

  // -------------------------------------------------------------------------
  // ALL 28 Customizable 3D Room Accessories!
  // -------------------------------------------------------------------------
  const decor = createRoomDecorCollection();
  group.add(decor.group);

  // Live theme texture caches (disposed cleanly on unmount)
  const wallCache = new Map<RoomWallId, THREE.CanvasTexture>();
  const floorCache = new Map<RoomFloorId, THREE.CanvasTexture>();
  const rugCache = new Map<RoomRugId, THREE.CanvasTexture>();
  const skyCache = new Map<RoomSkyId, THREE.CanvasTexture>();
  let curWall: RoomWallId | null = null;
  let curFloor: RoomFloorId | null = null;
  let curRug: RoomRugId | null = null;
  let curSky: RoomSkyId | null = null;

  const applyRoom = (room: RoomState) => {
    if (room.wall !== curWall) {
      curWall = room.wall;
      let t = wallCache.get(room.wall);
      if (!t) {
        t = track(createThemedWallTexture(room.wall, maxAnisotropy));
        wallCache.set(room.wall, t);
      }
      wallMat.map = t;
      wallMat.needsUpdate = true;
      wainscotMat.color.set(room.wall === 'midnight' ? 0x3b3559 : room.wall === 'mint' ? 0xc2e2d7 : room.wall === 'tartan' ? 0xc9adb8 : 0xe6d4e4);
    }
    if (room.floor !== curFloor) {
      curFloor = room.floor;
      let t = floorCache.get(room.floor);
      if (!t) {
        t = track(createThemedFloorTexture(room.floor, maxAnisotropy));
        floorCache.set(room.floor, t);
      }
      floorMat.map = t;
      floorMat.needsUpdate = true;
    }
    if (room.rug !== curRug) {
      curRug = room.rug;
      let t = rugCache.get(room.rug);
      if (!t) {
        t = track(createThemedRugTexture(room.rug, maxAnisotropy));
        rugCache.set(room.rug, t);
      }
      rugMat.map = t;
      rugMat.needsUpdate = true;
    }
    if (room.sky !== curSky) {
      curSky = room.sky;
      let t = skyCache.get(room.sky);
      if (!t) {
        t = track(createThemedSkyTexture(room.sky));
        skyCache.set(room.sky, t);
      }
      skyMat.map = t;
      skyMat.needsUpdate = true;
    }
    decor.syncState(room);
  };

  const update = (elapsed: number, pose: 'chill' | 'idle' | 'dance' | 'sleep') => {
    decor.update(elapsed, pose);
    // Gentle sunlit golden dust mote drift
    const arr = dustGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < dustCount; i++) {
      arr[i * 3] = dustBase[i * 3] + Math.sin(elapsed * 0.4 + i * 1.1) * 0.25;
      arr[i * 3 + 1] = dustBase[i * 3 + 1] + Math.sin(elapsed * 0.55 + i * 0.7) * 0.18;
      arr[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(elapsed * 0.35 + i * 0.9) * 0.18;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = pose === 'sleep' ? 0.28 : pose === 'dance' ? 0.55 : 0.72;

    // Falling snow inside window pane
    const snowArr = snowGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < snowCount; i++) {
      snowArr[i * 3 + 1] -= snowSpeeds[i] * 0.016;
      snowArr[i * 3] += Math.sin(elapsed * 1.2 + snowSways[i]) * 0.003;
      if (snowArr[i * 3 + 1] < -1.25) {
        snowArr[i * 3 + 1] = 1.25;
        snowArr[i * 3] = -1.5 + Math.random() * 3.0;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // Rising cocoa steam wisps
    steamWisps.forEach((sw, idx) => {
      const cycle = (elapsed * 0.55 + idx * 0.33) % 1.0;
      sw.position.y = 1.03 + cycle * 0.26;
      sw.position.x = -0.08 + Math.sin(elapsed * 1.5 + idx * 2.0) * 0.02;
      sw.rotation.z = Math.sin(elapsed + idx) * 0.15;
      const sMat = sw.material as THREE.MeshBasicMaterial;
      sMat.opacity = Math.sin(cycle * Math.PI) * 0.42;
    });

    // Subtle gentle chandelier sway
    chandelier.rotation.y = Math.sin(elapsed * 0.25) * 0.025;
  };

  const dispose = () => {
    decor.dispose();
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    lampBulbMat,
    lampShadeMat,
    lampLight,
    partyLights: [partyPink, partyLilac],
    sunBeamMat,
    contactShadow,
    applyRoom,
    update,
    dispose,
  };
}
