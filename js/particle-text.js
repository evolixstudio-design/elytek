/**
 * Flat 2D GLSL "ELYTEK" Particle Text Module (contact.html ONLY)
 * - Renders directly on transparent canvas over light background (#f6f7f9), zero dark box/vignette/sphere
 * - Samples ONLY actual letterform alpha from 2D raster ("ELYTEK") — zero outer halo/ring padding
 * - Slow ~3.2s eased spatial assembly on load, followed by subtle micro-drift & normalized cursor repulsion
 * - Dual-tone crisp ~2.5px dots (#0e1116 obsidian + #dca500 amber gold) with visible light negative space
 * - Scroll-safe pointer rect refresh + reduced-motion instant static formation + mobile density trim
 */

let threeModPromise = null;

function loadThreeRuntime() {
  if (!threeModPromise) {
    threeModPromise = import('https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js');
  }
  return threeModPromise;
}

export async function initContactParticleText() {
  const canvas = document.getElementById('contact-particle-canvas');
  const stage = document.getElementById('contact-particle-stage');
  if (!canvas || !stage) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCompact =
    window.innerWidth < 820 ||
    (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);

  try {
    const THREE = await loadThreeRuntime();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 30);
    camera.position.set(0, 0, 4.75);
    camera.lookAt(0, 0, 0);

    // Offscreen 2D canvas rasterization — sample ONLY actual letterform alpha
    const tw = 1280;
    const th = 360;
    const textCanvas = document.createElement('canvas');
    textCanvas.width = tw;
    textCanvas.height = th;
    const tctx = textCanvas.getContext('2d');
    tctx.clearRect(0, 0, tw, th);
    tctx.fillStyle = '#ffffff';
    tctx.font = '900 264px Inter, Arial, sans-serif';
    tctx.textAlign = 'center';
    tctx.textBaseline = 'middle';
    tctx.fillText('ELYTEK', tw * 0.5, th * 0.53);

    const imgData = tctx.getImageData(0, 0, tw, th).data;
    const step = isCompact ? 5 : 3;
    const worldScaleX = 8.4;
    const worldScaleY = worldScaleX * (th / tw);

    let rng = 20261130;
    const nextRand = () => {
      rng = (rng * 1664525 + 1013904223) >>> 0;
      return rng / 4294967296;
    };

    const sampledHome = [];
    const sampledStart = [];
    const sampledSeed = [];
    const sampledColor = [];

    for (let y = 1; y < th - 1; y += step) {
      for (let x = 1; x < tw - 1; x += step) {
        const jx = Math.min(tw - 1, Math.max(0, Math.round(x + (nextRand() - 0.5) * (step * 0.55))));
        const jy = Math.min(th - 1, Math.max(0, Math.round(y + (nextRand() - 0.5) * (step * 0.55))));
        const alpha = imgData[(jy * tw + jx) * 4 + 3];
        if (alpha > 132) {
          const wx = (jx / tw - 0.5) * worldScaleX;
          const wy = -(jy / th - 0.5) * worldScaleY;
          sampledHome.push(wx, wy, 0);

          // Dispersed spatial origins across viewport for unhurried assembly into "ELYTEK"
          const ang = nextRand() * Math.PI * 2;
          const dist = 1.4 + nextRand() * 4.4;
          sampledStart.push(
            wx * 0.45 + Math.cos(ang) * dist,
            wy * 0.45 + Math.sin(ang) * (dist * 0.58),
            (nextRand() - 0.5) * 1.4
          );

          sampledSeed.push(nextRand(), nextRand(), nextRand());

          // High-contrast Obsidian (#0E1116) core with ~28% Amber (#D99E00) accent flecks on light ground
          const isAccent = nextRand() > 0.72;
          if (isAccent) {
            sampledColor.push(0.86, 0.62, 0.01);
          } else {
            const shade = 0.05 + nextRand() * 0.05;
            sampledColor.push(shade, shade * 1.15, shade * 1.38);
          }
        }
      }
    }

    const particleCount = sampledHome.length / 3;
    stage.dataset.particleCount = String(particleCount);
    stage.setAttribute(
      'aria-label',
      reduced
        ? `ELYTEK particle wordmark (${particleCount.toLocaleString()} static particles)`
        : `Interactive ELYTEK particle wordmark (${particleCount.toLocaleString()} particles)`
    );

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(sampledHome, 3));
    geo.setAttribute('aStart', new THREE.Float32BufferAttribute(sampledStart, 3));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(sampledSeed, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(sampledColor, 3));

    const trailUniformData = Array.from({ length: 14 }, () => new THREE.Vector3(999, 999, 99));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAssemble: { value: reduced ? 1 : 0 },
        uPointer: { value: new THREE.Vector2(999, 999) },
        uTrail: { value: trailUniformData },
        uHover: { value: 0 },
        uReduced: { value: reduced ? 1 : 0 },
        uPixelRatio: { value: dpr },
        uBaseSize: { value: isCompact ? 2.3 : 2.85 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aStart;
        attribute vec3 aSeed;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uAssemble;
        uniform vec2 uPointer;
        uniform vec3 uTrail[14];
        uniform float uHover;
        uniform float uReduced;
        uniform float uPixelRatio;
        uniform float uBaseSize;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float motionOn = 1.0 - uReduced;

          // Unhurried staggered assembly into home letterforms after initial ambient hover
          float delay = aSeed.x * 0.44;
          float localT = clamp((uAssemble - delay) / (1.0 - 0.44), 0.0, 1.0);
          float ease = uReduced > 0.5 ? 1.0 : 1.0 - pow(1.0 - localT, 3.0);

          vec3 p = mix(aStart, position, ease);

          // Gentle mid-flight curve settling cleanly to flat z = 0 on completion
          float flightCurve = sin(localT * 3.14159265) * (1.0 - uReduced);
          p.x += (aSeed.y - 0.5) * 0.56 * flightCurve;
          p.y += (aSeed.z - 0.5) * 0.42 * flightCurve;

          // Subtle ambient idle micro-drift only once assembled (zero globe spin)
          float phase = aSeed.x * 6.2831853;
          float phase2 = aSeed.y * 6.2831853;
          p.x += cos(uTime * 1.15 + phase) * 0.009 * ease * motionOn;
          p.y += sin(uTime * 1.02 + phase2) * 0.009 * ease * motionOn;

          // Realistic delayed wake + hover repulsion away from cursor
          float scatterAmount = 0.0;
          if (motionOn > 0.5) {
            vec2 totalPush = vec2(0.0);
            float rad = 1.05;
            float holdDelay = 0.25 + aSeed.y * 1.15;
            float returnDur = 1.45 + aSeed.z * 1.25;

            for (int i = 0; i < 14; i++) {
              vec3 node = uTrail[i];
              float nodeAge = node.z;
              if (nodeAge >= 0.0 && nodeAge < (holdDelay + returnDur)) {
                vec2 delta = p.xy - node.xy;
                float dist = length(delta);
                if (dist < rad) {
                  float falloff = smoothstep(rad, 0.0, dist);
                  float retT = clamp((nodeAge - holdDelay) / returnDur, 0.0, 1.0);
                  float wakeDecay = nodeAge <= holdDelay
                    ? 1.0
                    : pow(1.0 - smoothstep(0.0, 1.0, retT), 2.2);
                  float wakeForce = falloff * falloff * wakeDecay;
                  vec2 dir = dist > 0.0001
                    ? delta / dist
                    : vec2(cos(phase), sin(phase));
                  vec2 perp = vec2(-dir.y, dir.x);
                  float swirl = sin(retT * 3.14159265) * (aSeed.x - 0.5) * 0.16;
                  vec2 candidate = (dir * (wakeForce * (0.78 + aSeed.z * 0.44))) + (perp * swirl * wakeForce);
                  if (length(candidate) > length(totalPush)) {
                    totalPush = candidate;
                  }
                  scatterAmount = max(scatterAmount, wakeForce);
                }
              }
            }

            // Live cursor pocket when stationary on hover
            if (uHover > 0.001) {
              vec2 hDelta = p.xy - uPointer;
              float hDist = length(hDelta);
              if (hDist < rad) {
                float hFalloff = smoothstep(rad, 0.0, hDist);
                float hForce = hFalloff * hFalloff * uHover;
                vec2 hDir = hDist > 0.0001
                  ? hDelta / hDist
                  : vec2(cos(phase), sin(phase));
                vec2 hCandidate = hDir * (hForce * (0.78 + aSeed.z * 0.44));
                if (length(hCandidate) > length(totalPush)) {
                  totalPush = hCandidate;
                }
                scatterAmount = max(scatterAmount, hForce);
              }
            }

            p.xy += totalPush;
          }

          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (uBaseSize + aSeed.z * 0.7) * uPixelRatio;

          // Subtle accent shift on scattered particles while preserving crisp contrast on light ground
          vec3 accentGold = vec3(0.949, 0.718, 0.02);
          vColor = mix(aColor, accentGold, clamp(scatterAmount * 0.85, 0.0, 0.78));
          vAlpha = (0.25 + 0.75 * ease) * (0.86 + aSeed.y * 0.14);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          float circle = 1.0 - smoothstep(0.28, 0.5, d);
          if (circle < 0.03) discard;
          gl_FragColor = vec4(vColor, circle * vAlpha);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);

    let targetPtrX = 999;
    let targetPtrY = 999;
    let smoothPtrX = 999;
    let smoothPtrY = 999;
    let lastWakeX = 999;
    let lastWakeY = 999;
    let trailWriteIdx = 0;
    let targetHover = 0;
    let smoothHover = 0;
    let visible = false;
    let rafId = 0;
    let assembleStartMs = null;
    const initialHoverPauseSec = 0.45; // Brief suspension before 4.4s staggered inward migration
    const assembleDurationMs = 4400;
    let prevMs = performance.now();

    function updateSize() {
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < 640 ? 44 : 34;
      const tanHalf = Math.tan((camera.fov * Math.PI) / 360);
      const fitW = 3.7 / (tanHalf * camera.aspect);
      const fitH = 1.32 / tanHalf;
      camera.position.z = Math.max(4.55, fitW, fitH);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }

    new ResizeObserver(updateSize).observe(canvas);
    updateSize();

    function stampTrail(x, y) {
      trailUniformData[trailWriteIdx].set(x, y, 0);
      trailWriteIdx = (trailWriteIdx + 1) % trailUniformData.length;
      lastWakeX = x;
      lastWakeY = y;
    }

    function updatePointerFromEvent(e) {
      if (reduced) return;
      const r = canvas.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
      const ny = -(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1);
      const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const halfW = halfH * camera.aspect;
      const wx = nx * halfW;
      const wy = ny * halfH;
      if (targetHover < 0.5) {
        smoothPtrX = wx;
        smoothPtrY = wy;
        stampTrail(wx, wy);
      } else {
        const dx = wx - lastWakeX;
        const dy = wy - lastWakeY;
        if (dx * dx + dy * dy >= 0.0045) {
          stampTrail(wx, wy);
        }
      }
      targetPtrX = wx;
      targetPtrY = wy;
      targetHover = 1;
    }

    stage.addEventListener('pointerenter', updatePointerFromEvent);
    stage.addEventListener('pointermove', updatePointerFromEvent);
    stage.addEventListener('pointerleave', () => {
      if (targetHover > 0.5 && smoothPtrX < 500) {
        stampTrail(smoothPtrX, smoothPtrY);
      }
      targetHover = 0;
    });

    new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible && assembleStartMs === null) {
        assembleStartMs = performance.now();
      }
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
      if (assembleStartMs === null) assembleStartMs = now;

      const t = Math.max(0, (now - assembleStartMs) * 0.001);
      const activeAssembleSec = Math.max(0, t - initialHoverPauseSec);
      const assembleT = reduced ? 1 : Math.min(1, (activeAssembleSec * 1000) / assembleDurationMs);

      const fastAlpha = 1 - Math.exp(-15 * dt);
      const hoverAlpha = 1 - Math.exp(-(targetHover > 0.5 ? 12 : 2.2) * dt);

      smoothPtrX += (targetPtrX - smoothPtrX) * fastAlpha;
      smoothPtrY += (targetPtrY - smoothPtrY) * fastAlpha;
      smoothHover += (targetHover - smoothHover) * hoverAlpha;

      for (let i = 0; i < trailUniformData.length; i++) {
        if (trailUniformData[i].z < 12) {
          trailUniformData[i].z += dt;
        }
      }

      mat.uniforms.uTime.value = reduced ? 0 : t;
      mat.uniforms.uAssemble.value = assembleT;
      mat.uniforms.uPointer.value.set(smoothPtrX, smoothPtrY);
      mat.uniforms.uHover.value = reduced ? 0 : smoothHover;

      renderer.render(scene, camera);
    }
  } catch {
    stage?.classList.add('is-fallback');
  }
}
