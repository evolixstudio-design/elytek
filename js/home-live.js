import { applyEditorialGrade, drawCroppedCover, loadThree } from './led-shader.js';

const PITCH_PRESETS = [
  { id: 'P0.9', pitchMm: 0.9, density: '1,234,568', minViewM: 0.9, maxViewM: 6.0, powerW: 410, contrast: '10,000 : 1', cellsX: 112 },
  { id: 'P1.5', pitchMm: 1.5, density: '444,444', minViewM: 1.5, maxViewM: 12.0, powerW: 520, contrast: '8,000 : 1', cellsX: 72 },
  { id: 'P2.5', pitchMm: 2.5, density: '160,000', minViewM: 2.5, maxViewM: 20.0, powerW: 640, contrast: '6,500 : 1', cellsX: 46 },
];

const LAB_SOURCES = [
  { url: 'assets/hero-atrium-wall.webp', label: 'Atrium Wall' },
  { url: 'assets/sector-corporate-02.webp', label: 'Conference Wall' },
  { url: 'assets/sector-hospitality-02.webp', label: 'Concierge Kiosk' },
];

const SIGNAL_SCENARIOS = [
  {
    name: 'Commercial Atrium Wall',
    nodes: ['Fiber Core 10GbE', 'LED Sync Processor', 'APC Smart-UPS', 'Micro-LED P0.9 Canvas'],
    linkText: 'View LED display specs',
    href: 'services.html#led',
    throughputGbps: 11.8,
    latencyMs: 1.1,
    drawWatts: 1840,
  },
  {
    name: 'Retail Wayfinding Hub',
    nodes: ['LAN / Wi-Fi Controller', 'Signage CMS Server', 'UPS & Surge Rack', 'Touch Kiosk Fleet'],
    linkText: 'Browse kiosk hardware',
    href: 'services.html#kiosks',
    throughputGbps: 4.2,
    latencyMs: 1.4,
    drawWatts: 960,
  },
  {
    name: 'Enterprise IT & Security Fit-Out',
    nodes: ['Structured Cat6A + PABX', 'NAS Backup Array', 'CCTV & Gate Control', 'Managed Meeting Displays'],
    linkText: 'Explore IT capabilities',
    href: 'services.html#it-infrastructure',
    throughputGbps: 9.6,
    latencyMs: 0.9,
    drawWatts: 1420,
  },
];

function createCalibratedLabTexture(THREE, url) {
  const w = 1024;
  const h = 640;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#10151d');
  g.addColorStop(1, '#1a2330');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    drawCroppedCover(ctx, img, [0.02, 0.02, 0.96, 0.96], w, h);
    applyEditorialGrade(ctx, w, h);
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

/**
 * 1. WebGL Micro-LED Subpixel & Viewing-Distance Optical Simulator (#pitch-lab-canvas)
 */
export async function initOpticalPitchLab() {
  const canvas = document.getElementById('pitch-lab-canvas');
  const stage = document.getElementById('pitch-lab-stage');
  const distSlider = document.getElementById('lab-distance');
  const nitsSlider = document.getElementById('lab-nits');
  const opticalToggle = document.getElementById('lab-optical-toggle');
  const distValEl = document.getElementById('lab-distance-val');
  const nitsValEl = document.getElementById('lab-nits-val');
  const metricDensity = document.getElementById('lab-metric-density');
  const metricComfort = document.getElementById('lab-metric-comfort');
  const metricContrast = document.getElementById('lab-metric-contrast');
  const metricPower = document.getElementById('lab-metric-power');
  if (!canvas || !stage) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pitchIdx = 0;
  let sourceIdx = 0;
  let distanceM = 2.8;
  let luminanceNits = 1200;
  let opticalCoat = true;

  function syncTelemetry() {
    const p = PITCH_PRESETS[pitchIdx];
    const scaledPower = Math.round(p.powerW * (luminanceNits / 1200));
    const isOptimal = distanceM >= p.minViewM;
    if (distValEl) distValEl.textContent = `${distanceM.toFixed(1)} m`;
    if (nitsValEl) nitsValEl.textContent = `${luminanceNits} nits`;
    if (metricDensity) metricDensity.textContent = `${p.density} px/m²`;
    if (metricComfort) {
      metricComfort.textContent = isOptimal
        ? `Seamless (>= ${p.minViewM.toFixed(1)} m)`
        : `Subpixel visible (< ${p.minViewM.toFixed(1)} m)`;
    }
    if (metricContrast) metricContrast.textContent = opticalCoat ? p.contrast : '4,500 : 1';
    if (metricPower) metricPower.textContent = `${scaledPower} W/m²`;
  }

  let shaderMat = null;
  let labTextures = [];

  try {
    const THREE = await loadThree();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x0e1116, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    labTextures = LAB_SOURCES.map((s) => createCalibratedLabTexture(THREE, s.url));

    shaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: labTextures[0] },
        uCellsX: { value: PITCH_PRESETS[0].cellsX },
        uDistance: { value: distanceM },
        uGain: { value: luminanceNits / 1200 },
        uOptical: { value: opticalCoat ? 1 : 0 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uLens: { value: 0 },
        uAspect: { value: 16 / 10 },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D uTex;
        uniform float uCellsX;
        uniform float uDistance;
        uniform float uGain;
        uniform float uOptical;
        uniform vec2 uPointer;
        uniform float uLens;
        uniform float uAspect;
        uniform float uTime;

        vec3 renderDiodeMatrix(vec2 uv, float gridScale, float pixelStrength, float gain) {
          vec2 cellCount = vec2(gridScale, gridScale / uAspect);
          vec2 quantizedUv = (floor(uv * cellCount) + 0.5) / cellCount;
          vec2 smoothUv = mix(quantizedUv, uv, clamp((uDistance - 1.5) * 0.18, 0.12, 0.92));
          vec3 src = texture2D(uTex, clamp(smoothUv, 0.002, 0.998)).rgb * (0.85 + gain * 0.25);

          // RGB physical subpixel micro-strips + black-matrix louver spacing
          vec2 sub = fract(uv * cellCount);
          float gapY = smoothstep(0.0, 0.14, sub.y) * smoothstep(1.0, 0.86, sub.y);
          float rMask = smoothstep(0.04, 0.12, sub.x) * smoothstep(0.32, 0.26, sub.x);
          float gMask = smoothstep(0.36, 0.44, sub.x) * smoothstep(0.64, 0.58, sub.x);
          float bMask = smoothstep(0.68, 0.76, sub.x) * smoothstep(0.96, 0.90, sub.x);
          vec3 diode = src * vec3(rMask, gMask, bMask) * gapY * 2.45;

          return mix(src, diode, clamp(pixelStrength, 0.0, 1.0));
        }

        void main() {
          // Physical subpixel visibility reduces cleanly with simulated viewing distance
          float subpixelStrength = clamp(1.32 - (uDistance * 0.16), 0.12, 0.95) * (1.0 - uOptical * 0.24);
          vec3 baseCol = renderDiodeMatrix(vUv, uCellsX, subpixelStrength, uGain);

          // Optical louver ambient contrast & subtle glass anti-reflective finish
          vec3 blackMatrix = mix(vec3(0.04, 0.05, 0.07), baseCol, 0.88 + uOptical * 0.11);
          vec3 outCol = mix(baseCol, blackMatrix, 0.35);

          // Cursor-driven optical inspection loupe showing crisp magnified LED diodes
          vec2 aspectDelta = (vUv - uPointer) * vec2(uAspect, 1.0);
          float lensDist = length(aspectDelta);
          float lensRad = 0.21;
          if (uLens > 0.02 && lensDist < lensRad) {
            vec2 lensUv = uPointer + (vUv - uPointer) * 0.26;
            vec3 magCol = renderDiodeMatrix(lensUv, uCellsX * 1.15, 0.96, uGain * 1.08);
            float rim = smoothstep(lensRad - 0.012, lensRad - 0.004, lensDist);
            vec3 accent = vec3(0.949, 0.718, 0.02);
            vec3 lensFinal = mix(magCol, accent, rim * uLens);
            float inside = smoothstep(lensRad, lensRad - 0.006, lensDist);
            outCol = mix(outCol, lensFinal, inside * uLens);
          }

          // Subtle live 60Hz optical scan wave
          float scan = 0.985 + 0.015 * sin(vUv.y * 42.0 - uTime * 2.4);
          gl_FragColor = vec4(clamp(outCol * scan, 0.0, 1.0), 1.0);
        }
      `,
    });

    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shaderMat));

    function updateSize() {
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      shaderMat.uniforms.uAspect.value = w / h;
      renderer.render(scene, camera);
    }
    new ResizeObserver(updateSize).observe(canvas);
    updateSize();

    let targetLens = 0;
    let smoothLens = 0;
    let ptrX = 0.5;
    let ptrY = 0.5;
    let visible = false;
    let rafId = 0;
    const startMs = performance.now();
    let prevMs = startMs;

    stage.addEventListener('pointermove', (e) => {
      if (reduced) return;
      const r = canvas.getBoundingClientRect();
      ptrX = (e.clientX - r.left) / Math.max(1, r.width);
      ptrY = 1 - (e.clientY - r.top) / Math.max(1, r.height);
      targetLens = 1;
    });
    stage.addEventListener('pointerleave', () => {
      targetLens = 0;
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
    }, { rootMargin: '160px 0px' }).observe(canvas);

    function tick(now) {
      rafId = 0;
      if (!visible || document.hidden) return;
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) * 0.001));
      prevMs = now;
      smoothLens += (targetLens - smoothLens) * (1 - Math.exp(-10 * dt));

      const p = PITCH_PRESETS[pitchIdx];
      shaderMat.uniforms.uTex.value = labTextures[sourceIdx];
      shaderMat.uniforms.uCellsX.value = p.cellsX;
      shaderMat.uniforms.uDistance.value = distanceM;
      shaderMat.uniforms.uGain.value = luminanceNits / 1200;
      shaderMat.uniforms.uOptical.value = opticalCoat ? 1 : 0;
      shaderMat.uniforms.uPointer.value.set(ptrX, ptrY);
      shaderMat.uniforms.uLens.value = reduced ? 0 : smoothLens;
      shaderMat.uniforms.uTime.value = reduced ? 0 : (now - startMs) * 0.001;

      renderer.render(scene, camera);
    }
  } catch {
    stage.classList.add('is-fallback');
  }

  document.querySelectorAll('[data-lab-pitch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pitchIdx = Number(btn.dataset.labPitch);
      document.querySelectorAll('[data-lab-pitch]').forEach((b) => {
        b.setAttribute('aria-pressed', String(Number(b.dataset.labPitch) === pitchIdx));
      });
      syncTelemetry();
    });
  });

  document.querySelectorAll('[data-lab-source]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sourceIdx = Number(btn.dataset.labSource);
      document.querySelectorAll('[data-lab-source]').forEach((b) => {
        b.setAttribute('aria-pressed', String(Number(b.dataset.labSource) === sourceIdx));
      });
    });
  });

  distSlider?.addEventListener('input', (e) => {
    distanceM = Number(e.target.value);
    syncTelemetry();
  });

  nitsSlider?.addEventListener('input', (e) => {
    luminanceNits = Number(e.target.value);
    syncTelemetry();
  });

  opticalToggle?.addEventListener('click', () => {
    opticalCoat = !opticalCoat;
    opticalToggle.setAttribute('aria-pressed', String(opticalCoat));
    syncTelemetry();
  });

  syncTelemetry();
}

/**
 * 2. Live Interactive Signal-to-Display Architecture Canvas + Real-Time Node Telemetry Ticker
 */
export function initLiveArchitectureBus() {
  const canvas = document.getElementById('home-signal-canvas');
  const scenarioBtns = document.querySelectorAll('[data-signal-scenario]');
  const linkEl = document.getElementById('signal-scenario-link');
  const throughputEl = document.getElementById('signal-throughput');
  const latencyEl = document.getElementById('signal-latency');
  const powerEl = document.getElementById('signal-power');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeIdx = 0;
  let visible = false;
  let rafId = 0;
  let lastTickerMs = 0;
  const startMs = performance.now();

  function syncScenarioUI() {
    const s = SIGNAL_SCENARIOS[activeIdx];
    scenarioBtns.forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.signalScenario) === activeIdx));
    });
    if (linkEl) {
      linkEl.href = s.href;
      linkEl.textContent = s.linkText;
    }
    if (throughputEl) throughputEl.textContent = `${s.throughputGbps.toFixed(1)} Gbps`;
    if (latencyEl) latencyEl.textContent = `${s.latencyMs.toFixed(1)} ms`;
    if (powerEl) powerEl.textContent = `${s.drawWatts} W`;
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    draw(performance.now());
  }
  new ResizeObserver(resize).observe(canvas);

  function draw(now) {
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const t = reduced ? 0 : (now - startMs) * 0.001;
    const s = SIGNAL_SCENARIOS[activeIdx];
    const nodes = s.nodes;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0e1116';
    ctx.fillRect(0, 0, w, h);

    // Architectural schematic grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1 * dpr;
    const gridStep = 36 * dpr;
    for (let x = gridStep; x < w; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = gridStep; y < h; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const isStacked = w < 640 * dpr;
    const positions = [];
    const nodeW = isStacked ? Math.min(w * 0.42, 168 * dpr) : Math.min((w - 80 * dpr) / 4 * 0.88, 195 * dpr);
    const nodeH = isStacked ? 62 * dpr : 76 * dpr;

    if (isStacked) {
      const lx = w * 0.27;
      const rx = w * 0.73;
      const ty = h * 0.30;
      const by = h * 0.72;
      positions.push({ cx: lx, cy: ty }, { cx: rx, cy: ty }, { cx: lx, cy: by }, { cx: rx, cy: by });
    } else {
      const padX = Math.max(nodeW * 0.55 + 16 * dpr, w * 0.11);
      const spanX = (w - padX * 2) / Math.max(1, nodes.length - 1);
      const midY = h * 0.52;
      for (let i = 0; i < nodes.length; i++) {
        positions.push({ cx: padX + i * spanX, cy: midY });
      }
    }

    // Backbone links + animated telemetry packet pulses between 4 architectural stages
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = positions[i];
      const b = positions[i + 1];
      ctx.strokeStyle = '#2b3441';
      ctx.lineWidth = 2.2 * dpr;
      ctx.beginPath();
      ctx.moveTo(a.cx, a.cy);
      ctx.lineTo(b.cx, b.cy);
      ctx.stroke();

      for (let p = 0; p < 2; p++) {
        const frac = (t * 0.42 + i * 0.25 + p * 0.5) % 1;
        const px = a.cx + (b.cx - a.cx) * frac;
        const py = a.cy + (b.cy - a.cy) * frac;
        ctx.fillStyle = p === 0 ? '#f2b705' : '#52b6cc';
        ctx.beginPath();
        ctx.arc(px, py, 3.6 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Render 4 stage boxes
    for (let i = 0; i < nodes.length; i++) {
      const { cx, cy } = positions[i];
      const rx = cx - nodeW * 0.5;
      const ry = cy - nodeH * 0.5;

      ctx.fillStyle = '#161b22';
      ctx.fillRect(rx, ry, nodeW, nodeH);
      ctx.strokeStyle = i === nodes.length - 1 ? '#f2b705' : '#2f3846';
      ctx.lineWidth = (i === nodes.length - 1 ? 2 : 1.2) * dpr;
      ctx.strokeRect(rx, ry, nodeW, nodeH);

      ctx.fillStyle = '#f2b705';
      ctx.fillRect(rx, ry, 3.5 * dpr, nodeH);

      ctx.fillStyle = '#98a2b3';
      ctx.font = `600 ${Math.round(10 * dpr)}px "JetBrains Mono", Consolas, monospace`;
      ctx.fillText(`0${i + 1} // STAGE`, rx + 11 * dpr, ry + 20 * dpr);

      ctx.fillStyle = '#f2f4f7';
      ctx.font = `700 ${Math.round((isStacked ? 11.5 : 13) * dpr)}px Inter, Arial, sans-serif`;
      ctx.fillText(nodes[i], rx + 11 * dpr, ry + (isStacked ? 42 : 47) * dpr, nodeW - 18 * dpr);
    }
  }

  function tick(now) {
    rafId = 0;
    if (!visible || document.hidden) return;
    rafId = requestAnimationFrame(tick);
    draw(now);

    if (!reduced && now - lastTickerMs > 900) {
      lastTickerMs = now;
      const s = SIGNAL_SCENARIOS[activeIdx];
      const jitter = Math.sin(now * 0.0023);
      if (throughputEl) throughputEl.textContent = `${(s.throughputGbps + jitter * 0.2).toFixed(1)} Gbps`;
      if (latencyEl) latencyEl.textContent = `${Math.max(0.6, s.latencyMs + jitter * 0.08).toFixed(1)} ms`;
      if (powerEl) powerEl.textContent = `${Math.round(s.drawWatts + jitter * 14)} W`;
    }
  }

  new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? false;
    if (visible && !rafId && !reduced) {
      rafId = requestAnimationFrame(tick);
    } else if (!visible && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }, { rootMargin: '120px 0px' }).observe(canvas);

  scenarioBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeIdx = Number(btn.dataset.signalScenario);
      syncScenarioUI();
      draw(performance.now());
    });
  });

  syncScenarioUI();
  resize();
}
