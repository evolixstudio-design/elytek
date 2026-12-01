import {
  createBezelGradientTexture,
  createGlassGlareTexture,
  createProductReelShader,
  createRadialShadowTexture,
  createRoundedPanelGeometry,
  loadThree,
  mat4Multiply,
  mat4Perspective,
  mat4RotateX,
  mat4RotateY,
  mat4Translate,
} from './led-shader.js';

const SCREEN_W = 4.64;
const SCREEN_H = 2.61;
const SCREEN_FACE_Z = 0.068;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (t) => t * t * (3 - 2 * t);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function createHeroLedPanel(THREE, onSlideChange) {
  const rig = new THREE.Group();

  const titaniumBodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createBezelGradientTexture(THREE),
    metalness: 0.72,
    roughness: 0.28,
  });

  const machinedRimMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e13,
    metalness: 0.85,
    roughness: 0.22,
  });

  const rearBayMat = new THREE.MeshStandardMaterial({
    color: 0x262d37,
    metalness: 0.6,
    roughness: 0.4,
  });

  const outerShell = new THREE.Mesh(
    createRoundedPanelGeometry(THREE, SCREEN_W + 0.2, SCREEN_H + 0.2, 0.095, 0.055, 0.016),
    titaniumBodyMat
  );
  outerShell.position.set(0, 0, -0.016);
  rig.add(outerShell);

  const innerRim = new THREE.Mesh(
    createRoundedPanelGeometry(THREE, SCREEN_W + 0.055, SCREEN_H + 0.055, 0.028, 0.032, 0.008),
    machinedRimMat
  );
  innerRim.position.set(0, 0, 0.038);
  rig.add(innerRim);

  const reelCtrl = createProductReelShader(THREE, { enablePixels: true, onSlideChange });
  const ledSurface = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), reelCtrl.material);
  ledSurface.position.set(0, 0, SCREEN_FACE_Z - 0.006);
  rig.add(ledSurface);

  // Subtle top-left-to-center diagonal glass glare overlay (5-8% white opacity baked into alpha)
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: createGlassGlareTexture(THREE),
      transparent: true,
      opacity: 1,
      depthWrite: false,
    })
  );
  glassPane.position.set(0, 0, SCREEN_FACE_Z);
  rig.add(glassPane);

  const statusPill = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.01, 0.012),
    new THREE.MeshBasicMaterial({ color: 0xf2b705 })
  );
  statusPill.position.set(0, -SCREEN_H / 2 - 0.062, 0.048);
  rig.add(statusPill);

  const cabW = (SCREEN_W - 0.24) / 4;
  const cabH = (SCREEN_H - 0.2) / 2;
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 2; r++) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(cabW, cabH, 0.028), rearBayMat);
      bay.position.set((c - 1.5) * (cabW + 0.04), (r - 0.5) * (cabH + 0.04), -0.072);
      rig.add(bay);
    }
  }
  for (const railX of [-1.25, 1.25]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, SCREEN_H - 0.3, 0.036), machinedRimMat);
    rail.position.set(railX, 0, -0.085);
    rig.add(rail);
  }

  // Multi-layered soft elongated studio ambient & contact shadows grounding device to surface
  const softShadowTex = createRadialShadowTexture(THREE, '14, 17, 22', 0.25);
  const ambientShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.32),
    new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, depthWrite: false })
  );
  ambientShadow.position.set(0, -SCREEN_H / 2 - 0.3, -0.06);
  rig.add(ambientShadow);

  const coreShadowTex = createRadialShadowTexture(THREE, '10, 13, 18', 0.35);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.05, 0.44),
    new THREE.MeshBasicMaterial({ map: coreShadowTex, transparent: true, depthWrite: false })
  );
  contactShadow.position.set(0, -SCREEN_H / 2 - 0.17, -0.04);
  rig.add(contactShadow);

  return { rig, reelCtrl, glassPane, ambientShadow, contactShadow };
}

function initHeroNativeWebGL(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('WebGL compile');
    return s;
  };

  const vs = `attribute vec3 aPos,aNorm;attribute vec2 aUv;attribute float aScreen;uniform mat4 uMvp,uModel;varying vec2 vUv;varying vec3 vNormal;varying float vScreen;void main(){vUv=aUv;vScreen=aScreen;vNormal=mat3(uModel)*aNorm;gl_Position=uMvp*vec4(aPos,1.);}`;
  const fs = `precision highp float;varying vec2 vUv;varying vec3 vNormal;varying float vScreen;uniform float uTime,uZoom;void main(){if(vScreen<.5){float l=.4+.6*max(dot(normalize(vNormal),normalize(vec3(-.4,.8,1.))),0.);gl_FragColor=vec4(vec3(.11,.13,.17)*l,1.);return;}vec2 uv=vUv;float w1=sin(uv.x*5.8+uv.y*3.1-uTime*.6);vec3 c=mix(vec3(.04,.05,.08),vec3(.18,.42,.48),smoothstep(-.6,.7,w1));c=mix(c,vec3(.95,.72,.02),smoothstep(.5,.98,w1)*.45);c=mix(c,vec3(.965,.969,.976),smoothstep(.78,1.,uZoom)*.9);gl_FragColor=vec4(c,1.);}`;

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const pos = [], norm = [], uv = [], screen = [];
  function quad(a, b, c, d, n, isScreen) {
    for (const [p, t] of [[a, [0, 0]], [b, [1, 0]], [c, [1, 1]], [a, [0, 0]], [c, [1, 1]], [d, [0, 1]]]) {
      pos.push(...p); norm.push(...n); uv.push(...t); screen.push(isScreen);
    }
  }
  function addBox(x, y, z, w, h, d, isScreen) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2, f = z + d / 2, q = z - d / 2;
    quad([l, b, f], [r, b, f], [r, t, f], [l, t, f], [0, 0, 1], isScreen);
    quad([r, b, q], [l, b, q], [l, t, q], [r, t, q], [0, 0, -1], 0);
    quad([r, b, f], [r, b, q], [r, t, q], [r, t, f], [1, 0, 0], 0);
    quad([l, b, q], [l, b, f], [l, t, f], [l, t, q], [-1, 0, 0], 0);
    quad([l, t, f], [r, t, f], [r, t, q], [l, t, q], [0, 1, 0], 0);
    quad([l, b, q], [r, b, q], [r, b, f], [l, b, f], [0, -1, 0], 0);
  }
  addBox(0, 0, -0.015, SCREEN_W + 0.14, SCREEN_H + 0.14, 0.09, 0);
  addBox(0, 0, SCREEN_FACE_Z, SCREEN_W, SCREEN_H, 0.01, 1);

  for (const [name, data, size] of [['aPos', pos, 3], ['aNorm', norm, 3], ['aUv', uv, 2], ['aScreen', screen, 1]]) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  return {
    render(w, h, dpr, { lookY, camZ, fovDeg, rotX, rotY, time, zoomT }) {
      const rw = Math.max(1, Math.round(w * dpr));
      const rh = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== rw || canvas.height !== rh) {
        canvas.width = rw; canvas.height = rh; gl.viewport(0, 0, rw, rh);
      }
      const proj = mat4Perspective((fovDeg * Math.PI) / 180, w / Math.max(1, h), 0.1, 60);
      const view = mat4Translate(0, -lookY, -camZ);
      const model = mat4Multiply(mat4RotateY(rotY), mat4RotateX(rotX));
      const mvp = mat4Multiply(proj, mat4Multiply(view, model));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uMvp'), false, mvp);
      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uModel'), false, model);
      gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), time);
      gl.uniform1f(gl.getUniformLocation(prog, 'uZoom'), zoomT);
      gl.drawArrays(gl.TRIANGLES, 0, screen.length);
    },
  };
}

export async function initHero3D({ onSlideChange } = {}) {
  const track = document.getElementById('home');
  const sticky = document.getElementById('hero-sticky');
  const canvasWrap = document.getElementById('hero-canvas-wrap');
  const canvas = document.getElementById('hero-3d-canvas');
  const headerBlock = document.getElementById('hero-header-block');
  const stageSlot = document.getElementById('hero-stage-slot');
  const bottomBar = document.getElementById('hero-bottom-bar');
  const scrollCue = document.getElementById('scroll-cue');
  const spine = document.getElementById('hero-spine');
  const portalVeil = document.getElementById('hero-portal-veil');

  if (!track || !sticky || !canvas) return { setReel: () => {} };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let threeState = null;
  let nativeState = null;
  const startMs = performance.now();

  try {
    const THREE = await loadThree();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3b4452, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 1.85);
    key.position.set(4.5, 6.2, 5.5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xd9e6f2, 0.9);
    fill.position.set(-4.5, 2.0, 4.0);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xf2b705, 0.65);
    rim.position.set(-5.2, 1.8, -3.2);
    scene.add(rim);

    const panel = createHeroLedPanel(THREE, onSlideChange);
    scene.add(panel.rig);
    threeState = { THREE, renderer, scene, camera, ...panel };
  } catch {
    nativeState = initHeroNativeWebGL(canvas);
    if (!nativeState) canvasWrap?.classList.add('is-fallback');
  }

  // Cached layout measurements (updated only on resize — ZERO per-frame layout reflows!)
  const layout = {
    trackTop: 0,
    maxScroll: 1,
    w: 1,
    h: 1,
    aspect: 1,
    restFov: 35,
    restZ: 7.6,
    restLookY: 0,
    closeZ: 1.5,
    stickyLeft: 0,
    stickyTop: 0,
    stickyW: 1,
    stickyH: 1,
  };

  function measureLayout() {
    // Temporarily clear scroll transforms only if at scrollY=0, or measure from base sticky rect
    const trackRect = track.getBoundingClientRect();
    layout.trackTop = window.scrollY + trackRect.top;
    layout.maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);

    const stickyRect = sticky.getBoundingClientRect();
    layout.stickyLeft = stickyRect.left;
    layout.stickyTop = stickyRect.top;
    layout.stickyW = Math.max(1, stickyRect.width);
    layout.stickyH = Math.max(1, stickyRect.height);

    const wrapRect = canvasWrap.getBoundingClientRect();
    const w = Math.max(1, wrapRect.width);
    const h = Math.max(1, wrapRect.height);
    layout.w = w;
    layout.h = h;
    layout.aspect = w / h;

    // Frame front-facing 3D device + ground shadow cleanly inside #hero-stage-slot
    const prevHead = headerBlock?.style.transform || '';
    const prevBar = bottomBar?.style.transform || '';
    if (headerBlock) headerBlock.style.transform = '';
    if (bottomBar) bottomBar.style.transform = '';

    const slotRect = stageSlot?.getBoundingClientRect();
    const topBarrier = slotRect ? Math.max(0, slotRect.top - wrapRect.top + 10) : 0;
    const botBarrier = slotRect ? Math.min(h, slotRect.bottom - wrapRect.top - 10) : h;

    if (headerBlock) headerBlock.style.transform = prevHead;
    if (bottomBar) bottomBar.style.transform = prevBar;

    const corridorH = Math.max(120, botBarrier - topBarrier);
    const corridorFrac = corridorH / h;
    const corridorCenterOffset = ((topBarrier + botBarrier) * 0.5 - h * 0.5) / h;

    // Reserve ~14% vertical breathing margin around screen + ground shadow
    const restFov = layout.aspect < 0.85 ? 40 : 35;
    const restTan = Math.tan((restFov * Math.PI) / 360);
    const minDistCorridor = 3.05 / (0.86 * corridorFrac * 2 * restTan);
    const minDistWidth = 4.9 / (0.78 * layout.aspect * 2 * restTan);
    layout.restFov = restFov;
    layout.restZ = Math.max(5.2, minDistCorridor, minDistWidth);
    const restVisH = 2 * layout.restZ * restTan;
    layout.restLookY = -corridorCenterOffset * restVisH * 0.92;

    const zoomTan = Math.tan((25 * Math.PI) / 360);
    const maxDistH = (SCREEN_H * 0.92) / (2 * zoomTan);
    const maxDistW = (SCREEN_W * 0.92) / (2 * layout.aspect * zoomTan);
    layout.closeZ = SCREEN_FACE_Z + Math.min(maxDistH, maxDistW) * 0.72;

    if (threeState) {
      threeState.renderer.setSize(w, h, false);
      threeState.camera.aspect = layout.aspect;
    }
  }

  measureLayout();
  window.addEventListener('resize', measureLayout, { passive: true });
  if (document.fonts?.ready) {
    document.fonts.ready.then(measureLayout);
  }

  let targetP = clamp01((window.scrollY - layout.trackTop) / layout.maxScroll);
  let smoothP = targetP;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let dragYaw = 0;
  let isDragging = false;
  let dragDistance = 0;
  let lastDragX = 0;
  let heroVisible = true;
  let lastAppliedP = -1;

  function applyDomChoreography(p) {
    if (reduced || Math.abs(p - lastAppliedP) < 0.0004) return;
    lastAppliedP = p;

    const fadeT = smoothstep(clamp01((p - 0.03) / 0.28));
    if (headerBlock) {
      headerBlock.style.transform = `translate3d(0, ${(-fadeT * 26).toFixed(1)}px, 0)`;
      headerBlock.style.opacity = String(1 - fadeT);
    }
    if (bottomBar) {
      bottomBar.style.transform = `translate3d(0, ${(fadeT * 26).toFixed(1)}px, 0)`;
      bottomBar.style.opacity = String(1 - fadeT);
      bottomBar.style.pointerEvents = fadeT > 0.7 ? 'none' : '';
    }
    if (scrollCue) {
      scrollCue.style.opacity = String(clamp01(1 - p / 0.1));
    }
    if (spine) {
      spine.style.opacity = String(clamp01(1 - p / 0.12));
    }

    const portalT = smoothstep(clamp01((p - 0.74) / 0.23));
    if (portalVeil) portalVeil.style.opacity = String(portalT);
  }

  let rafId = 0;
  let prevMs = startMs;

  function startLoop() {
    if (!rafId) {
      prevMs = performance.now();
      rafId = requestAnimationFrame(frame);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  new IntersectionObserver(
    (entries) => {
      heroVisible = entries[0]?.isIntersecting ?? true;
      if (heroVisible) startLoop();
      else stopLoop();
    },
    { threshold: 0.01 }
  ).observe(track);

  window.addEventListener('scroll', () => {
    targetP = reduced ? 0 : clamp01((window.scrollY - layout.trackTop) / layout.maxScroll);
  }, { passive: true });

  sticky.addEventListener('pointermove', (e) => {
    if (isDragging) {
      const dx = e.clientX - lastDragX;
      dragDistance += Math.abs(dx);
      dragYaw = Math.max(-0.48, Math.min(0.48, dragYaw + dx * 0.005));
      lastDragX = e.clientX;
      return;
    }
    pointerX = ((e.clientX - layout.stickyLeft) / layout.stickyW - 0.5) * 2;
    pointerY = ((e.clientY - layout.stickyTop) / layout.stickyH - 0.5) * 2;
  });

  sticky.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
  });

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragDistance = 0;
    lastDragX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointerup', () => {
    if (isDragging && dragDistance < 6 && threeState) {
      const next = threeState.reelCtrl.getActiveIndex() + 1;
      threeState.reelCtrl.setSlide(next, Math.max(0, (performance.now() - startMs) * 0.001));
    }
    isDragging = false;
  });

  canvas.addEventListener('pointercancel', () => { isDragging = false; });

  function frame(nowMs) {
    rafId = 0;
    if (!heroVisible || document.hidden) return;
    rafId = requestAnimationFrame(frame);

    const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) * 0.001));
    prevMs = nowMs;
    const time = Math.max(0, (nowMs - startMs) * 0.001);

    // Delta-time normalized damping: crisp and immediate on 60Hz, 120Hz, and 144Hz
    const scrollAlpha = 1 - Math.exp(-18 * dt);
    const pointerAlpha = 1 - Math.exp(-12 * dt);

    targetP = reduced ? 0 : clamp01((window.scrollY - layout.trackTop) / layout.maxScroll);
    smoothP = reduced ? 0 : smoothP + (targetP - smoothP) * scrollAlpha;
    smoothPX += (pointerX - smoothPX) * pointerAlpha;
    smoothPY += (pointerY - smoothPY) * pointerAlpha;
    if (!isDragging) dragYaw *= Math.exp(-6 * dt);

    applyDomChoreography(smoothP);

    const zoomT = reduced ? 0 : easeOutCubic(clamp01((smoothP - 0.14) / 0.66));
    const fovDeg = layout.restFov + (25 - layout.restFov) * zoomT;
    const camZ = layout.restZ + (layout.closeZ - layout.restZ) * zoomT;
    const lookY = (layout.restLookY - 0.08) * (1 - zoomT);

    const settleFactor = 1 - clamp01(zoomT * 1.85);
    // Strict front-facing 0° resting orientation (non-skewed screen); gentle hover micro-tilt only
    const rotY = (smoothPX * 0.045 + dragYaw) * settleFactor;
    const rotX = (-smoothPY * 0.025) * settleFactor;
    const floatY = reduced ? 0 : Math.sin(time * 1.0) * 0.018 * settleFactor;

    if (threeState) {
      const { renderer, scene, camera, rig, reelCtrl, glassPane, ambientShadow, contactShadow } = threeState;
      reelCtrl.update(time, !reduced && smoothP < 0.12);
      reelCtrl.material.uniforms.uZoom.value = zoomT;

      camera.fov = fovDeg;
      camera.position.set(0, lookY, camZ);
      camera.lookAt(0, lookY, 0);
      camera.updateProjectionMatrix();

      rig.position.y = floatY;
      rig.rotation.set(rotX, rotY, 0);
      glassPane.material.opacity = settleFactor;
      const shadowVis = Math.max(0, 1 - zoomT * 2.4);
      ambientShadow.position.y = -SCREEN_H / 2 - 0.3 - floatY;
      contactShadow.position.y = -SCREEN_H / 2 - 0.17 - floatY;
      ambientShadow.material.opacity = shadowVis;
      contactShadow.material.opacity = shadowVis;

      renderer.render(scene, camera);
    } else if (nativeState) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      nativeState.render(layout.w, layout.h, dpr, {
        lookY, camZ, fovDeg, rotX, rotY,
        time: reduced ? 1.2 : time,
        zoomT,
      });
    }
  }

  startLoop();

  return {
    setReel(idx) {
      threeState?.reelCtrl.setSlide(idx, Math.max(0, (performance.now() - startMs) * 0.001));
    },
  };
}
