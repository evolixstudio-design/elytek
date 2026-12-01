import {
  SHOWROOM_FRAGMENT,
  applyEditorialGrade,
  buildShowroomMesh,
  createBezelGradientTexture,
  createGlassGlareTexture,
  createKioskDirectoryTexture,
  createRadialShadowTexture,
  createRoundedPanelGeometry,
  createStudioEnvTexture,
  drawCroppedCover,
  loadThree,
  mat4Multiply,
  mat4Perspective,
  mat4RotateX,
  mat4RotateY,
} from './led-shader.js';

const MODELS = [
  {
    name: 'Frameless Micro-LED screen',
    type: 'Display systems',
    photo: 'assets/hero-atrium-wall.webp',
    alt: 'Commercial LED display in an architectural atrium',
    credit: 'ELYTEK // Atrium LED installation',
    fallbackId: 'led8',
  },
  {
    name: 'Interactive touch kiosk',
    type: 'Interactive systems',
    photo: 'assets/sector-hospitality-02.webp',
    alt: 'Freestanding horizontal touch wayfinding kiosk in a travertine hall',
    credit: 'ELYTEK // Wayfinding concierge kiosk',
    fallbackId: 'h26',
  },
  {
    name: 'Enterprise server rack',
    type: 'IT infrastructure',
    photo: null,
    alt: 'Enterprise server infrastructure rack 3D model',
    credit: null,
    fallbackId: 'h24',
  },
];

function buildCalibratedShowroomScreenTexture(THREE, url) {
  const w = 1280;
  const h = 720;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#10151d');
  g.addColorStop(1, '#1a2330');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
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

function buildPbrShowroomModel(THREE, id) {
  const group = new THREE.Group();
  const animatedLeds = [];

  const titanium = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createBezelGradientTexture(THREE),
    metalness: 0.74,
    roughness: 0.28,
  });
  const anodizedInner = new THREE.MeshStandardMaterial({
    color: 0x0b0e13,
    metalness: 0.85,
    roughness: 0.22,
  });
  const brushedAlu = new THREE.MeshStandardMaterial({
    color: 0x8d9aae,
    metalness: 0.48,
    roughness: 0.34,
  });
  const matteSteel = new THREE.MeshStandardMaterial({
    color: 0x222a36,
    metalness: 0.42,
    roughness: 0.46,
  });
  const glass = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: createGlassGlareTexture(THREE),
    transparent: true,
    opacity: 1,
    depthWrite: false,
  });

  if (id === 0) {
    const shell = new THREE.Mesh(createRoundedPanelGeometry(THREE, 4.34, 2.5, 0.11, 0.05, 0.016), titanium);
    shell.position.z = -0.02;
    const rim = new THREE.Mesh(createRoundedPanelGeometry(THREE, 4.18, 2.34, 0.026, 0.028, 0.008), anodizedInner);
    rim.position.z = 0.036;
    const tex = buildCalibratedShowroomScreenTexture(THREE, 'assets/hero-atrium-wall.webp');
    const display = new THREE.Mesh(
      new THREE.PlaneGeometry(4.12, 2.28),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    display.position.z = 0.062;
    const glassLayer = new THREE.Mesh(new THREE.PlaneGeometry(4.12, 2.28), glass);
    glassLayer.position.z = 0.068;
    const statusPill = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.01, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xf2b705 })
    );
    statusPill.position.set(0, -1.19, 0.045);
    // Rear structural cabinet bays for 360-degree orbit fidelity
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 2; r++) {
        const bay = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 0.03), matteSteel);
        bay.position.set((c - 1.5) * 0.98, (r - 0.5) * 1.12, -0.088);
        group.add(bay);
      }
    }
    group.add(shell, rim, display, glassLayer, statusPill);
  } else if (id === 1) {
    // Weighted chamfered architectural steel base plinth + 4 stabilizer feet
    const basePlinth = new THREE.Mesh(createRoundedPanelGeometry(THREE, 1.82, 1.06, 0.08, 0.06, 0.014), titanium);
    basePlinth.rotation.x = Math.PI / 2;
    basePlinth.position.y = -1.36;
    const flange = new THREE.Mesh(createRoundedPanelGeometry(THREE, 0.72, 0.44, 0.04, 0.04, 0.01), brushedAlu);
    flange.rotation.x = Math.PI / 2;
    flange.position.y = -1.31;
    for (const fx of [-0.76, 0.76]) {
      for (const fz of [-0.38, 0.38]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.04, 12), anodizedInner);
        foot.position.set(fx, -1.42, fz);
        group.add(foot);
      }
    }

    // Dual-channel vertical spine column + brushed aluminum side rails + rear latch hatch
    const spineCore = new THREE.Mesh(createRoundedPanelGeometry(THREE, 0.52, 1.62, 0.16, 0.03, 0.01), matteSteel);
    spineCore.position.set(0, -0.52, -0.06);
    for (const sx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.58, 0.14), brushedAlu);
      rail.position.set(sx, -0.52, -0.06);
      group.add(rail);
    }
    const stemLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.72, 0.016),
      new THREE.MeshBasicMaterial({ color: 0xf2b705 })
    );
    stemLed.position.set(0, -0.64, 0.044);
    const rearHatch = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.84, 0.02), anodizedInner);
    rearHatch.position.set(0, -0.62, -0.155);

    // Ergonomically angled (-16 deg) multi-tier capacitive touch head
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.56, 0.04);
    headPivot.rotation.x = -0.28;

    const headChassis = new THREE.Mesh(createRoundedPanelGeometry(THREE, 2.02, 1.28, 0.12, 0.05, 0.018), titanium);
    const innerGasket = new THREE.Mesh(createRoundedPanelGeometry(THREE, 1.90, 1.16, 0.024, 0.025, 0.006), anodizedInner);
    innerGasket.position.z = 0.084;

    const dirTex = createKioskDirectoryTexture(THREE);
    const touchScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.80, 1.04),
      new THREE.MeshBasicMaterial({ map: dirTex })
    );
    touchScreen.position.z = 0.104;

    const touchGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.80, 1.04), glass);
    touchGlass.position.z = 0.108;

    // Capacitive #F2B705 status bar + twin speaker grille slats on lower bezel chin
    const chinLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.014, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xf2b705 })
    );
    chinLed.position.set(0, -0.56, 0.104);
    for (const gx of [-0.54, 0.54]) {
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.01), brushedAlu);
      grille.position.set(gx, -0.56, 0.104);
      headPivot.add(grille);
    }

    headPivot.add(headChassis, innerGasket, touchScreen, touchGlass, chinLed);
    group.add(basePlinth, flange, spineCore, stemLed, rearHatch, headPivot);
  } else {
    // 42U Engineered Enterprise Server Rack with perforated panels, 10 detailed units, RJ45 port banks & blinking telemetry LEDs
    const rackW = 1.82;
    const rackH = 2.86;
    const rackD = 1.12;

    const topCap = new THREE.Mesh(createRoundedPanelGeometry(THREE, rackW, rackD, 0.09, 0.03, 0.012), titanium);
    topCap.rotation.x = Math.PI / 2;
    topCap.position.y = rackH / 2 - 0.04;
    const baseCap = new THREE.Mesh(createRoundedPanelGeometry(THREE, rackW, rackD, 0.1, 0.03, 0.012), titanium);
    baseCap.rotation.x = Math.PI / 2;
    baseCap.position.y = -rackH / 2 + 0.04;
    group.add(topCap, baseCap);

    // 4 vertical corner posts + leveling caster mounts
    for (const px of [-rackW / 2 + 0.055, rackW / 2 - 0.055]) {
      for (const pz of [-rackD / 2 + 0.055, rackD / 2 - 0.055]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, rackH - 0.08, 0.09), brushedAlu);
        post.position.set(px, 0, pz);
        const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 10), anodizedInner);
        caster.position.set(px, -rackH / 2 - 0.04, pz);
        group.add(post, caster);
      }
    }

    // Matte recessed side panels & rear perforated core
    for (const sx of [-rackW / 2 + 0.025, rackW / 2 - 0.025]) {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.024, rackH - 0.18, rackD - 0.16), matteSteel);
      sidePanel.position.set(sx, 0, 0);
      group.add(sidePanel);
    }
    const backCore = new THREE.Mesh(new THREE.BoxGeometry(rackW - 0.22, rackH - 0.2, 0.78), anodizedInner);
    backCore.position.set(0, 0, -0.05);
    group.add(backCore);

    // 10 distinct rack bays: switch banks with Ethernet ports, 2U compute blades w/ pull handles, and staggered telemetry LEDs
    for (let u = 0; u < 10; u++) {
      const y = 1.12 - u * 0.245;
      const isSwitch = u === 1 || u === 4;
      const isVent = u === 2 || u === 7;

      const faceplate = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, isVent ? 0.18 : 0.205, 0.07),
        isVent ? anodizedInner : brushedAlu
      );
      faceplate.position.set(0, y, 0.43);
      group.add(faceplate);

      if (isSwitch) {
        // 8 individual recessed RJ45 Ethernet port bays + link status LEDs
        for (let p = 0; p < 8; p++) {
          const px = -0.52 + p * 0.115;
          const port = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.02), anodizedInner);
          port.position.set(px, y - 0.015, 0.47);
          const linkMat = new THREE.MeshBasicMaterial({
            color: p % 3 === 0 ? 0xf2b705 : 0x52b6cc,
            transparent: true,
            opacity: 0.95,
          });
          const linkLed = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.01), linkMat);
          linkLed.position.set(px, y + 0.04, 0.476);
          animatedLeds.push({ mat: linkMat, phase: u * 1.4 + p * 0.85, speed: 2.2 + (p % 3) * 0.9 });
          group.add(port, linkLed);
        }
      } else if (isVent) {
        for (let s = 0; s < 5; s++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.012, 0.02), matteSteel);
          slat.position.set(0, y - 0.05 + s * 0.025, 0.47);
          group.add(slat);
        }
      } else {
        // Compute/storage bezel handles + recessed drive bay lines
        for (const hx of [-0.66, 0.66]) {
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.045), anodizedInner);
          handle.position.set(hx, y, 0.486);
          group.add(handle);
        }
        const bayLine = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.025, 0.015), matteSteel);
        bayLine.position.set(-0.08, y, 0.468);
        group.add(bayLine);
      }

      // Main unit diagnostic telemetry LED
      const ledMat = new THREE.MeshBasicMaterial({
        color: u % 2 === 0 ? 0xf2b705 : 0x5fb3c7,
        transparent: true,
        opacity: 0.95,
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.026, 0.016), ledMat);
      led.position.set(0.66, y, 0.478);
      animatedLeds.push({ mat: ledMat, phase: u * 0.9, speed: 1.6 + (u % 4) * 0.55 });
      group.add(led);
    }
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.1, 2.45),
    new THREE.MeshBasicMaterial({
      map: createRadialShadowTexture(THREE, '10, 13, 18', 0.34),
      transparent: true,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.55;
  group.add(shadow);

  return { group, animatedLeds };
}

export function initShowroom3D({ getAssetUrl }) {
  const stage = document.getElementById('showroom');
  const photoBtn = document.getElementById('photo-view');
  const modelBtn = document.getElementById('model-view');
  const contextImg = document.getElementById('context-image');
  const contextCredit = document.getElementById('context-credit');
  const hint = document.getElementById('stage-hint');
  const stageName = document.getElementById('stage-name');
  const stageType = document.getElementById('stage-type');
  const scene = document.getElementById('scene');
  const glcanvas = document.getElementById('glcanvas');
  const engine = document.getElementById('engine');
  const fallback = document.getElementById('fallback');
  const zoomInBtn = document.getElementById('zoom-in');
  const zoomOutBtn = document.getElementById('zoom-out');
  const resetBtn = document.getElementById('reset');

  if (!stage || !scene || !glcanvas) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeModel = 0;
  let viewMode = 'model';
  let yaw = -0.34;
  let targetYaw = -0.34;
  let pitch = 0.08;
  let targetPitch = 0.08;
  let zoom = 1;
  let targetZoom = 1;
  let dragging = false;
  let userDragged = false;
  let idleTime = 0;
  let lastX = 0;
  let lastY = 0;
  let visible = false;
  let threeRenderer = null;
  let nativeRenderer = null;

  function initNativeFallback() {
    const gl = glcanvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) throw new Error('WebGL unavailable');
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader error');
      return s;
    };
    const vs = `attribute vec3 aP,aN,aC;attribute vec2 aUV;attribute float aK;uniform mat4 mvp,rot;varying vec3 vN,vC;varying vec2 vUV;varying float vK;void main(){vN=mat3(rot)*aN;vC=aC;vUV=aUV;vK=aK;gl_Position=mvp*vec4(aP,1.);}`;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, SHOWROOM_FRAGMENT));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    let count = 0;
    const bufs = {};
    function set(id) {
      const m = buildShowroomMesh(id);
      count = m.kind.length;
      for (const [attr, key, size] of [['aP', 'pos', 3], ['aN', 'norm', 3], ['aC', 'col', 3], ['aUV', 'uv', 2], ['aK', 'kind', 1]]) {
        const b = bufs[attr] || (bufs[attr] = gl.createBuffer());
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m[key]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, attr);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      }
    }
    function draw(yAngle, pAngle, zScale) {
      const w = scene.clientWidth, h = scene.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      glcanvas.width = Math.round(w * dpr); glcanvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, glcanvas.width, glcanvas.height);
      const asp = w / Math.max(1, h);
      const rot = mat4Multiply(mat4RotateX(pAngle * 0.35), mat4RotateY(yAngle));
      const c = Math.cos(0.19), s = Math.sin(0.19);
      const view = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, -8.2 / zScale, 1]);
      const mvp = mat4Multiply(mat4Perspective(asp < 0.8 ? 0.72 : 0.58, asp, 0.1, 50), mat4Multiply(view, rot));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'mvp'), false, mvp);
      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'rot'), false, rot);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    set(0);
    return { set, draw };
  }

  async function initThreeShowroom() {
    try {
      const THREE = await loadThree();
      const canvas = document.createElement('canvas');
      scene.appendChild(canvas);
      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setClearColor(0, 0);

      const world = new THREE.Scene();
      world.environment = createStudioEnvTexture(THREE);
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
      world.add(new THREE.HemisphereLight(0xffffff, 0x455060, 1.35));
      const key = new THREE.DirectionalLight(0xffffff, 1.85);
      key.position.set(3.5, 5.5, 6);
      world.add(key);
      const fill = new THREE.DirectionalLight(0xd9e6f2, 1.15);
      fill.position.set(-4.5, 2.5, 5.5);
      world.add(fill);

      const root = new THREE.Group();
      world.add(root);

      const models = [0, 1, 2].map((id) => {
        const built = buildPbrShowroomModel(THREE, id);
        built.group.visible = id === activeModel;
        root.add(built.group);
        return built;
      });

      function rebuild() {
        models.forEach((m, idx) => {
          m.group.visible = idx === activeModel;
        });
      }

      function updateSize() {
        const w = Math.max(1, scene.clientWidth);
        const h = Math.max(1, scene.clientHeight);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.fov = w / h < 0.8 ? 42 : 34;
        camera.updateProjectionMatrix();
      }
      new ResizeObserver(updateSize).observe(scene);
      updateSize();

      const startTime = performance.now();
      function draw(yAngle, pAngle, zScale) {
        camera.position.set(0, 0.85 + pAngle * 1.4, 8.1 / zScale);
        camera.lookAt(0, 0, 0);
        root.rotation.y = yAngle;
        const activeLeds = models[activeModel]?.animatedLeds || [];
        if (activeLeds.length && !reduced) {
          const t = (performance.now() - startTime) * 0.001;
          for (let i = 0; i < activeLeds.length; i++) {
            const item = activeLeds[i];
            item.mat.opacity = 0.28 + 0.72 * Math.max(0, Math.sin(t * item.speed + item.phase));
          }
        }
        renderer.render(world, camera);
      }

      threeRenderer = { set: rebuild, draw };
      glcanvas.style.display = 'none';
      fallback.style.display = 'none';
      if (engine) engine.textContent = 'Three.js PBR';
      return true;
    } catch {
      return false;
    }
  }

  initThreeShowroom().then((ok) => {
    if (ok) {
      syncLoop();
      return;
    }
    try {
      nativeRenderer = initNativeFallback();
      if (engine) engine.textContent = 'WebGL renderer';
      syncLoop();
    } catch {
      if (engine) engine.textContent = 'Catalogue preview';
      fallback.style.display = 'block';
      fallback.src = getAssetUrl('led8');
      glcanvas.style.display = 'none';
    }
  });

  let rafId = 0;
  let prevMs = performance.now();

  function syncLoop() {
    const active = visible && !document.hidden && !stage.classList.contains('photo-mode');
    if (active && !rafId) {
      prevMs = performance.now();
      rafId = requestAnimationFrame(tick);
    } else if (!active && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function applyViewMode(mode) {
    const info = MODELS[activeModel];
    const effective = info.photo ? mode : 'model';
    const isPhoto = effective === 'photo';
    stage.classList.toggle('photo-mode', isPhoto);
    photoBtn?.setAttribute('aria-pressed', String(isPhoto));
    modelBtn?.setAttribute('aria-pressed', String(!isPhoto));
    if (photoBtn) photoBtn.disabled = !info.photo;
    if (hint) hint.textContent = isPhoto ? 'Application reference' : 'Drag to orbit · Use + / − to zoom';
    syncLoop();
  }

  function selectModel(id) {
    activeModel = id;
    const info = MODELS[id];
    document.querySelectorAll('[data-model]').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.model) === id));
    });
    if (stageName) stageName.textContent = info.name;
    if (stageType) stageType.textContent = info.type;
    if (info.photo && contextImg) {
      contextImg.src = info.photo;
      contextImg.alt = info.alt;
      if (contextCredit) contextCredit.textContent = info.credit || '';
    }
    yaw = -0.34;
    targetYaw = -0.34;
    pitch = 0.08;
    targetPitch = 0.08;
    zoom = 1;
    targetZoom = 1;
    userDragged = false;
    idleTime = 0;
    nativeRenderer?.set(id);
    threeRenderer?.set();
    applyViewMode(viewMode);
  }

  photoBtn?.addEventListener('click', () => { viewMode = 'photo'; applyViewMode('photo'); });
  modelBtn?.addEventListener('click', () => { viewMode = 'model'; applyViewMode('model'); });

  document.querySelectorAll('[data-model]').forEach((btn) => {
    btn.addEventListener('click', () => selectModel(Number(btn.dataset.model)));
  });

  zoomInBtn?.addEventListener('click', () => {
    viewMode = 'model';
    applyViewMode('model');
    targetZoom = Math.min(1.65, targetZoom + 0.18);
  });
  zoomOutBtn?.addEventListener('click', () => {
    viewMode = 'model';
    applyViewMode('model');
    targetZoom = Math.max(0.75, targetZoom - 0.18);
  });
  resetBtn?.addEventListener('click', () => {
    viewMode = 'model';
    applyViewMode('model');
    targetYaw = -0.34;
    targetPitch = 0.08;
    targetZoom = 1;
    userDragged = false;
    idleTime = 0;
  });

  scene.addEventListener('pointerdown', (e) => {
    dragging = true;
    userDragged = true;
    lastX = e.clientX;
    lastY = e.clientY;
    scene.setPointerCapture(e.pointerId);
  });
  scene.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    targetYaw += (e.clientX - lastX) * 0.009;
    targetPitch = Math.max(-0.5, Math.min(0.65, targetPitch + (e.clientY - lastY) * 0.006));
    lastX = e.clientX; lastY = e.clientY;
  });
  scene.addEventListener('pointerup', () => { dragging = false; });
  scene.addEventListener('pointercancel', () => { dragging = false; });

  new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? false;
    syncLoop();
  }, { rootMargin: '120px 0px' }).observe(scene);

  document.addEventListener('visibilitychange', syncLoop);

  function tick(now) {
    rafId = 0;
    if (!visible || document.hidden || stage.classList.contains('photo-mode')) return;
    rafId = requestAnimationFrame(tick);

    const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) * 0.001));
    prevMs = now;

    if (!dragging && !reduced && !userDragged) {
      idleTime += dt;
      targetYaw = -0.34 + Math.sin(idleTime * 0.48) * 0.34;
    }

    const alpha = 1 - Math.exp(-12 * dt);
    yaw = reduced ? targetYaw : yaw + (targetYaw - yaw) * alpha;
    pitch = reduced ? targetPitch : pitch + (targetPitch - pitch) * alpha;
    zoom = reduced ? targetZoom : zoom + (targetZoom - zoom) * alpha;

    const active = threeRenderer || nativeRenderer;
    if (active) active.draw(yaw, pitch, zoom);
  }

  applyViewMode(viewMode);
}
