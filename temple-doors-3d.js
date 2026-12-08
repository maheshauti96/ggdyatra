/**
 * ============================================================================
 * GGD YATRA 2027 — THREE.JS 3D GOLDEN TEMPLE DOORS & FLAMING TORCHES REVEAL
 * ============================================================================
 * Features:
 * - Thick 3D hinged double golden temple doors with real-time Sobel PBR Normal
 *   & Roughness maps derived from bespoke embossed Vaishnava gold relief art
 * - Procedural PMREM sanctuary environment reflections for authentic 24K gold sheen
 * - Carved rough dark temple stone archway & flanking pillars with bump maps
 * - 4 3D forged-bronze wall torches (Mashals) with custom GLSL volumetric FBM
 *   flames, soft halos, 160 swirling GPU ember particles & dancing PointLights
 * - True 3D inward door swing + golden darshan light shaft + camera walk-through
 *   revealing the live website directly through the transparent opening (alpha:true)
 * - Clean GPU resource disposal once opened + window.replayTempleDoors() support
 */

import * as THREE from "./assets/vendor/three.module.min.js";

const DOOR_TEXTURE_URL = "assets/images/golden-temple-door.jpg?v=1";
const AUTO_OPEN_DELAY_MS = 2350; // Alive firelight gaze before doors begin swinging open
const SWING_DURATION_MS = 2500;  // Weighty, majestic inward swing + walk-through

/* --------------------------------------------------------------------------
   GLSL SHADER: VOLUMETRIC FLICKERING TEMPLE TORCH FIRE
   -------------------------------------------------------------------------- */
const FIRE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FIRE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = p * 2.05 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 3.4 + uSeed * 17.3;

    // Strong organic wind sway + turbulent lateral flame licking
    float nFlow = fbm(vec2(uv.x * 2.4 + uSeed, uv.y * 3.2 - t * 1.45));
    float nFine = fbm(vec2(uv.x * 5.2 - uSeed * 1.7, uv.y * 6.4 - t * 2.55));
    float turb = nFlow * 0.62 + nFine * 0.38;

    float sway = sin(t * 1.65 + uv.y * 5.2) * 0.14 * pow(uv.y, 1.2);
    float lickWarp = (nFlow - 0.5) * 0.68 * pow(uv.y, 0.85) + (nFine - 0.5) * 0.28 * uv.y;
    float x = (uv.x - 0.5 + sway + lickWarp) * 2.35;
    float y = uv.y;

    // Natural flickering torch flame envelope with wispy licking upper tongues
    float widthCurve = mix(0.76, 0.06, pow(clamp(y, 0.0, 1.0), 0.78));
    float baseRound = smoothstep(0.0, 0.14, y);
    float dist = abs(x) / max(widthCurve, 0.05);
    float shape = (1.0 - dist * dist) * baseRound * (1.0 - smoothstep(0.56, 0.98, y));

    // Carve bold ragged flame tongues & detached wispy tips
    float flame = shape + (turb - 0.46) * 0.98 * (1.0 - y * 0.38);
    float alpha = smoothstep(0.16, 0.62, flame);
    if (alpha < 0.01) discard;

    // Photorealistic fire color ramp: smoky crimson-orange outer -> vivid amber -> hot gold base core
    vec3 deepCrimson = vec3(0.68, 0.06, 0.00);
    vec3 fieryOrange = vec3(0.98, 0.30, 0.02);
    vec3 amberGold   = vec3(1.00, 0.66, 0.08);
    vec3 whiteCore   = vec3(1.00, 0.95, 0.72);

    float coreMask = smoothstep(0.58, 1.05, flame) * (1.0 - smoothstep(0.08, 0.46, y));
    vec3 col = mix(deepCrimson, fieryOrange, smoothstep(0.16, 0.42, flame));
    col = mix(col, amberGold, smoothstep(0.42, 0.74, flame));
    col = mix(col, whiteCore, coreMask);

    // Soft top & side fade with calibrated additive energy so 3 crossed quads never blow out flat white
    alpha *= (1.0 - smoothstep(0.80, 1.0, y));
    gl_FragColor = vec4(col * 0.64, alpha * 0.82);
  }
`;

/* --------------------------------------------------------------------------
   GLSL SHADER: RISING GLOWING FIRE EMBERS
   -------------------------------------------------------------------------- */
const EMBER_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute vec3 aOrigin;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vLife;
  varying float vFlicker;

  void main() {
    float life = fract(aPhase + uTime * aSpeed);
    vLife = life;

    vec3 pos = aOrigin;
    // Rising thermal column with organic spiral curl
    float curlX = sin(uTime * 2.2 + aPhase * 28.0 + life * 7.5) * (0.14 + life * 0.42);
    float curlZ = cos(uTime * 1.9 + aPhase * 19.0 + life * 6.0) * (0.12 + life * 0.25);
    pos.x += curlX;
    pos.y += life * 3.1;
    pos.z += curlZ;

    vFlicker = 0.65 + 0.35 * sin(uTime * 14.0 + aPhase * 60.0);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float sizeFade = sin(life * 3.14159265);
    gl_PointSize = aSize * sizeFade * uPixelRatio * (180.0 / max(-mvPos.z, 1.0));
  }
`;

const EMBER_FRAGMENT_SHADER = /* glsl */ `
  varying float vLife;
  varying float vFlicker;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;

    float glow = pow(1.0 - d * 2.0, 1.8);
    vec3 col = mix(vec3(1.0, 0.88, 0.48), vec3(1.0, 0.34, 0.04), clamp(vLife * 1.25, 0.0, 1.0));
    float alpha = glow * sin(vLife * 3.14159265) * vFlicker;
    gl_FragColor = vec4(col * 1.4, alpha);
  }
`;

/* --------------------------------------------------------------------------
   GLSL SHADER: RADIANT GOLDEN DARSHAN LIGHT BEAM POURING FROM OPENING SEAM
   -------------------------------------------------------------------------- */
const SEAM_GLOW_FRAGMENT_SHADER = /* glsl */ `
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - vec2(0.5);
    // Bright vertical slit fading softly outward into warm golden aura
    float horiz = exp(-abs(p.x) * 7.5);
    float vert  = exp(-abs(p.y) * 2.4);
    float radial = exp(-length(p * vec2(1.6, 1.0)) * 3.6);
    float shimmer = 0.92 + 0.08 * sin(uTime * 4.2 + p.y * 8.0);
    float glow = (horiz * vert * 0.85 + radial * 0.65) * uIntensity * shimmer;

    vec3 col = mix(vec3(1.0, 0.62, 0.14), vec3(1.0, 0.96, 0.82), clamp(glow, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(glow, 0.0, 0.92));
  }
`;

/* --------------------------------------------------------------------------
   PROCEDURAL PBR UTILITIES (SOBEL NORMAL + ROUGHNESS + STONE + ENVIRONMENT)
   -------------------------------------------------------------------------- */
function createHalfDoorPBRMaps(image, side) {
  const halfW = Math.floor(image.naturalWidth / 2);
  const fullH = image.naturalHeight;
  const texW = 512;
  const texH = 1024;

  // 1. Albedo Canvas (Left or Right half of the symmetrical golden door)
  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = texW;
  albedoCanvas.height = texH;
  const ctx = albedoCanvas.getContext("2d", { willReadFrequently: true });
  const sx = side === "left" ? 0 : halfW;
  ctx.drawImage(image, sx, 0, halfW, fullH, 0, 0, texW, texH);

  // Subtle warm antique gold contrast enhancement + crisp edge framing
  const srcData = ctx.getImageData(0, 0, texW, texH);
  const px = srcData.data;

  // Build grayscale heightfield for Sobel Normal + Roughness maps
  const gray = new Float32Array(texW * texH);
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = texW;
  roughCanvas.height = texH;
  const roughCtx = roughCanvas.getContext("2d");
  const roughImg = roughCtx.createImageData(texW, texH);
  const rpx = roughImg.data;

  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    const lum = (0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]) / 255;
    gray[i] = lum;

    // Bright embossed gold & pearls -> glossy smooth (roughness ~0.20)
    // Dark recessed carvings -> rougher antique patina (roughness ~0.68)
    const roughVal = Math.round(THREE.MathUtils.clamp(0.72 - lum * 0.52, 0.16, 0.78) * 255);
    rpx[p] = roughVal;
    rpx[p + 1] = roughVal;
    rpx[p + 2] = roughVal;
    rpx[p + 3] = 255;
  }
  roughCtx.putImageData(roughImg, 0, 0);

  // 2. Sobel Normal Map Canvas
  const normCanvas = document.createElement("canvas");
  normCanvas.width = texW;
  normCanvas.height = texH;
  const normCtx = normCanvas.getContext("2d");
  const normImg = normCtx.createImageData(texW, texH);
  const npx = normImg.data;
  const strength = 3.2;

  for (let y = 0; y < texH; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(texH - 1, y + 1);
    for (let x = 0; x < texW; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(texW - 1, x + 1);

      const tl = gray[ym * texW + xm];
      const t  = gray[ym * texW + x];
      const tr = gray[ym * texW + xp];
      const l  = gray[y * texW + xm];
      const r  = gray[y * texW + xp];
      const bl = gray[yp * texW + xm];
      const b  = gray[yp * texW + x];
      const br = gray[yp * texW + xp];

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * texW + x) * 4;
      npx[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
      npx[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      npx[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      npx[idx + 3] = 255;
    }
  }
  normCtx.putImageData(normImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const normalMap = new THREE.CanvasTexture(normCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  return { map, normalMap, roughnessMap };
}

function createProceduralStoneTextures() {
  const size = 512;
  const colCanvas = document.createElement("canvas");
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  // Deep ancient weathered South Indian temple granite (dark obsidian-charcoal base)
  cCtx.fillStyle = "#0c0908";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#525252";
  bCtx.fillRect(0, 0, size, size);

  // Rugged irregular temple stone boulders & rough hand-hewn masonry reliefs
  let rng = 1337;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };

  for (let i = 0; i < 140; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 22 + rand() * 58;
    const ry = 14 + rand() * 38;
    const shade = 12 + Math.floor(rand() * 18);
    const bVal = 70 + Math.floor(rand() * 125);

    cCtx.fillStyle = `rgba(${shade + 4}, ${shade + 1}, ${shade - 1}, 0.78)`;
    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.65)`;

    cCtx.beginPath();
    bCtx.beginPath();
    const verts = 7;
    for (let v = 0; v < verts; v++) {
      const ang = (v / verts) * Math.PI * 2;
      const jit = 0.72 + rand() * 0.48;
      const px = cx + Math.cos(ang) * rx * jit;
      const py = cy + Math.sin(ang) * ry * jit;
      if (v === 0) {
        cCtx.moveTo(px, py);
        bCtx.moveTo(px, py);
      } else {
        cCtx.lineTo(px, py);
        bCtx.lineTo(px, py);
      }
    }
    cCtx.closePath();
    bCtx.closePath();
    cCtx.fill();
    bCtx.fill();
  }

  // Deep dark fractured stone crevices & rough weathered rock grain
  for (let i = 0; i < 65; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.strokeStyle = "rgba(3, 2, 2, 0.85)";
    cCtx.lineWidth = 1.2 + rand() * 2.8;
    bCtx.strokeStyle = "rgba(10, 10, 10, 0.9)";
    bCtx.lineWidth = 2 + rand() * 3.5;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 46;
      y += (rand() - 0.5) * 32;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.stroke();
    bCtx.stroke();
  }

  // Fine chiseled granite crystal pits & warm soot-darkened rock texture
  for (let i = 0; i < 6200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.8 + rand() * 3.6;
    const bright = rand() > 0.54;
    cCtx.fillStyle = bright ? "rgba(48, 36, 26, 0.16)" : "rgba(3, 2, 2, 0.34)";
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = bright ? "rgba(235, 235, 235, 0.22)" : "rgba(12, 12, 12, 0.3)";
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
  map.repeat.set(2.2, 3.2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.MirroredRepeatWrapping;
  bumpMap.repeat.set(2.2, 3.2);

  return { map, bumpMap };
}

function createWarmGlowSpriteTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, "rgba(255, 232, 160, 0.95)");
  grad.addColorStop(0.28, "rgba(255, 138, 28, 0.55)");
  grad.addColorStop(0.62, "rgba(190, 48, 8, 0.18)");
  grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSanctuaryEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x160a06);

  // Warm sanctuary reflections for gold PBR metallic glints
  const makePanel = (color, intensity, pos, scale) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(scale[0], scale[1]),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };

  makePanel(0xff9b35, 3.4, [-6, 1.5, 4], [4, 7]);
  makePanel(0xff9b35, 3.4, [6, 1.5, 4], [4, 7]);
  makePanel(0xffe1a0, 2.2, [0, 6, 5], [9, 4]);
  makePanel(0xc8741e, 1.8, [0, -5, 4], [8, 4]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt;
}

/* --------------------------------------------------------------------------
   3D TEMPLE WALL TORCH (MASHAL) BUILDER
   -------------------------------------------------------------------------- */
function createTempleTorch(side, pos, glowTex, seed, scale = 1.0) {
  const group = new THREE.Group();
  group.position.set(pos.x, pos.y, pos.z);
  group.scale.setScalar(scale);

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x24170c,
    metalness: 0.74,
    roughness: 0.48
  });

  const ironBracketMat = new THREE.MeshStandardMaterial({
    color: 0x17100b,
    metalness: 0.65,
    roughness: 0.62
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc2892c,
    metalness: 0.88,
    roughness: 0.32
  });

  // Heavy forged iron wall bracket anchored deep into the carved stone corridor wall
  const mountArm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.065, 0.065), ironBracketMat);
  mountArm.position.set(side * 0.28, -0.34, -0.04);
  group.add(mountArm);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.018, 8, 16), ironBracketMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(side * 0.05, -0.34, -0.02);
  group.add(collarRing);

  // Angled forged-bronze torch staff leaning gracefully inward toward the doorway
  const staffPivot = new THREE.Group();
  staffPivot.rotation.z = side * 0.17;
  staffPivot.rotation.x = 0.06;
  group.add(staffPivot);

  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.03, 1.02, 14), bronzeMat);
  staff.position.y = -0.34;
  staffPivot.add(staff);

  // Brass decorative collar ring below the oil chalice
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.02, 10, 20), goldTrimMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.07;
  staffPivot.add(ring);

  // Handcrafted curved temple mashal chalice (LatheGeometry lotus-flared fire bowl)
  const chaliceProfile = [
    new THREE.Vector2(0.045, 0.06),
    new THREE.Vector2(0.085, 0.10),
    new THREE.Vector2(0.125, 0.18),
    new THREE.Vector2(0.168, 0.27),
    new THREE.Vector2(0.186, 0.32),
    new THREE.Vector2(0.158, 0.33),
    new THREE.Vector2(0.120, 0.22)
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(chaliceProfile, 22), bronzeMat);
  staffPivot.add(cup);

  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.174, 0.016, 10, 24), goldTrimMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = 0.318;
  staffPivot.add(cupRim);

  // Glowing hot ember coals nestled inside the fire bowl
  const emberBed = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xff8e1a })
  );
  emberBed.scale.set(1, 0.42, 1);
  emberBed.position.y = 0.31;
  staffPivot.add(emberBed);

  // Volumetric Crossed GLSL Flame Quads rising naturally upward from the cup
  const flameAnchor = new THREE.Group();
  flameAnchor.position.set(side * -0.055, 0.78, 0.02);
  group.add(flameAnchor);

  const fireUniforms = {
    uTime: { value: 0 },
    uSeed: { value: seed }
  };

  const fireMat = new THREE.ShaderMaterial({
    vertexShader: FIRE_VERTEX_SHADER,
    fragmentShader: FIRE_FRAGMENT_SHADER,
    uniforms: fireUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  const flameGeo = new THREE.PlaneGeometry(0.96, 1.54);
  const flameA = new THREE.Mesh(flameGeo, fireMat);
  const flameB = new THREE.Mesh(flameGeo, fireMat);
  flameB.rotation.y = Math.PI * 0.35;
  const flameC = new THREE.Mesh(flameGeo, fireMat);
  flameC.rotation.y = -Math.PI * 0.35;
  flameAnchor.add(flameA, flameB, flameC);

  // Soft fiery amber atmospheric glow around the blazing torch
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xff7b1c,
    transparent: true,
    opacity: 0.76,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(2.35, 2.55, 1);
  halo.position.set(0, -0.08, 0.06);
  flameAnchor.add(halo);

  // Dynamic flickering PointLight illuminating gold door reliefs & rugged dark stone corridor
  const baseIntensity = 18.5 * scale;
  const light = new THREE.PointLight(0xff7d1a, baseIntensity, 10.0, 1.72);
  light.position.set(side * -0.28, 0.76, 0.44);
  group.add(light);

  return {
    group,
    light,
    halo,
    fireUniforms,
    seed,
    baseIntensity,
    baseLightPos: light.position.clone(),
    flameWorldOrigin: new THREE.Vector3(pos.x + side * -0.06 * scale, pos.y + 0.42 * scale, pos.z + 0.04)
  };
}

/* --------------------------------------------------------------------------
   MAIN CONTROLLER: MOUNT, ANIMATE, SWING OPEN & DISPOSE CLEANLY
   -------------------------------------------------------------------------- */
class GoldenTempleDoorsExperience {
  constructor(overlayEl, canvasEl) {
    this.overlay = overlayEl;
    this.canvas = canvasEl;
    this.disposed = false;
    this.rafId = 0;
    this.phase = "waiting"; // waiting -> swinging -> done
    this.swingStartTime = 0;
    this.autoTimer = null;
    this.startClock = performance.now();
    this.torches = [];
    this.resourcesToDispose = [];
  }

  async start() {
    this.overlay.hidden = false;
    this.overlay.classList.remove("is-fading", "is-done");
    this.overlay.style.opacity = "1";
    document.body.classList.add("doors-active");
    document.body.classList.remove("is-revealed");

    // 1. Load bespoke golden temple door artwork first (fallback smoothly if unavailable)
    let doorImage = null;
    try {
      doorImage = await this.loadImage(DOOR_TEXTURE_URL);
    } catch (_) {
      doorImage = null;
    }

    if (this.disposed) return;

    // 2. Initialize WebGLRenderer with alpha:true so the live site reveals right through the opening doors!
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance"
      });
    } catch (_) {
      this.finishImmediately();
      return;
    }

    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    // 3. Scene, Camera & Sanctuary Reflections
    this.scene = new THREE.Scene();
    this.envRT = buildSanctuaryEnvMap(renderer);
    this.scene.environment = this.envRT.texture;

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 50);
    this.updateCameraBasePosition();
    this.camera.position.set(0, 0.04, this.cameraStartZ);
    this.camera.lookAt(0, 0, 0);

    // Moody dark sanctuary ambient + focused golden front key light so 24K doors pop vividly against rugged dark granite
    const ambient = new THREE.AmbientLight(0x281409, 0.82);
    const keyFill = new THREE.SpotLight(0xffd690, 32, 18, Math.PI * 0.34, 0.72, 1.15);
    keyFill.position.set(0, 1.8, 7.6);
    keyFill.target.position.set(0, 0, 0);
    this.scene.add(ambient, keyFill, keyFill.target);

    // 4. Build Dark Carved Stone Temple Corridor & Surround (masks outside the 4.48 x 6.0 doorway)
    this.buildStoneSurround();

    // 5. Build Thick 3D Hinged Golden Double Doors with real-time PBR Normal & Roughness maps
    this.buildGoldenDoors(doorImage);

    // 6. Build 4 Flanking 3D Wall Torches arranged along the stone corridor in true 3D perspective
    const glowTex = createWarmGlowSpriteTexture();
    this.resourcesToDispose.push(glowTex);

    const torchSpecs = [
      // Front (outer) torches mounted along the nearer corridor stone walls
      { side: -1, pos: { x: -2.74, y:  0.84, z: 1.92 }, seed: 1.1, scale: 1.12 },
      { side:  1, pos: { x:  2.74, y:  0.84, z: 1.92 }, seed: 6.2, scale: 1.12 },
      // Back (inner) torches mounted deeper beside the golden temple doors
      { side: -1, pos: { x: -2.48, y: -0.08, z: 0.52 }, seed: 3.7, scale: 0.88 },
      { side:  1, pos: { x:  2.48, y: -0.08, z: 0.52 }, seed: 8.9, scale: 0.88 }
    ];

    torchSpecs.forEach((spec) => {
      const torch = createTempleTorch(spec.side, spec.pos, glowTex, spec.seed, spec.scale);
      this.scene.add(torch.group);
      this.torches.push(torch);
    });

    // 7. Build GPU Swirling Fire Embers across all 4 torches
    this.buildEmberParticles();

    // 8. Build Radiant Golden Darshan Light Beam pouring from the parting door seam
    this.seamGlowUniforms = {
      uIntensity: { value: 0.0 },
      uTime: { value: 0.0 }
    };
    const seamMat = new THREE.ShaderMaterial({
      vertexShader: FIRE_VERTEX_SHADER,
      fragmentShader: SEAM_GLOW_FRAGMENT_SHADER,
      uniforms: this.seamGlowUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.seamGlowMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.6), seamMat);
    this.seamGlowMesh.position.set(0, 0, -0.35);
    this.scene.add(this.seamGlowMesh);

    // Bind responsive resize & tap-to-open interactions
    this.onResize = () => this.handleResize();
    window.addEventListener("resize", this.onResize);

    this.onCanvasClick = (e) => {
      if (e.target && e.target.closest && e.target.closest("[data-skip-doors]")) return;
      this.triggerSwingOpen();
    };
    this.overlay.addEventListener("click", this.onCanvasClick);

    const skipBtn = this.overlay.querySelector("[data-skip-doors]");
    if (skipBtn) {
      this.onSkipClick = (e) => {
        e.stopPropagation();
        this.finishImmediately();
      };
      skipBtn.addEventListener("click", this.onSkipClick);
      this.skipBtn = skipBtn;
    }

    // Optional preview parameter (?doors=hold or ?doors=mid) for design inspection; normal loads auto-open
    const doorsMode = new URLSearchParams(window.location.search).get("doors");
    this.previewMode = doorsMode === "hold" || doorsMode === "mid" ? doorsMode : null;
    if (this.previewMode === "mid") {
      this.phase = "preview-mid";
      const hint = this.overlay.querySelector(".doors-hint");
      if (hint) hint.classList.add("is-hidden");
      document.body.classList.add("is-revealed");
    } else if (this.previewMode !== "hold") {
      // Auto-swing doors open after admiring the living torchlit gold doors
      this.autoTimer = setTimeout(() => this.triggerSwingOpen(), AUTO_OPEN_DELAY_MS);
    }

    // Start 60fps render loop
    this.animate();
  }

  loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  updateCameraBasePosition() {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    // Keep all 4 receding corridor torches + full 4.48x6.0 golden doors framed cleanly on desktop and mobile!
    if (aspect < 0.72) {
      this.camera.fov = 52;
      this.cameraStartZ = 15.2;
      this.cameraPreSwingZ = 13.0;
    } else if (aspect < 1.15) {
      this.camera.fov = 46;
      this.cameraStartZ = 9.8;
      this.cameraPreSwingZ = 8.8;
    } else {
      this.camera.fov = 42;
      this.cameraStartZ = 8.55;
      this.cameraPreSwingZ = 7.75;
    }
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  handleResize() {
    if (!this.renderer || !this.camera || this.disposed) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.updateCameraBasePosition();
    if (this.emberUniforms) {
      this.emberUniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
    }
  }

  buildStoneSurround() {
    const stoneTex = createProceduralStoneTextures();
    this.resourcesToDispose.push(stoneTex.map, stoneTex.bumpMap);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.34,
      roughness: 0.94,
      metalness: 0.04
    });

    const doorW = 4.48;
    const doorH = 6.0;
    const wallDepth = 1.2;

    // 4 massive opaque stone slabs forming the sanctum wall around the transparent doorway opening
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(18, 24, wallDepth), stoneMat);
    leftWall.position.set(-(doorW / 2) - 9, 0, -0.2);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(18, 24, wallDepth), stoneMat);
    rightWall.position.set(doorW / 2 + 9, 0, -0.2);

    const topLintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 2.4, 12, wallDepth), stoneMat);
    topLintel.position.set(0, doorH / 2 + 6, -0.2);

    const bottomFloor = new THREE.Mesh(new THREE.BoxGeometry(doorW + 2.4, 12, wallDepth), stoneMat);
    bottomFloor.position.set(0, -(doorH / 2) - 6, -0.2);

    // 3D Carved Stone Corridor side walls flaring slightly from the door jambs outward past the camera
    const sideCorridorGeo = new THREE.BoxGeometry(0.95, 12.5, 14.8);
    const leftCorridor = new THREE.Mesh(sideCorridorGeo, stoneMat);
    leftCorridor.position.set(-3.78, 0.2, 7.25);
    leftCorridor.rotation.y = -0.08;

    const rightCorridor = new THREE.Mesh(sideCorridorGeo, stoneMat);
    rightCorridor.position.set(3.78, 0.2, 7.25);
    rightCorridor.rotation.y = 0.08;

    // Continuous rough carved granite temple floor & ceiling extending past the mobile camera
    const corridorFloor = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.6, 15.2), stoneMat);
    corridorFloor.position.set(0, -(doorH / 2) - 0.3, 7.45);

    const corridorCeiling = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.8, 15.2), stoneMat);
    corridorCeiling.position.set(0, doorH / 2 + 0.52, 7.45);

    // Ornate carved stone inner jamb moldings + brass lintel trim framing the golden doors
    const jambGeo = new THREE.BoxGeometry(0.36, doorH + 0.44, 0.56);
    const leftJamb = new THREE.Mesh(jambGeo, stoneMat);
    leftJamb.position.set(-(doorW / 2) - 0.18, 0, 0.22);

    const rightJamb = new THREE.Mesh(jambGeo, stoneMat);
    rightJamb.position.set(doorW / 2 + 0.18, 0, 0.22);

    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.72, 0.38, 0.62), stoneMat);
    topTrim.position.set(0, doorH / 2 + 0.19, 0.24);

    const goldBevelMat = new THREE.MeshStandardMaterial({
      color: 0xa67422,
      metalness: 0.88,
      roughness: 0.3
    });
    const innerGoldFrameTop = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.14, 0.09, 0.32), goldBevelMat);
    innerGoldFrameTop.position.set(0, doorH / 2 + 0.03, 0.14);

    this.scene.add(
      leftWall,
      rightWall,
      topLintel,
      bottomFloor,
      leftCorridor,
      rightCorridor,
      corridorFloor,
      corridorCeiling,
      leftJamb,
      rightJamb,
      topTrim,
      innerGoldFrameTop
    );
  }

  buildGoldenDoors(doorImage) {
    const leafW = 2.236;
    const leafH = 5.98;
    const leafD = 0.26;

    const edgeGoldMat = new THREE.MeshStandardMaterial({
      color: 0xc88d28,
      metalness: 0.92,
      roughness: 0.26,
      envMapIntensity: 1.4
    });

    const backGoldMat = new THREE.MeshStandardMaterial({
      color: 0x5c3912,
      metalness: 0.78,
      roughness: 0.44
    });

    const buildLeaf = (side) => {
      let frontMat;
      if (doorImage) {
        const pbr = createHalfDoorPBRMaps(doorImage, side);
        this.resourcesToDispose.push(pbr.map, pbr.normalMap, pbr.roughnessMap);
        frontMat = new THREE.MeshStandardMaterial({
          map: pbr.map,
          normalMap: pbr.normalMap,
          normalScale: new THREE.Vector2(1.6, 1.6),
          roughnessMap: pbr.roughnessMap,
          roughness: 0.86,
          metalness: 0.72,
          envMapIntensity: 1.45
        });
      } else {
        frontMat = edgeGoldMat;
      }

      // BoxGeometry material order: +X, -X, +Y, -Y, +Z (front), -Z (back)
      const mats = [edgeGoldMat, edgeGoldMat, edgeGoldMat, edgeGoldMat, frontMat, backGoldMat];
      const geo = new THREE.BoxGeometry(leafW, leafH, leafD);
      const mesh = new THREE.Mesh(geo, mats);
      // Offset mesh relative to outer hinge pivot so rotation.y swings from outer jamb edge!
      mesh.position.x = side === "left" ? leafW / 2 : -leafW / 2;
      mesh.position.z = -leafD / 2;

      const pivot = new THREE.Group();
      pivot.position.set(side === "left" ? -2.24 : 2.24, 0, 0.08);
      pivot.add(mesh);

      return pivot;
    };

    this.leftDoorPivot = buildLeaf("left");
    this.rightDoorPivot = buildLeaf("right");
    this.scene.add(this.leftDoorPivot, this.rightDoorPivot);

    // Hairline dark seam backing behind closed doors (fades out immediately once swing starts)
    this.seamBackMat = new THREE.MeshBasicMaterial({
      color: 0x0c0503,
      transparent: true,
      opacity: 1
    });
    this.seamBack = new THREE.Mesh(new THREE.PlaneGeometry(4.56, 6.1), this.seamBackMat);
    this.seamBack.position.set(0, 0, -0.45);
    this.scene.add(this.seamBack);
  }

  buildEmberParticles() {
    const count = 220;
    const positions = new Float32Array(count * 3);
    const origins = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const torch = this.torches[i % this.torches.length];
      const o = torch.flameWorldOrigin;
      origins[i * 3]     = o.x + (Math.random() - 0.5) * 0.24;
      origins[i * 3 + 1] = o.y + Math.random() * 0.15;
      origins[i * 3 + 2] = o.z + (Math.random() - 0.5) * 0.22;

      positions[i * 3]     = origins[i * 3];
      positions[i * 3 + 1] = origins[i * 3 + 1];
      positions[i * 3 + 2] = origins[i * 3 + 2];

      sizes[i]  = 0.16 + Math.random() * 0.34;
      phases[i] = Math.random();
      speeds[i] = 0.16 + Math.random() * 0.22;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aOrigin", new THREE.BufferAttribute(origins, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));

    this.emberUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: EMBER_VERTEX_SHADER,
      fragmentShader: EMBER_FRAGMENT_SHADER,
      uniforms: this.emberUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.embers = new THREE.Points(geo, mat);
    this.embers.frustumCulled = false;
    this.scene.add(this.embers);
  }

  triggerSwingOpen() {
    if ((this.phase !== "waiting" && this.phase !== "preview-mid") || this.disposed) return;
    clearTimeout(this.autoTimer);
    this.phase = "swinging";
    this.swingStartTime = performance.now();

    const hint = this.overlay.querySelector(".doors-hint");
    if (hint) hint.classList.add("is-hidden");
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());

    const now = performance.now();
    const elapsedSec = (now - this.startClock) * 0.001;

    // 1. Animate all 4 living GLSL flames + dancing PointLights + ember particles
    for (let i = 0; i < this.torches.length; i++) {
      const t = this.torches[i];
      t.fireUniforms.uTime.value = elapsedSec;

      const s = t.seed;
      const flicker =
        1.0 +
        0.18 * Math.sin(elapsedSec * 9.7 + s) +
        0.12 * Math.sin(elapsedSec * 16.3 + s * 2.1) +
        0.07 * Math.cos(elapsedSec * 27.1 + s * 3.4);

      t.light.intensity = t.baseIntensity * flicker;
      t.light.position.x = t.baseLightPos.x + Math.sin(elapsedSec * 8.1 + s) * 0.04;
      t.light.position.y = t.baseLightPos.y + Math.cos(elapsedSec * 11.4 + s) * 0.04;
      t.halo.material.opacity = THREE.MathUtils.clamp(0.74 * flicker, 0.5, 0.96);
    }

    if (this.emberUniforms) {
      this.emberUniforms.uTime.value = elapsedSec;
    }
    if (this.seamGlowUniforms) {
      this.seamGlowUniforms.uTime.value = elapsedSec;
    }

    // 2. Phase choreography
    if (this.phase === "preview-mid") {
      const midAngle = 0.72;
      this.leftDoorPivot.rotation.y = midAngle;
      this.rightDoorPivot.rotation.y = -midAngle;
      if (this.seamBack) this.seamBack.visible = false;
      this.seamGlowUniforms.uIntensity.value = 0.72;
      this.camera.position.set(0, 0.02, THREE.MathUtils.lerp(this.cameraPreSwingZ, 1.45, 0.34));
      this.camera.lookAt(0, 0, -2.5);
    } else if (this.phase === "waiting") {
      // Gentle cinematic dolly-in toward the closed torchlit golden doors
      const waitT =
        this.previewMode === "hold"
          ? 0.32
          : Math.min(1, (now - this.startClock) / AUTO_OPEN_DELAY_MS);
      const smooth = waitT * waitT * (3 - 2 * waitT);
      this.camera.position.z = THREE.MathUtils.lerp(this.cameraStartZ, this.cameraPreSwingZ, smooth);
      this.camera.position.x = Math.sin(elapsedSec * 0.6) * 0.035;
      this.camera.position.y = 0.04 + Math.cos(elapsedSec * 0.5) * 0.025;
      this.camera.lookAt(0, 0, 0);
    } else if (this.phase === "swinging") {
      const rawT = Math.min(1, (now - this.swingStartTime) / SWING_DURATION_MS);

      // Weighty antique temple door ease-in-out curve
      const doorEase =
        rawT < 0.5
          ? 4 * rawT * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      // Doors swing INWARD (-Z direction on outer hinges, matching frames 00:03 -> 00:06!)
      // Left pivot at x=-2.24: positive rotation.y swings the inner edge (+X) inward toward -Z!
      // Right pivot at x=+2.24: negative rotation.y swings the inner edge (-X) inward toward -Z!
      const maxAngle = 1.46; // ~84 degrees inward
      this.leftDoorPivot.rotation.y = doorEase * maxAngle;
      this.rightDoorPivot.rotation.y = -doorEase * maxAngle;

      // Immediately dissolve opaque seam blocker so live website illuminates through the parting gap!
      if (this.seamBackMat) {
        this.seamBackMat.opacity = Math.max(0, 1 - rawT * 8.5);
        if (this.seamBackMat.opacity <= 0.01) this.seamBack.visible = false;
      }

      // Radiant golden darshan glow pours out through the opening seam, then melts cleanly away
      const glowBell = Math.sin(Math.min(1, rawT * 1.15) * Math.PI);
      this.seamGlowUniforms.uIntensity.value = glowBell * 1.05;

      // Trigger Cover Hero typography rise as the doors swing halfway open!
      if (rawT > 0.32 && !document.body.classList.contains("is-revealed")) {
        document.body.classList.add("is-revealed");
      }

      // Fade out skip button cleanly during the latter half of the swing
      if (rawT > 0.58 && this.skipBtn) {
        this.skipBtn.classList.add("is-hidden");
      }

      // Camera glides gracefully forward right through the open golden temple doorway
      const camEase = Math.pow(rawT, 1.55);
      this.camera.position.z = THREE.MathUtils.lerp(this.cameraPreSwingZ, 1.45, camEase);
      this.camera.position.x *= 0.92;
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 0, 0.08);
      this.camera.lookAt(0, 0, -2.5);

      // Smooth final dissolve as camera clears the threshold
      if (rawT > 0.72) {
        const fade = (rawT - 0.72) / 0.28;
        this.overlay.style.opacity = String(Math.max(0, 1 - fade));
      }

      if (rawT >= 1) {
        this.finishImmediately();
        return;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  finishImmediately() {
    if (this.disposed) return;
    this.disposed = true;
    clearTimeout(this.autoTimer);
    cancelAnimationFrame(this.rafId);

    document.body.classList.remove("has-intro", "doors-active");
    document.body.classList.add("is-revealed");

    this.overlay.classList.add("is-done");
    this.overlay.hidden = true;
    this.overlay.style.opacity = "0";

    if (this.onResize) window.removeEventListener("resize", this.onResize);
    if (this.onCanvasClick) this.overlay.removeEventListener("click", this.onCanvasClick);
    if (this.skipBtn && this.onSkipClick) {
      this.skipBtn.removeEventListener("click", this.onSkipClick);
    }

    // Free all WebGL GPU memory cleanly so scrolling stays 100% silky
    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
    }
    this.resourcesToDispose.forEach((res) => res && res.dispose && res.dispose());
    if (this.envRT) this.envRT.dispose();
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}

/* --------------------------------------------------------------------------
   BOOT & GLOBAL REPLAY HOOK
   -------------------------------------------------------------------------- */
let activeExperience = null;

function launchTempleDoors(forceReplay = false) {
  const overlay = document.getElementById("temple-doors-overlay");
  const canvas = document.getElementById("temple-doors-canvas");
  if (!overlay || !canvas) return;

  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const directHashJump = Boolean(window.location.hash && window.location.hash !== "#top");

  if (!forceReplay && (reducedMotion || directHashJump)) {
    document.body.classList.remove("has-intro", "doors-active");
    document.body.classList.add("is-revealed");
    overlay.hidden = true;
    return;
  }

  if (activeExperience) {
    activeExperience.finishImmediately();
    activeExperience = null;
  }

  if (forceReplay) {
    window.scrollTo({ top: 0, behavior: "instant" });
    const hint = overlay.querySelector(".doors-hint");
    if (hint) hint.classList.remove("is-hidden");
    const skipBtn = overlay.querySelector("[data-skip-doors]");
    if (skipBtn) skipBtn.classList.remove("is-hidden");

    // Replace canvas cleanly so a disposed WebGL context never carries stale state on repeat replays
    const freshCanvas = document.createElement("canvas");
    freshCanvas.id = "temple-doors-canvas";
    freshCanvas.className = "temple-doors-canvas";
    canvas.replaceWith(freshCanvas);
    activeExperience = new GoldenTempleDoorsExperience(overlay, freshCanvas);
    activeExperience.start();
    return;
  }

  activeExperience = new GoldenTempleDoorsExperience(overlay, canvas);
  activeExperience.start();
}

window.replayTempleDoors = () => launchTempleDoors(true);

document.addEventListener("DOMContentLoaded", () => {
  launchTempleDoors(false);

  document.querySelectorAll("[data-replay-doors]").forEach((btn) => {
    btn.addEventListener("click", () => launchTempleDoors(true));
  });
});
