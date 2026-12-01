import { applyEditorialGrade, drawCroppedCover, loadThree } from './led-shader.js';

const SOLUTIONS_SCENES = [
  { url: 'assets/hero-atrium-wall.webp', crop: [0.02, 0.02, 0.96, 0.96] },
  { url: 'assets/sector-hospitality-02.webp', crop: [0.02, 0.02, 0.96, 0.96] },
  { url: 'assets/hero-boardroom-led.webp', crop: [0.02, 0.02, 0.96, 0.96] },
];

function createCalibratedSceneTexture(THREE, sceneItem) {
  const w = 1280;
  const h = 840;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#10151d');
  grad.addColorStop(1, '#1a2330');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    drawCroppedCover(ctx, img, sceneItem.crop, w, h);
    applyEditorialGrade(ctx, w, h);
    tex.needsUpdate = true;
  };
  img.src = sceneItem.url;
  return tex;
}

/**
 * 1. Photographic WebGL Depth-Parallax Stage (#solutions-3d-canvas)
 *    Uses ResizeObserver (zero per-frame DOM reads) and capped DPR for smooth 60-120fps.
 */
export async function initSolutions3D() {
  const canvas = document.getElementById('solutions-3d-canvas');
  const frame = canvas?.closest('.solutions-canvas-frame');
  const fallbackImg = document.getElementById('solutions-fallback-img');
  if (!canvas) return () => {};

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  try {
    const THREE = await loadThree();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 16 / 10.5, 0.1, 30);
    camera.position.set(0, 0, 5.15);

    const textures = SOLUTIONS_SCENES.map((sceneItem) => createCalibratedSceneTexture(THREE, sceneItem));

    const geo = new THREE.PlaneGeometry(5.2, 3.4, 12, 1);
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      posAttr.setZ(i, (x * x) * 0.025);
    }
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTexA: { value: textures[0] },
        uTexB: { value: textures[0] },
        uMix: { value: 1 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D uTexA;
        uniform sampler2D uTexB;
        uniform float uMix;
        uniform vec2 uPointer;
        uniform float uTime;

        void main() {
          vec2 uv = vUv * 0.94 + 0.03 + uPointer * 0.012;
          vec3 colA = texture2D(uTexA, uv).rgb;
          vec3 colB = texture2D(uTexB, uv).rgb;

          float edge = smoothstep(uMix - 0.16, uMix + 0.16, vUv.x);
          vec3 color = mix(colB, colA, edge);

          // Unified cool-neutral color grade matching Hero showcase slides
          float lum = dot(color, vec3(0.299, 0.587, 0.114));
          color = mix(vec3(lum), color, 0.88) * vec3(0.97, 0.985, 1.02);

          float sweepPos = 0.55 + uPointer.x * 0.25 + sin(uTime * 0.45) * 0.08;
          float sheen = smoothstep(0.22, 0.0, abs((vUv.x * 0.8 + vUv.y * 0.35) - sweepPos));
          color += vec3(0.95, 0.97, 1.0) * sheen * 0.055;

          // Matching bottom dark gradient scrim + subtle edge vignette
          float bottomScrim = smoothstep(0.32, 0.0, vUv.y);
          color = mix(color, vec3(0.031, 0.043, 0.063), bottomScrim * 0.46);

          vec2 d = abs(vUv - 0.5);
          float vig = 1.0 - smoothstep(0.42, 0.54, max(d.x, d.y)) * 0.14;
          gl_FragColor = vec4(color * vig, 1.0);
        }
      `,
    });

    const plane = new THREE.Mesh(geo, mat);
    scene.add(plane);

    let activeIdx = 0;
    let mixStart = -1;
    let pointerX = 0;
    let pointerY = 0;
    let smoothPX = 0;
    let smoothPY = 0;
    let visible = false;
    let rafId = 0;
    let rectCache = { left: 0, top: 0, width: 1, height: 1 };
    const start = performance.now();
    let prevMs = start;

    function updateSize() {
      const r = canvas.getBoundingClientRect();
      rectCache = r;
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    new ResizeObserver(updateSize).observe(canvas);
    updateSize();

    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      pointerY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    });
    canvas.addEventListener('pointerleave', () => {
      pointerX = 0;
      pointerY = 0;
    });

    new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible && !rafId) {
        prevMs = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (!visible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }, { rootMargin: '120px 0px' }).observe(canvas);

    function tick(now) {
      rafId = 0;
      if (!visible || document.hidden) return;
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) * 0.001));
      prevMs = now;
      const t = Math.max(0, (now - start) * 0.001);
      const alpha = 1 - Math.exp(-12 * dt);

      smoothPX += (pointerX - smoothPX) * alpha;
      smoothPY += (pointerY - smoothPY) * alpha;

      if (mixStart >= 0) {
        const p = Math.min(1, (t - mixStart) / 0.52);
        mat.uniforms.uMix.value = p * p * (3 - 2 * p);
        if (p >= 1) mixStart = -1;
      }

      if (!reduced) {
        plane.rotation.y = smoothPX * 0.065;
        plane.rotation.x = -smoothPY * 0.045;
      }
      mat.uniforms.uPointer.value.set(smoothPX, smoothPY);
      mat.uniforms.uTime.value = t;
      renderer.render(scene, camera);
    }

    return (idx) => {
      if (idx === activeIdx) return;
      mat.uniforms.uTexA.value = textures[activeIdx];
      mat.uniforms.uTexB.value = textures[idx] || textures[0];
      activeIdx = idx;
      mat.uniforms.uMix.value = 0;
      mixStart = Math.max(0, (performance.now() - start) * 0.001);
      if (fallbackImg) fallbackImg.src = SOLUTIONS_SCENES[idx]?.url || SOLUTIONS_SCENES[0].url;
    };
  } catch {
    frame?.classList.add('is-fallback');
    return (idx) => {
      if (fallbackImg) fallbackImg.src = SOLUTIONS_SCENES[idx]?.url || SOLUTIONS_SCENES[0].url;
    };
  }
}

/**
 * 2. Dark Ambient WebGL Fiber & Server Topology Field (#network-3d-canvas)
 *    Capped at 1.0 DPR and ResizeObserver-driven for lightweight 60fps backdrop.
 */
export async function initNetwork3D() {
  const canvas = document.getElementById('network-3d-canvas');
  if (!canvas) return () => {};

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let accentMix = 0;

  try {
    const THREE = await loadThree();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 50);
    camera.position.set(0, 0, 9.5);

    const count = 42;
    const nodes = [];
    const posArray = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const h1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const h2 = Math.abs(Math.sin(i * 78.233) * 19341.12) % 1;
      const h3 = Math.abs(Math.cos(i * 39.14) * 28412.71) % 1;
      const x = h1 * 14 - 7;
      const y = h2 * 7.5 - 3.75;
      const z = h3 * 4 - 2;
      nodes.push({ x, y, z });
      posArray[i * 3] = x;
      posArray[i * 3 + 1] = y;
      posArray[i * 3 + 2] = z;
    }

    const pointGeo = new THREE.BufferGeometry();
    pointGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const pointMat = new THREE.PointsMaterial({
      color: 0xf2b705,
      size: 0.072,
      transparent: true,
      opacity: 0.38,
    });
    const points = new THREE.Points(pointGeo, pointMat);

    const linePts = [];
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dz = nodes[i].z - nodes[j].z;
        if (dx * dx + dy * dy + dz * dz < 9.5) {
          linePts.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x3b6e7d,
      transparent: true,
      opacity: 0.16,
    });
    const lines = new THREE.LineSegments(lineGeo, lineMat);

    const group = new THREE.Group();
    group.add(lines, points);
    scene.add(group);

    let visible = false;
    let rafId = 0;
    let targetRotY = 0;
    let parentRect = { left: 0, width: 1 };
    const start = performance.now();
    let prevMs = start;

    function updateSize() {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (canvas.parentElement) parentRect = canvas.parentElement.getBoundingClientRect();
    }

    new ResizeObserver(updateSize).observe(canvas);
    updateSize();

    new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible && !rafId) {
        prevMs = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (!visible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }, { rootMargin: '120px 0px' }).observe(canvas);

    canvas.parentElement?.addEventListener('pointermove', (e) => {
      targetRotY = ((e.clientX - parentRect.left) / Math.max(1, parentRect.width) - 0.5) * 0.16;
    });

    function tick(now) {
      rafId = 0;
      if (!visible || document.hidden) return;
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) * 0.001));
      prevMs = now;
      const t = Math.max(0, (now - start) * 0.001);

      if (!reduced) {
        const alpha = 1 - Math.exp(-5 * dt);
        group.rotation.y += ((targetRotY + Math.sin(t * 0.18) * 0.08) - group.rotation.y) * alpha;
        group.rotation.x = Math.cos(t * 0.14) * 0.04;
      }
      pointMat.opacity = 0.42 + accentMix * 0.28;
      accentMix *= Math.exp(-4 * dt);
      renderer.render(scene, camera);
    }

    return () => {
      accentMix = 1;
    };
  } catch {
    return () => {};
  }
}
