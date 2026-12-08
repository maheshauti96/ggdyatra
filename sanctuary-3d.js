/**
 * ============================================================================
 * GGD YATRA 2027 — LIVE THREE.JS SACRED SANCTUARY ATMOSPHERE
 * ============================================================================
 * Enriches the live page seamlessly after the 3D golden temple doors open:
 * 1. Cover Hero WebGL Canvas (#hero-sanctuary-canvas):
 *    - Rotating 3D sacred golden lotus-mandala aura aligned behind the GGD crest
 *    - Volumetric golden darshan sunbeams (god rays) drifting through temple air
 *    - 190 multi-depth rising golden diya sparks & soft foreground bokeh orbs
 *    - Smooth cursor-reactive 3D parallax (desktop) & auto-pause via IntersectionObserver
 * 2. Royal Footer WebGL Canvas (#footer-sanctuary-canvas):
 *    - 90 serene rising golden diya embers & subtle sanctuary warmth (auto-paused offscreen)
 */

import * as THREE from "./assets/vendor/three.module.min.js";

/* --------------------------------------------------------------------------
   GLSL SHADER 1: SACRED GOLDEN LOTUS-MANDALA HALO BEHIND GGD CREST
   -------------------------------------------------------------------------- */
const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MANDALA_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float ang = atan(p.y, p.x);
    float t = uTime;

    // Soft central temple lamp aura behind the circular GGD logo
    float coreGlow = exp(-r * 2.45) * 0.72;

    // Outer rotating fine celestial sun-spokes (24 delicate rays)
    float spokes = pow(0.5 + 0.5 * cos(ang * 24.0 + t * 0.22), 5.0);
    float spokeMask = smoothstep(0.22, 0.44, r) * (1.0 - smoothstep(0.58, 0.98, r));

    // Inner counter-rotating 16-petal temple lotus filigree ring
    float petalWave = 0.46 + 0.045 * cos(ang * 16.0 - t * 0.34);
    float petalRing = exp(-abs(r - petalWave) * 58.0) * 0.85;

    // Outer filigree bead halo ring
    float outerRing = exp(-abs(r - 0.61) * 72.0) * (0.45 + 0.35 * cos(ang * 32.0 + t * 0.28));

    // Inner luminous bezel ring hugging the logo edge
    float innerHalo = exp(-abs(r - 0.33) * 32.0) * 0.55;

    // Gentle breathing shimmer
    float pulse = 0.92 + 0.08 * sin(t * 1.45);
    float intensity = (coreGlow * 0.78 + spokes * spokeMask * 0.28 + petalRing * 0.44 + outerRing * 0.34 + innerHalo * 0.5) * pulse;

    // Smooth radial fade to pure zero well before quad edge
    intensity *= smoothstep(1.0, 0.52, r);

    vec3 deepGold   = vec3(0.82, 0.44, 0.08);
    vec3 royalGold  = vec3(1.00, 0.78, 0.30);
    vec3 warmIvory  = vec3(1.00, 0.96, 0.80);

    vec3 col = mix(deepGold, royalGold, smoothstep(0.08, 0.52, intensity));
    col = mix(col, warmIvory, smoothstep(0.52, 0.98, intensity));

    gl_FragColor = vec4(col * clamp(intensity * 0.85, 0.0, 0.92), 1.0);
  }
`;

/* --------------------------------------------------------------------------
   GLSL SHADER 2: VOLUMETRIC GOLDEN DARSHAN LIGHT RAYS (SILKY OPTICAL SCREEN)
   -------------------------------------------------------------------------- */
const RAYS_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec2 uOrigin;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec2 d = vUv - uOrigin;
    // Aspect-correct vector so circular/radial rays stay naturally symmetrical on wide & tall screens
    vec2 da = vec2(d.x * uAspect, d.y);
    float dist = length(da);
    float ang = atan(da.y, da.x);

    // Broad, ethereal temple sunbeams streaming softly outward & downward
    float r1 = 0.5 + 0.5 * sin(ang * 9.0 + uTime * 0.16);
    float r2 = 0.5 + 0.5 * sin(ang * 15.0 - uTime * 0.11 + 1.3);
    float r3 = 0.5 + 0.5 * sin(ang * 5.0 + uTime * 0.08 + 2.6);
    float beams = pow(r1 * 0.46 + r2 * 0.30 + r3 * 0.24, 1.85);

    // Smooth exponential atmospheric light falloff (zero sharp edges or capsules!)
    float radialFade = exp(-dist * 2.15) * (0.42 + 0.58 * smoothstep(0.0, 0.22, dist));
    // Soft ambient sanctum glow pooling gently around the upper center behind the GGD crest & title
    float ambientBloom = exp(-dist * 2.8) * 0.22;

    float shimmer = 0.88 + 0.12 * sin(uTime * 0.75 + ang * 2.0);
    float strength = (beams * radialFade * 0.34 + ambientBloom) * shimmer;

    vec3 col = mix(vec3(0.92, 0.48, 0.10), vec3(1.0, 0.86, 0.52), clamp(beams + ambientBloom, 0.0, 1.0));
    gl_FragColor = vec4(col * strength, 1.0);
  }
`;

/* --------------------------------------------------------------------------
   GLSL SHADER 3: MULTI-DEPTH 3D GOLDEN DIYA SPARKS & BOKEH TEMPLE MOTES
   -------------------------------------------------------------------------- */
const MOTES_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aWarmth;
  attribute vec3 aAnchor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uRiseSpan;
  varying float vAlpha;
  varying float vWarmth;
  varying float vBokeh;

  void main() {
    float life = fract(aPhase + uTime * aSpeed);
    vec3 pos = aAnchor;

    // Rising temple air thermal drift with graceful spiral sway
    pos.y = aAnchor.y + (life - 0.5) * uRiseSpan;
    pos.x += sin(uTime * 0.72 + aPhase * 34.0 + life * 5.2) * (0.28 + aWarmth * 0.22);
    pos.z += cos(uTime * 0.64 + aPhase * 23.0 + life * 4.4) * 0.22;

    float twinkle = 0.62 + 0.38 * sin(uTime * 3.6 + aPhase * 62.0);
    float envelope = sin(life * 3.14159265);
    vAlpha = envelope * twinkle;
    vWarmth = aWarmth;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = clamp(150.0 / max(-mvPos.z, 1.2), 10.0, 95.0);
    gl_PointSize = aSize * (0.65 + 0.35 * envelope) * uPixelRatio * depthScale * 0.18;
    // Particles closer to camera turn into soft luminous golden bokeh orbs
    vBokeh = smoothstep(5.5, 2.6, -mvPos.z);
  }
`;

const MOTES_FRAG = /* glsl */ `
  varying float vAlpha;
  varying float vWarmth;
  varying float vBokeh;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    // Crisp jewel spark at distance, dreamy soft bokeh halo when near foreground
    float power = mix(2.3, 1.15, vBokeh);
    float glow = pow(max(0.0, 1.0 - d * 2.0), power);
    float hotCenter = exp(-d * d * 28.0) * (1.0 - vBokeh * 0.65);

    vec3 emberCol   = vec3(1.00, 0.56, 0.12);
    vec3 goldCol    = vec3(1.00, 0.84, 0.42);
    vec3 ivorySpark = vec3(1.00, 0.98, 0.88);

    vec3 col = mix(emberCol, goldCol, vWarmth);
    col = mix(col, ivorySpark, clamp(hotCenter, 0.0, 1.0));

    float alpha = (glow * 0.78 + hotCenter * 0.55) * vAlpha * mix(0.88, 0.45, vBokeh);
    gl_FragColor = vec4(col * 1.15, clamp(alpha, 0.0, 0.92));
  }
`;

/* --------------------------------------------------------------------------
   SHARED HELPER: BUILD RISING GOLDEN DIYA SPARKS CLOUD
   -------------------------------------------------------------------------- */
function createGoldenMotesCloud(count, bounds, riseSpan) {
  const positions = new Float32Array(count * 3);
  const anchors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const warmths = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * bounds.x;
    const y = (Math.random() - 0.5) * bounds.y;
    const z = bounds.zMin + Math.random() * (bounds.zMax - bounds.zMin);

    anchors[i * 3] = x;
    anchors[i * 3 + 1] = y;
    anchors[i * 3 + 2] = z;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const isBokeh = Math.random() > 0.84;
    sizes[i] = isBokeh ? 1.9 + Math.random() * 1.65 : 0.62 + Math.random() * 1.05;
    phases[i] = Math.random();
    speeds[i] = 0.028 + Math.random() * 0.048;
    warmths[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aAnchor", new THREE.BufferAttribute(anchors, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute("aWarmth", new THREE.BufferAttribute(warmths, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uRiseSpan: { value: riseSpan }
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: MOTES_VERT,
    fragmentShader: MOTES_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

/* --------------------------------------------------------------------------
   1. COVER HERO LIVE 3D SANCTUARY CONTROLLER
   -------------------------------------------------------------------------- */
function initHeroSanctuary() {
  const canvas = document.getElementById("hero-sanctuary-canvas");
  const heroSection = canvas ? canvas.closest(".hero-cover") : null;
  if (!canvas || !heroSection) return;

  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: "high-performance"
    });
  } catch (_) {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  // Pure black background + CSS mix-blend-mode: screen gives 100% silky optical light blending with zero alpha contours!
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 40);
  camera.position.set(0, 0, 7.2);

  // A. Volumetric Golden Darshan Light Rays fanning behind the hero
  const raysUniforms = {
    uTime: { value: 0 },
    uOrigin: { value: new THREE.Vector2(0.5, 0.78) },
    uAspect: { value: 1.5 }
  };
  const raysMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: RAYS_FRAG,
    uniforms: raysUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const raysMesh = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 11.5), raysMat);
  raysMesh.position.set(0, 0, -2.4);
  scene.add(raysMesh);

  // B. Sacred Rotating Golden Lotus-Mandala Aura positioned dynamically behind #cover-logo-wrap
  const mandalaUniforms = { uTime: { value: 0 } };
  const mandalaMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: MANDALA_FRAG,
    uniforms: mandalaUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.65), mandalaMat);
  mandalaMesh.position.set(0, 1.55, -0.8);
  scene.add(mandalaMesh);

  // C. 190 Living 3D Multi-Depth Golden Diya Sparks & Bokeh Temple Motes
  const motes = createGoldenMotesCloud(
    190,
    { x: 13.5, y: 8.5, zMin: -3.0, zMax: 2.6 },
    8.5
  );
  scene.add(motes.points);

  // Align the 3D golden mandala halo & sunbeam origin right behind the circular GGD crest
  const logoEl = document.getElementById("cover-logo-wrap");

  function syncLayout() {
    const rect = heroSection.getBoundingClientRect();
    const w = Math.max(rect.width, 1);
    const h = Math.max(rect.height, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    motes.uniforms.uPixelRatio.value = dpr;

    // Fit god-rays backdrop plane cleanly across ultra-wide and tall portrait viewports
    const overscale = 1.18;
    const dzRays = camera.position.z - raysMesh.position.z;
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dzRays;
    const visW = visH * camera.aspect;
    raysMesh.scale.set((visW * overscale) / 16.5, (visH * overscale) / 11.5, 1);
    raysUniforms.uAspect.value = camera.aspect;

    // Project logo center from DOM pixels straight into 3D world space behind the logo
    if (logoEl) {
      const lRect = logoEl.getBoundingClientRect();
      const relX = (lRect.left + lRect.width / 2 - rect.left) / w;
      const relY = 1 - (lRect.top + lRect.height / 2 - rect.top) / h;

      const dzHalo = camera.position.z - mandalaMesh.position.z;
      const haloVisH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dzHalo;
      const haloVisW = haloVisH * camera.aspect;

      mandalaMesh.position.x = (relX - 0.5) * haloVisW;
      mandalaMesh.position.y = (relY - 0.5) * haloVisH;

      // Scale mandala proportionally to logo diameter (~2.65x circular crest diameter)
      const logoWorldDiameter = (lRect.height / h) * haloVisH;
      const targetScale = (logoWorldDiameter * 2.85) / 2.65;
      mandalaMesh.scale.setScalar(THREE.MathUtils.clamp(targetScale, 0.65, 1.35));

      // Account for overscale so the sunbeam glow center maps pixel-exact to the center of the circular logo!
      const raysU = 0.5 + (relX - 0.5) / overscale;
      const raysV = 0.5 + (relY - 0.5) / overscale;
      raysUniforms.uOrigin.value.set(raysU, raysV);
    }
  }

  syncLayout();
  window.addEventListener("resize", syncLayout);
  if (logoEl) {
    logoEl.addEventListener("animationend", syncLayout);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncLayout);
  }
  // Re-sync after staggered entrance animations settle
  setTimeout(syncLayout, 900);

  // Subtle 3D desktop mouse parallax
  const pointer = { targetX: 0, targetY: 0, currX: 0, currY: 0 };
  window.addEventListener(
    "pointermove",
    (e) => {
      if (reducedMotion || e.pointerType === "touch") return;
      pointer.targetX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointer.targetY = -(e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    },
    { passive: true }
  );

  let isVisible = true;
  let rafId = 0;
  const clockStart = performance.now();

  function renderFrame() {
    const elapsed = (performance.now() - clockStart) * 0.001;
    raysUniforms.uTime.value = elapsed;
    mandalaUniforms.uTime.value = elapsed;
    motes.uniforms.uTime.value = elapsed;

    pointer.currX += (pointer.targetX - pointer.currX) * 0.045;
    pointer.currY += (pointer.targetY - pointer.currY) * 0.045;

    camera.position.x = pointer.currX * 0.28;
    camera.position.y = pointer.currY * 0.16;
    camera.lookAt(0, 0, -1.2);

    // Subtle organic 3D tilt on sacred mandala halo following cursor
    mandalaMesh.rotation.y = pointer.currX * 0.12;
    mandalaMesh.rotation.x = -pointer.currY * 0.09;

    renderer.render(scene, camera);
  }

  function loop() {
    if (!isVisible) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
    renderFrame();
  }

  if (reducedMotion) {
    renderFrame();
    return;
  }

  // Pause automatically when hero is scrolled out of view to keep scrolling 100% buttery
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0] && entries[0].isIntersecting);
        if (isVisible && !rafId) {
          syncLayout();
          loop();
        }
      },
      { threshold: 0.02 }
    );
    io.observe(heroSection);
  }

  loop();
}

/* --------------------------------------------------------------------------
   2. ROYAL FOOTER LIVE 3D GOLDEN EMBERS CONTROLLER
   -------------------------------------------------------------------------- */
function initFooterSanctuary() {
  const canvas = document.getElementById("footer-sanctuary-canvas");
  const footerEl = canvas ? canvas.closest(".site-footer") : null;
  if (!canvas || !footerEl) return;

  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: "low-power"
    });
  } catch (_) {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 2, 0.1, 30);
  camera.position.set(0, 0, 7.5);

  const motes = createGoldenMotesCloud(
    90,
    { x: 15.0, y: 5.5, zMin: -2.0, zMax: 2.0 },
    5.6
  );
  scene.add(motes.points);

  function syncSize() {
    const rect = footerEl.getBoundingClientRect();
    const w = Math.max(rect.width, 1);
    const h = Math.max(rect.height, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    motes.uniforms.uPixelRatio.value = dpr;
  }

  syncSize();
  window.addEventListener("resize", syncSize);

  let isVisible = false;
  let rafId = 0;
  const clockStart = performance.now();

  function loop() {
    if (!isVisible) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
    motes.uniforms.uTime.value = (performance.now() - clockStart) * 0.001;
    renderer.render(scene, camera);
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0] && entries[0].isIntersecting);
        if (isVisible && !rafId) {
          syncSize();
          loop();
        }
      },
      { threshold: 0.02 }
    );
    io.observe(footerEl);
  } else {
    isVisible = true;
    loop();
  }
}

/* --------------------------------------------------------------------------
   BOOT SANCTUARY LAYERS
   -------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  initHeroSanctuary();
  initFooterSanctuary();
});
