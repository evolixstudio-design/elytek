/**
 * Shared Three.js / WebGL Core (Zero-Per-Frame-Upload GPU Pipeline):
 * - Cached Three.js dynamic import
 * - Studio PMREM Environment Map for PBR metal & glass reflections
 * - Rounded CNC bezel geometry builder
 * - Static 1280x720 slide textures rendered ONCE per slide + GPU GLSL crossfade/Ken Burns
 * - Kiosk Directory UI Texture + Showroom fallback mesh & HLSL-safe fragment shader
 */

let threePromise = null;
const envCache = new WeakMap();

export function loadThree() {
  if (!threePromise) {
    threePromise = import('https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js');
  }
  return threePromise;
}

export function loadImageAsset(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function getStudioEnvMap(THREE, renderer) {
  if (envCache.has(renderer)) return envCache.get(renderer);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xdde3eb);

  const topSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  topSoftbox.position.set(0, 8, 2);
  topSoftbox.rotation.x = Math.PI / 2;
  envScene.add(topSoftbox);

  const leftStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 14),
    new THREE.MeshBasicMaterial({ color: 0xf4f8ff, side: THREE.DoubleSide })
  );
  leftStrip.position.set(-9, 2, 4);
  leftStrip.rotation.y = Math.PI / 2.6;
  envScene.add(leftStrip);

  const warmAccent = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffe4a3, side: THREE.DoubleSide })
  );
  warmAccent.position.set(8, -2, 3);
  warmAccent.rotation.y = -Math.PI / 2.4;
  envScene.add(warmAccent);

  const floorPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshBasicMaterial({ color: 0x2a313b, side: THREE.DoubleSide })
  );
  floorPanel.position.set(0, -8, 0);
  floorPanel.rotation.x = -Math.PI / 2;
  envScene.add(floorPanel);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  envCache.set(renderer, rt.texture);
  return rt.texture;
}

export function createRoundedPanelGeometry(THREE, width, height, depth, radius = 0.045, bevel = 0.018) {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.4, hh * 0.4);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geom.center();
  return geom;
}

export const SHOWCASE_SLIDES = [
  {
    code: '01',
    title: 'Architectural LED Wall',
    spec: 'Seamless indoor fine-pitch atrium canvas · 16:9 optical clarity',
    url: 'assets/hero-atrium-wall.webp',
    crop: [0.02, 0.02, 0.96, 0.96],
  },
  {
    code: '02',
    title: 'iDisplay iConference',
    spec: 'All-in-one 108"–216" studio Micro-LED display · True DCI-P3 color',
    url: 'assets/sector-corporate-02.webp',
    crop: [0.02, 0.02, 0.96, 0.96],
  },
  {
    code: '03',
    title: 'Interactive Wayfinding Kiosk',
    spec: 'Front-facing capacitive directory interface for public spaces',
    kind: 'wayfinding-ui',
  },
  {
    code: '04',
    title: 'iTransformers Panoramic LED',
    spec: 'Expandable all-in-one conference & boardroom wall',
    url: 'assets/hero-boardroom-led.webp',
    crop: [0.02, 0.02, 0.96, 0.96],
  },
];

/**
 * Draws a crisp, non-skewed 16:9 interactive wayfinding UI for Slide 03
 * so the map perspective aligns 1:1 with the front-facing screen.
 */
function drawWidescreenWayfindingUI(ctx, w, h) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#eef2f6');
  bg.addColorStop(1, '#dde4ed');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Clean top bar
  ctx.fillStyle = '#0e1116';
  ctx.fillRect(0, 0, w, 72);
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(42, 29, 12, 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px Inter, Arial, sans-serif';
  ctx.fillText('ELYTEK WAYFINDING  ·  CENTRAL ATRIUM DIRECTORY', 66, 42);

  // Left architectural floorplan card (straight-on orthogonal grid, 0 skew)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cfd7e2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(42, 102, 740, 442, 12);
  ctx.fill();
  ctx.stroke();

  const zones = [
    [68, 130, 320, 175, '#e8eef5', 'MAIN EXHIBITION ATRIUM'],
    [408, 130, 348, 175, '#dce7ee', 'KEYNOTE AUDITORIUM'],
    [68, 324, 210, 192, '#f3f5f8', 'RETAIL GALLERY'],
    [298, 324, 240, 192, '#f5edd6', 'CONCIERGE HUB'],
    [558, 324, 198, 192, '#e8eef5', 'VIP LOUNGE'],
  ];
  zones.forEach(([x, y, zw, zh, fill, label]) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, zw, zh, 8);
    ctx.fill();
    ctx.fillStyle = '#0e1116';
    ctx.font = '700 14px Inter, Arial, sans-serif';
    ctx.fillText(label, x + 16, y + 32);
  });

  // Wayfinding route line + exact #F2B705 accent pin
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(418, 420);
  ctx.lineTo(418, 250);
  ctx.lineTo(540, 250);
  ctx.stroke();

  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.arc(418, 420, 12, 0, Math.PI * 2);
  ctx.fill();

  // Right directory panel
  const cards = [
    ['01', 'Showrooms & Experience', 'Level 01 · East Wing'],
    ['02', 'Enterprise Briefing Suites', 'Level 02 · North Hall'],
    ['03', 'Hospitality & Dining', 'Atrium Plaza'],
    ['04', 'Transit & Valet Access', 'Ground Concourse'],
  ];
  cards.forEach(([num, title, sub], i) => {
    const cy = 102 + i * 114;
    ctx.fillStyle = i === 0 ? '#0e1116' : '#ffffff';
    ctx.strokeStyle = '#cfd7e2';
    ctx.beginPath();
    ctx.roundRect(808, cy, 430, 98, 10);
    ctx.fill();
    if (i !== 0) ctx.stroke();

    ctx.fillStyle = i === 0 ? '#f2b705' : '#55606e';
    ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(num, 830, cy + 34);
    ctx.fillStyle = i === 0 ? '#ffffff' : '#0e1116';
    ctx.font = '700 20px Inter, Arial, sans-serif';
    ctx.fillText(title, 868, cy + 36);
    ctx.fillStyle = i === 0 ? '#b7c2d0' : '#55606e';
    ctx.font = '400 14px Inter, Arial, sans-serif';
    ctx.fillText(sub, 868, cy + 68);
  });
}

export function drawCroppedCover(ctx, img, crop, dw, dh) {
  const [cx, cy, cw, ch] = crop;
  const sx0 = img.width * cx;
  const sy0 = img.height * cy;
  const sw0 = img.width * cw;
  const sh0 = img.height * ch;
  const targetAsp = dw / dh;
  const srcAsp = sw0 / sh0;
  let sx = sx0, sy = sy0, sw = sw0, sh = sh0;

  if (srcAsp > targetAsp) {
    sw = sh0 * targetAsp;
    sx = sx0 + (sw0 - sw) * 0.5;
  } else {
    sh = sw0 / targetAsp;
    sy = sy0 + (sh0 - sh) * 0.5;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
}

/** Applies a unified cool-neutral architectural grade + soft vignette across showcase photography. */
export function applyEditorialGrade(ctx, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(14, 22, 34, 0.09)';
  ctx.fillRect(0, 0, w, h);
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(8, 11, 16, 0)');
  vig.addColorStop(1, 'rgba(8, 11, 16, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function buildStaticSlideTexture(THREE, slide, img) {
  const w = 1280;
  const h = 720;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (slide.kind === 'wayfinding-ui') {
    drawWidescreenWayfindingUI(ctx, w, h);
  } else if (img) {
    drawCroppedCover(ctx, img, slide.crop, w, h);
    applyEditorialGrade(ctx, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#101822');
    grad.addColorStop(1, '#203845');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Bottom ~35% dark gradient scrim (transparent -> rich obsidian) for guaranteed text legibility
  const scrim = ctx.createLinearGradient(0, h * 0.58, 0, h);
  scrim.addColorStop(0, 'rgba(8, 11, 16, 0)');
  scrim.addColorStop(0.5, 'rgba(8, 11, 16, 0.68)');
  scrim.addColorStop(1, 'rgba(8, 11, 16, 0.94)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h * 0.56, w, h * 0.44);

  // Standardized single accent color (#f2b705) matching CSS --accent exactly
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(42, h - 82, 6, 42);

  ctx.fillStyle = '#f2b705';
  ctx.font = '600 14px "JetBrains Mono", Consolas, monospace';
  ctx.fillText(`SHOWCASE ${slide.code}  //  ELYTEK DISPLAY QUALITY`, 60, h - 68);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px Inter, Arial, sans-serif';
  ctx.fillText(slide.title, 60, h - 36);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#d4dde8';
  ctx.font = '500 14px Inter, Arial, sans-serif';
  ctx.fillText(slide.spec, w - 42, h - 42);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  // Keep NoColorSpace so raw ShaderMaterial outputs exact sRGB #f2b705 without gamma orange shift
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * GPU-driven product showcase reel controller.
 * Renders each slide texture ONCE when decoded; crossfade + Ken Burns happen 100% in GLSL.
 */
export function createProductReelShader(THREE, { enablePixels = true, onSlideChange } = {}) {
  const slideTextures = SHOWCASE_SLIDES.map((s) => buildStaticSlideTexture(THREE, s, null));

  const material = new THREE.ShaderMaterial({
    vertexShader: HERO_LED_VERTEX,
    fragmentShader: enablePixels ? HERO_LED_FRAGMENT : SHOWROOM_REEL_FRAGMENT,
    uniforms: {
      uTexA: { value: slideTextures[0] },
      uTexB: { value: slideTextures[0] },
      uMix: { value: 1 },
      uZoom: { value: 0 },
      uTime: { value: 0 },
    },
  });

  let activeIdx = 0;
  let prevIdx = 0;
  let mixStart = -1;
  let lastAutoSwitch = 0;

  Promise.all(SHOWCASE_SLIDES.map((s) => (s.url ? loadImageAsset(s.url) : Promise.resolve(null)))).then((imgs) => {
    imgs.forEach((img, idx) => {
      if (!img) return;
      const old = slideTextures[idx];
      slideTextures[idx] = buildStaticSlideTexture(THREE, SHOWCASE_SLIDES[idx], img);
      if (idx === prevIdx) material.uniforms.uTexA.value = slideTextures[idx];
      if (idx === activeIdx) material.uniforms.uTexB.value = slideTextures[idx];
      old.dispose();
    });
  });

  function setSlide(idx, nowSec = 0) {
    const next = ((idx % SHOWCASE_SLIDES.length) + SHOWCASE_SLIDES.length) % SHOWCASE_SLIDES.length;
    if (next === activeIdx && mixStart >= 0) return;
    prevIdx = activeIdx;
    activeIdx = next;
    material.uniforms.uTexA.value = slideTextures[prevIdx];
    material.uniforms.uTexB.value = slideTextures[activeIdx];
    material.uniforms.uMix.value = 0;
    mixStart = nowSec;
    lastAutoSwitch = nowSec;
    onSlideChange?.(activeIdx);
  }

  function update(rawT, autoCycle = true) {
    const t = Math.max(0, rawT);
    if (autoCycle && t - lastAutoSwitch > 6.5) {
      setSlide(activeIdx + 1, t);
    }
    if (mixStart >= 0) {
      const p = Math.min(1, (t - mixStart) / 0.5);
      material.uniforms.uMix.value = p * p * (3 - 2 * p);
      if (p >= 1) mixStart = -1;
    }
    material.uniforms.uTime.value = t;
  }

  function dispose() {
    slideTextures.forEach((tex) => tex.dispose());
    material.dispose();
  }

  return {
    material,
    update,
    setSlide,
    dispose,
    getActiveIndex: () => activeIdx,
  };
}

export function createKioskDirectoryTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 854;
  const ctx = canvas.getContext('2d');
  ctx.scale(640 / 768, 854 / 1024);

  ctx.fillStyle = '#f6f7f9';
  ctx.fillRect(0, 0, 768, 1024);

  ctx.fillStyle = '#0e1116';
  ctx.fillRect(0, 0, 768, 138);
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(46, 48, 14, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px Inter, Arial, sans-serif';
  ctx.fillText('ELYTEK DIRECTORY  //  LEVEL 02', 76, 65);
  ctx.fillStyle = '#98a2b3';
  ctx.font = '500 18px Inter, Arial, sans-serif';
  ctx.fillText('Touch any zone to explore interactive wayfinding', 46, 106);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#d6dce4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(46, 174, 676, 410, 14);
  ctx.fill();
  ctx.stroke();

  const zones = [
    [76, 208, 280, 155, '#e8eef5', 'ATRIUM STAGE'],
    [382, 208, 310, 155, '#dfe9ee', 'EXHIBITION HALL'],
    [76, 388, 195, 165, '#f2f4f7', 'RETAIL NORTH'],
    [296, 388, 210, 165, '#f5edd6', 'CONCIERGE'],
    [530, 388, 162, 165, '#e8eef5', 'LOUNGE'],
  ];
  zones.forEach(([x, y, w, h, bg, label]) => {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#0e1116';
    ctx.font = '700 16px Inter, Arial, sans-serif';
    ctx.fillText(label, x + 16, y + 36);
  });

  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.arc(401, 475, 16, 0, Math.PI * 2);
  ctx.fill();

  const dirs = ['Showrooms & Galleries', 'Dining & Hospitality', 'Conference Suites', 'Parking & Transit'];
  dirs.forEach((title, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = 46 + col * 350;
    const cy = 618 + row * 124;
    ctx.fillStyle = i === 0 ? '#0e1116' : '#ffffff';
    ctx.strokeStyle = '#d6dce4';
    ctx.beginPath();
    ctx.roundRect(cx, cy, 326, 104, 12);
    ctx.fill();
    if (i !== 0) ctx.stroke();
    ctx.fillStyle = i === 0 ? '#f2b705' : '#55606e';
    ctx.font = '600 14px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(`0${i + 1}`, cx + 22, cy + 36);
    ctx.fillStyle = i === 0 ? '#ffffff' : '#0e1116';
    ctx.font = '700 22px Inter, Arial, sans-serif';
    ctx.fillText(title, cx + 22, cy + 72);
  });

  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.roundRect(46, 892, 676, 78, 12);
  ctx.fill();
  ctx.fillStyle = '#0e1116';
  ctx.font = '700 24px Inter, Arial, sans-serif';
  ctx.fillText('Tap to search stores, meeting rooms & services →', 94, 939);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const HERO_LED_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const HERO_LED_FRAGMENT = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uMix;
  uniform float uZoom;
  uniform float uTime;

  void main() {
    float zoomStart = smoothstep(0.15, 0.65, uZoom);
    float kb = 1.0 + 0.014 * (0.5 + 0.5 * sin(uTime * 0.25));
    vec2 kbUv = (vUv - 0.5) / mix(kb, 1.0, zoomStart) + 0.5;

    // Fast path: skip sampling uTexA when transition is complete (halves texture lookups!)
    vec3 texColor = texture2D(uTexB, kbUv).rgb;
    if (uMix < 0.995) {
      texColor = mix(texture2D(uTexA, kbUv).rgb, texColor, uMix);
    }

    // Fast linear-ramp Micro-LED diode grid only evaluated when zoomed in
    float diodeBlend = clamp((uZoom - 0.24) / 0.60, 0.0, 1.0) * (1.0 - clamp((uZoom - 0.88) / 0.12, 0.0, 1.0) * 0.45);
    vec3 color = texColor;
    if (diodeBlend > 0.01) {
      vec2 cell = fract(vUv * vec2(420.0, 236.0));
      float maskX = clamp((0.44 - abs(cell.x - 0.5)) * 8.0, 0.0, 1.0);
      float maskY = clamp((0.42 - abs(cell.y - 0.5)) * 7.0, 0.0, 1.0);
      float diodeMask = maskX * maskY;
      float subR = clamp((0.15 - abs(cell.x - 0.21)) * 10.0, 0.0, 1.0);
      float subG = clamp((0.15 - abs(cell.x - 0.50)) * 10.0, 0.0, 1.0);
      float subB = clamp((0.15 - abs(cell.x - 0.79)) * 10.0, 0.0, 1.0);
      vec3 diodeLit = texColor * mix(vec3(1.0), vec3(subR, subG, subB) * 2.1, 0.5) * mix(1.0, diodeMask * 1.32, 0.78);
      color = mix(texColor, diodeLit, diodeBlend);
    }

    float fresnel = 1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
    color += vec3(0.90, 0.94, 1.0) * (fresnel * fresnel * fresnel) * 0.07;

    // Rounded 3px-equivalent screen corner mask so glass panel seats inside machined bezel
    vec2 aspectUv = (vUv - 0.5) * vec2(1.7778, 1.0);
    vec2 halfBox = vec2(0.8889, 0.5) - vec2(0.011);
    vec2 cornerQ = abs(aspectUv) - halfBox;
    float cornerSdf = length(max(cornerQ, 0.0)) + min(max(cornerQ.x, cornerQ.y), 0.0) - 0.011;
    float cornerMask = smoothstep(0.0025, -0.0025, cornerSdf);
    color = mix(vec3(0.028, 0.035, 0.048), color, cornerMask);

    float portalLift = clamp((uZoom - 0.80) / 0.20, 0.0, 1.0);
    color = mix(color, vec3(0.965, 0.969, 0.976), portalLift * 0.92);

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

/** Dark-to-darker metallic vertical gradient texture for machined display frame depth. */
export function createBezelGradientTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 18, 128);
  g.addColorStop(0, '#363f4d');
  g.addColorStop(0.28, '#1b212a');
  g.addColorStop(0.75, '#0f1319');
  g.addColorStop(1, '#080a0e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Faint 6.5% peak diagonal white glass reflection overlay (top-left to center). */
export function createGlassGlareTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d');
  const sheen = ctx.createLinearGradient(0, 0, 156, 98);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.072)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.048)');
  sheen.addColorStop(0.68, 'rgba(255, 255, 255, 0.012)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 144);
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Lightweight Equirectangular Studio Environment Map (<1ms, zero PMREM stall) for metallic/glass PBR. */
export function createStudioEnvTexture(THREE) {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#eef3f9');
  sky.addColorStop(0.45, '#cfd8e3');
  sky.addColorStop(0.54, '#242c37');
  sky.addColorStop(1, '#0e1116');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft studio overhead & side softboxes for metallic edge reflections
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(48, 8, 160, 18);
  ctx.fillStyle = 'rgba(244, 248, 255, 0.85)';
  ctx.fillRect(14, 26, 28, 36);
  ctx.fillRect(214, 26, 28, 36);
  ctx.fillStyle = 'rgba(242, 183, 5, 0.28)';
  ctx.fillRect(92, 92, 72, 12);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Soft circular #F2B705 radial sprite texture for GPU particle globes. */
export function createParticleSpriteTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 224, 118, 1)');
  g.addColorStop(0.32, 'rgba(242, 183, 5, 0.92)');
  g.addColorStop(0.7, 'rgba(242, 183, 5, 0.25)');
  g.addColorStop(1, 'rgba(242, 183, 5, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const SHOWROOM_REEL_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uMix;

  void main() {
    vec3 colA = texture2D(uTexA, vUv).rgb;
    vec3 colB = texture2D(uTexB, vUv).rgb;
    gl_FragColor = vec4(mix(colA, colB, uMix), 1.0);
  }
`;

export function createRadialShadowTexture(THREE, rgb = '14, 17, 22', peakAlpha = 0.24) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 5, 64, 64, 62);
  g.addColorStop(0, `rgba(${rgb}, ${peakAlpha})`);
  g.addColorStop(0.5, `rgba(${rgb}, ${peakAlpha * 0.35})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const SHOWROOM_SCREEN_GLSL = /* glsl */ `
  vec3 art(vec2 p, float k) {
    vec3 outColor = vec3(0.91, 0.92, 0.94);
    if (k > 1.5) {
      if (p.y > 0.79) {
        outColor = vec3(0.07, 0.09, 0.12);
      } else if (p.y > 0.69 && p.x < 0.75 && p.x > 0.10) {
        outColor = vec3(0.18, 0.42, 0.48);
      } else if (p.x > 0.10 && p.x < 0.90 && p.y > 0.18 && p.y < 0.65) {
        vec2 c = fract(vec2((p.x - 0.1) * 2.5, (p.y - 0.18) * 6.4));
        if (c.x < 0.88 && c.y < 0.82) {
          outColor = mix(vec3(0.76, 0.80, 0.85), vec3(0.96, 0.97, 0.98), step(0.4, c.y));
        }
      } else if (p.y < 0.14 && p.y > 0.06 && p.x > 0.10 && p.x < 0.90) {
        outColor = vec3(0.95, 0.72, 0.02);
      }
    } else {
      float wave = sin(p.x * 7.2 + p.y * 5.4 + sin(p.y * 8.0) * 0.85);
      float wave2 = sin(p.x * 12.0 - p.y * 3.5 + wave * 0.8);
      vec3 a = vec3(0.06, 0.09, 0.12);
      vec3 b = vec3(0.18, 0.42, 0.48);
      vec3 c = vec3(0.95, 0.72, 0.02);
      vec3 d = vec3(0.92, 0.94, 0.96);
      vec3 v = mix(a, b, smoothstep(-0.7, 0.5, wave));
      v = mix(v, c, smoothstep(0.2, 0.93, wave2) * 0.82);
      v = mix(v, d, smoothstep(0.68, 0.98, wave) * 0.65);
      outColor = v;
    }
    return outColor;
  }
`;

export const SHOWROOM_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying vec3 vN;
  varying vec3 vC;
  varying vec2 vUV;
  varying float vK;
  ${SHOWROOM_SCREEN_GLSL}
  void main() {
    float light = 0.70 + 0.30 * max(dot(normalize(vN), normalize(vec3(-0.5, 0.9, 1.0))), 0.0);
    vec3 c = vK > 0.5 ? art(vUV, vK) : vC * light;
    gl_FragColor = vec4(c, 1.0);
  }
`;

export function buildShowroomMesh(id) {
  const pos = [], norm = [], col = [], uv = [], kind = [];
  const dark = [0.09, 0.11, 0.13];
  const metal = [0.46, 0.50, 0.56];
  const edge = [0.22, 0.25, 0.29];
  const silver = [0.70, 0.74, 0.78];
  const black = [0.045, 0.055, 0.065];

  function face(a, b, c, d, n, color, k = 0) {
    for (const [v, t] of [[a, [0, 0]], [b, [1, 0]], [c, [1, 1]], [a, [0, 0]], [c, [1, 1]], [d, [0, 1]]]) {
      pos.push(...v); norm.push(...n); col.push(...color); uv.push(...t); kind.push(k);
    }
  }
  function box(x, y, z, w, h, depth, c, k = 0) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2, f = z + depth / 2, q = z - depth / 2;
    face([l, b, f], [r, b, f], [r, t, f], [l, t, f], [0, 0, 1], c, k);
    face([r, b, q], [l, b, q], [l, t, q], [r, t, q], [0, 0, -1], c, k);
    face([r, b, f], [r, b, q], [r, t, q], [r, t, f], [1, 0, 0], c, k);
    face([l, b, q], [l, b, f], [l, t, f], [l, t, q], [-1, 0, 0], c, k);
    face([l, t, f], [r, t, f], [r, t, q], [l, t, q], [0, 1, 0], c, k);
    face([l, b, q], [r, b, q], [r, b, f], [l, b, f], [0, -1, 0], c, k);
  }

  if (id === 0) {
    box(0, 0, 0, 4.2, 2.38, 0.14, dark);
    box(0, 0, 0.08, 4.06, 2.24, 0.02, black, 1);
  } else if (id === 1) {
    box(0, -1.39, 0, 1.48, 0.12, 0.83, dark);
    box(0, -0.68, -0.05, 1.0, 1.38, 0.28, metal);
    box(0, 0.61, 0, 1.34, 1.78, 0.26, dark);
    box(0, 0.64, 0.14, 1.2, 1.58, 0.026, black, 2);
  } else {
    box(0, 0, 0, 1.75, 2.75, 0.82, dark);
    box(0, 0, 0.43, 1.61, 2.59, 0.1, black);
    for (let i = 0; i < 9; i++) {
      const y = 1.11 - i * 0.27;
      box(0, y, 0.5, 1.44, 0.22, 0.1, edge);
      box(0.61, y, 0.57, 0.034, 0.034, 0.024, i % 3 === 0 ? [0.95, 0.72, 0.02] : silver);
    }
  }
  return { pos, norm, col, uv, kind };
}

export function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

export function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1 / Math.tan(fovRad / 2);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ]);
}

export function mat4RotateY(rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}

export function mat4RotateX(rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}

export function mat4Translate(x, y, z) {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
}
