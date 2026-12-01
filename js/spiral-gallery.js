import {
  applyEditorialGrade,
  drawCroppedCover,
  loadThree,
} from './led-shader.js';

/**
 * Curated real-world deployment & architectural installation photography.
 * Every plate maps to an actual deployed system in data/products.json (zero generic brochure badges).
 */
const SPIRAL_INSTALLATIONS = [
  { url: 'assets/hero-atrium-wall.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'led8', type: 'Indoor Fine-Pitch LED', venue: 'Commercial Tower Atrium', summary: 'Seamless P0.9 frameless Micro-LED architectural feature wall built for high-daylight lobbies.' },
  { url: 'assets/work-airport-wayfinding.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'h17', type: 'Wayfinding & Flight Wall', venue: 'International Terminal Concourse', summary: 'Overhead seamless LED departure ribbon paired with capacitive multi-user touch wayfinding desks.' },
  { url: 'assets/work-auditorium-stage.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'led14', type: 'Panoramic Auditorium LED', venue: 'Keynote & Townhall Stage', summary: 'Sweeping wide-format curved Micro-LED presentation canvas integrated into acoustic timber walls.' },
  { url: 'assets/work-gallery-transparent.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'h23', type: 'Transparent OLED Totems', venue: 'Cultural Exhibition Pavilion', summary: 'Frameless double-glass transparent digital monoliths floating inside sunlit architectural colonnades.' },
  { url: 'assets/work-control-center.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'led10', type: 'Enterprise Command Wall', venue: 'Network & AV Operations Suite', summary: 'Continuous curved P1.2 telemetry monitoring wall paired with multi-operator control consoles.' },
  { url: 'assets/sector-corporate-02.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'led10', type: 'All-In-One Conference LED', venue: 'Executive Briefing Suite', summary: '162-inch calibrated boardroom Micro-LED suite with zero bezel seams and unified bar acoustics.' },
  { url: 'assets/sector-hospitality-02.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'h17', type: 'Concierge Touch Kiosk', venue: 'Travertine Hotel Concourse', summary: 'Angled capacitive directory table engineered for 24/7 hospitality and transit guidance.' },
  { url: 'assets/sector-retail-02.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'h29', type: 'High-Brightness Retail Totem', venue: 'Flagship Boutique Floor', summary: 'Ultra-narrow architectural digital signage tower calibrated for sunlit flagship storefronts.' },
  { url: 'assets/hero-boardroom-led.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'led14', type: 'Motorized Presentation LED', venue: 'Glass Corner Boardroom', summary: 'Wide-format collapsible LED conference display delivering uniform luminance in glass rooms.' },
  { url: 'assets/sector-education-02.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'h14', type: 'Interactive Smart Blackboard', venue: 'University Seminar Hall', summary: '4K zero-gap interactive teaching panel integrated seamlessly with dual sliding writable wings.' },
  { url: 'assets/solutions-led.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'led12', type: 'Recessed Micro-LED Canvas', venue: 'Corporate Gallery Reception', summary: 'Flush wall-recessed fine-pitch LED canvas calibrated for architectural entryways.' },
  { url: 'assets/service-networking.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: null, type: 'Structured Cabling & Core', venue: 'Enterprise MDF Core Room', summary: 'Dressed Cat6A patch frames, fiber uplinks, and redundant core switching architecture.' },
  { url: 'assets/service-continuity.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: null, type: 'Server & UPS Continuity', venue: '42U Business Continuity Vault', summary: 'Rackmount compute nodes, NAS storage redundancy, and online double-conversion UPS protection.' },
  { url: 'assets/service-security.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: null, type: 'Security & Access Control', venue: 'Corporate Tower Turnstiles', summary: 'Brushed-aluminum RFID speed gates synchronized with ceiling IP surveillance and access logs.' },
  { url: 'assets/service-managed-it.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: null, type: 'Managed IT Deployment', venue: 'Multi-Seat Operations Floor', summary: 'Turnkey workstation commissioning, endpoint management, and monitored office infrastructure.' },
  { url: 'assets/hero-iflip.webp', crop: [0.02, 0.02, 0.96, 0.96], productId: 'led6', type: 'Foldable LED Posters', venue: 'Retail & Event Promenade', summary: 'Plug-and-play wheeled foldable Micro-LED posters deployable solo or daisy-chained seamlessly.' },
  { url: 'assets/products/h16.webp', crop: [0.06, 0.05, 0.88, 0.90], productId: 'h16', type: 'Dual-Sided Directory Totem', venue: 'Shopping Mall Promenade', summary: 'Back-to-back commercial LCD totems engineered for high-footfall retail concourses.' },
  { url: 'assets/products/h26.webp', crop: [0.06, 0.05, 0.88, 0.90], productId: 'h26', type: 'Self-Ordering Kiosk', venue: 'Quick-Service Ordering Lounge', summary: 'Counter and pedestrian capacitive terminals with thermal receipt and NFC integration.' },
  { url: 'assets/products/h18.webp', crop: [0.06, 0.05, 0.88, 0.90], productId: 'h18', type: 'Stretched Shelf LCD', venue: 'Retail Grocery Aisle', summary: 'Ultra-wide stretched bar displays synchronizing dynamic shelf pricing and promotions.' },
  { url: 'assets/products/h19.webp', crop: [0.06, 0.05, 0.88, 0.90], productId: 'h19', type: 'IP65 Outdoor DOOH Totem', venue: 'Outdoor Mixed-Use Plaza', summary: 'Sunlight-readable weatherproof outdoor digital signage with automated thermal cooling.' },
  { url: 'assets/products/h20.webp', crop: [0.06, 0.05, 0.88, 0.90], productId: 'h20', type: 'Synchronized Menu Array', venue: 'Food Court Service Line', summary: 'Zero-drift ceiling-suspended multi-screen digital menu boards for hospitality counters.' },
  { url: 'assets/products/h12.webp', crop: [0.07, 0.05, 0.86, 0.88], productId: 'h12', type: 'Interactive 4K Collaboration', venue: 'Executive Project Room', summary: 'Wireless multi-device casting and capacitive annotation display for agile teams.' },
  { url: 'assets/products/led10.webp', crop: [0.04, 0.04, 0.92, 0.92], productId: 'led10', type: 'All-In-One LED Display', venue: 'Regional HQ Conference Room', summary: 'Pre-calibrated large-format LED display bundled with single-cable video processing.' },
  { url: 'assets/products/led18.webp', crop: [0.05, 0.05, 0.90, 0.88], productId: 'led18', type: 'Curved Modular LED Wall', venue: 'Hospitality Auditorium Stage', summary: 'Flexible die-cast aluminum cabinets forming smooth concave and convex visual wraps.' },
];

/** Exact cubic-bezier(0.2, 0.8, 0.2, 1) ease-out approximation over 480ms. */
function easeCssOut(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3.2);
}

function buildInstallationCardTexture(THREE, item) {
  const w = 440;
  const h = 300;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Subtle page-matched neutral fill only while async WebP image decodes
  ctx.fillStyle = '#f6f7f9';
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  tex.userData.loadImage = () => {
    if (tex.userData.loaded) return;
    tex.userData.loaded = true;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      drawCroppedCover(ctx, img, item.crop, w, h);
      applyEditorialGrade(ctx, w, h);
      tex.needsUpdate = true;
    };
    img.src = item.url;
  };
  return tex;
}

/**
 * Interactive Backgroundless 3D Installation Spiral Gallery (our-work.html)
 * Sits directly on the Our Work page surface with zero background container box, glow halo, or vignette.
 */
export async function initSpiralGallery({ products = [], onInspectProduct } = {}) {
  const showcase = document.getElementById('spiral-showcase');
  const stage = document.getElementById('spiral-stage');
  const canvas = document.getElementById('spiral-canvas');
  const reducedGrid = document.getElementById('spiral-reduced-grid');
  const focusCard = document.getElementById('spiral-focus-card');
  const focusTag = document.getElementById('spiral-focus-tag');
  const focusTitle = document.getElementById('spiral-focus-title');
  const focusSpec = document.getElementById('spiral-focus-spec');
  const inspectBtn = document.getElementById('spiral-inspect-btn');
  const closeBtn = document.getElementById('spiral-close-btn');
  const hud = document.getElementById('spiral-hud');
  const a11yRail = document.getElementById('spiral-a11y-rail');
  if (!showcase || !stage || !canvas) return;

  const findProduct = (id) => products.find((p) => p.id === id) || null;
  const enriched = SPIRAL_INSTALLATIONS.map((item) => ({
    ...item,
    product: findProduct(item.productId),
  }));

  // Repeat 24 unique deployed installation photographs 3x -> 72 plates along vertical helix
  const ribbonItems = [];
  for (let i = 0; i < 72; i++) {
    ribbonItems.push(enriched[i % enriched.length]);
  }
  const milestones = enriched.slice(0, 12).map((item, cardIdx) => ({ cardIdx, item }));

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const defaultHud = 'DRAG TO ORBIT · HOVER TO PREVIEW · CLICK TO INSPECT';
  let inspectedIdx = -1;

  function openFocusOverlay(idx) {
    const entry = ribbonItems[idx];
    if (!entry) return;
    inspectedIdx = idx;
    stage.classList.add('is-inspecting');
    if (focusCard) {
      if (focusTag) {
        focusTag.textContent = (entry.type || 'Deployed System').toUpperCase();
      }
      if (focusTitle) focusTitle.textContent = entry.venue;
      if (focusSpec) focusSpec.textContent = entry.summary;
      focusCard.hidden = false;
      if (inspectBtn) {
        inspectBtn.hidden = !entry.product || !onInspectProduct;
        inspectBtn.onclick = () => entry.product && onInspectProduct?.(entry.product);
      }
    }
  }

  function closeFocusOverlay() {
    if (inspectedIdx < 0) return;
    inspectedIdx = -1;
    stage.classList.remove('is-inspecting');
    if (focusCard) focusCard.hidden = true;
  }

  // Static reduced-motion / WebGL-fallback installation grid (image-only, zero text chrome)
  if (reducedGrid) {
    reducedGrid.innerHTML = '';
    enriched.slice(0, 12).forEach((entry, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spiral-grid-card spiral-grid-image-only';
      btn.setAttribute('aria-label', entry.venue);
      btn.innerHTML = `<img loading="lazy" alt="${entry.venue}" src="${entry.url}" />`;
      btn.addEventListener('click', () => {
        if (focusCard) openFocusOverlay(idx);
        else document.dispatchEvent(new CustomEvent('elytek:open-image-lightbox', { detail: { src: entry.url, alt: entry.venue } }));
      });
      reducedGrid.appendChild(btn);
    });
  }

  closeBtn?.addEventListener('click', () => {
    window.dispatchEvent(new CustomEvent('elytek:spiral-close'));
  });

  if (reduced) {
    stage.classList.add('is-reduced');
    window.addEventListener('elytek:spiral-close', closeFocusOverlay);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && inspectedIdx >= 0) closeFocusOverlay();
    });
    return;
  }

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

    const world = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 60);
    camera.position.set(0, 0, 13.6);
    camera.lookAt(0, 0, 0);

    const spiralGroup = new THREE.Group();
    world.add(spiralGroup);

    const textureCache = new Map();
    const getCardTex = (entry) => {
      if (!textureCache.has(entry.url)) {
        textureCache.set(entry.url, buildInstallationCardTexture(THREE, entry));
      }
      return textureCache.get(entry.url);
    };

    const totalCards = ribbonItems.length;
    const totalTurns = 2.45;
    const totalAngle = Math.PI * 2 * totalTurns;
    const totalHeight = 13.0;
    const radiusX = 5.05;
    const radiusZ = 3.2;

    const cardW = 1.54;
    const cardH = 1.05;
    const cardGeo = new THREE.PlaneGeometry(cardW, cardH);
    const barGeo = new THREE.PlaneGeometry(cardW, 0.04);

    const cards = [];
    const pickTargets = [];

    for (let i = 0; i < totalCards; i++) {
      const entry = ribbonItems[i];
      const frac = i / (totalCards - 1);
      const theta = frac * totalAngle;
      const y = (frac - 0.5) * totalHeight;

      const x = Math.cos(theta) * radiusX;
      const z = Math.sin(theta) * radiusZ;

      const holder = new THREE.Group();
      holder.position.set(x, y, z);
      holder.rotation.y = -theta;

      const meshGroup = new THREE.Group();
      const tex = getCardTex(entry);

      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: false,
        opacity: 1,
        depthWrite: true,
        side: THREE.FrontSide,
      });

      const front = new THREE.Mesh(cardGeo, mat);
      front.position.z = 0.004;
      front.userData.spiralIndex = i;

      const back = new THREE.Mesh(cardGeo, mat);
      back.position.z = -0.004;
      back.rotation.y = Math.PI;
      back.userData.spiralIndex = i;

      const accentMat = new THREE.MeshBasicMaterial({
        color: 0xf2b705,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const accentBar = new THREE.Mesh(barGeo, accentMat);
      accentBar.position.set(0, -cardH * 0.5 - 0.025, 0);

      meshGroup.add(front, back, accentBar);
      holder.add(meshGroup);
      spiralGroup.add(holder);

      pickTargets.push(front, back);
      cards.push({
        index: i,
        theta,
        entry,
        tex,
        holder,
        meshGroup,
        mat,
        accentMat,
        homeX: x,
        homeY: y,
        homeZ: z,
        hoverMix: 0,
      });
    }

    if (a11yRail && milestones.length) {
      a11yRail.innerHTML = '';
      milestones.forEach((m, mi) => {
        const opt = document.createElement('button');
        opt.type = 'button';
        opt.setAttribute('role', 'option');
        opt.setAttribute('aria-selected', String(mi === 0));
        opt.setAttribute('aria-label', `Inspect installation: ${m.item.venue}`);
        opt.textContent = String(mi + 1).padStart(2, '0');
        opt.tabIndex = mi === 0 ? 0 : -1;
        opt.addEventListener('focus', () => focusMilestone(mi));
        opt.addEventListener('click', () => {
          focusMilestone(mi);
          toggleSelectCard(m.cardIdx);
        });
        opt.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            const next = (mi + 1) % milestones.length;
            focusMilestone(next);
            a11yRail.children[next]?.focus();
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            const prev = (mi - 1 + milestones.length) % milestones.length;
            focusMilestone(prev);
            a11yRail.children[prev]?.focus();
          } else if (e.key === 'Escape' && inspectedIdx >= 0) {
            e.preventDefault();
            toggleSelectCard(-1);
          }
        });
        a11yRail.appendChild(opt);
      });
    }

    let rotationY = 0.25;
    let targetRotationY = null;
    let ptrNdcX = 0;
    let ptrNdcY = 0;
    let smoothTiltX = 0;
    let hoveringCanvas = false;
    let hoveredIdx = -1;
    let railFocused = false;
    let dragging = false;
    let dragStartX = 0;
    let dragStartRot = 0;
    let didDrag = false;
    let visible = false;
    let rafId = 0;
    let prevMs = performance.now();

    function focusMilestone(mi) {
      const m = milestones[mi];
      if (!m) return;
      const c = cards[m.cardIdx];
      if (inspectedIdx < 0) targetRotationY = c.theta - Math.PI;
      if (a11yRail) {
        [...a11yRail.children].forEach((el, idx) => {
          el.setAttribute('aria-selected', String(idx === mi));
          el.tabIndex = idx === mi ? 0 : -1;
        });
      }
      if (hud) hud.textContent = `DEPLOYED · ${m.item.venue.toUpperCase()}`;
    }

    let animCard = null;
    let animDir = 0;
    let animStartMs = 0;
    const animDuration = 480;
    const startWorldPos = new THREE.Vector3();
    const startWorldQuat = new THREE.Quaternion();
    const startWorldScale = new THREE.Vector3();
    const targetWorldPos = new THREE.Vector3();
    const targetWorldQuat = new THREE.Quaternion();
    const targetWorldScale = new THREE.Vector3();
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3();

    function getInspectTransform() {
      const compact = canvas.clientWidth < 760;
      const offsetX = focusCard ? (compact ? 0 : -1.55) : 0;
      const offsetY = focusCard ? (compact ? 1.15 : 0.12) : 0;
      targetWorldPos.set(offsetX, offsetY, compact ? 7.5 : 8.2);
      const s = focusCard ? (compact ? 1.92 : 2.32) : (compact ? 2.15 : 2.65);
      targetWorldScale.set(s, s, s);
    }

    function restoreAnimCardToHolder(c) {
      if (!c) return;
      world.remove(c.meshGroup);
      c.holder.add(c.meshGroup);
      c.meshGroup.position.set(0, 0, 0);
      c.meshGroup.quaternion.identity();
      c.meshGroup.scale.set(1, 1, 1);
      c.hoverMix = 0;
    }

    function toggleSelectCard(idx) {
      if (idx < 0 || idx === inspectedIdx) {
        if (!animCard) return;
        animDir = -1;
        animStartMs = performance.now();
        closeFocusOverlay();
        return;
      }
      if (animCard && animCard.index !== idx) {
        restoreAnimCardToHolder(animCard);
      }
      const c = cards[idx];
      c.tex.userData.loadImage?.();
      c.meshGroup.updateWorldMatrix(true, false);
      c.meshGroup.matrixWorld.decompose(startWorldPos, startWorldQuat, startWorldScale);

      c.holder.remove(c.meshGroup);
      world.add(c.meshGroup);
      c.meshGroup.position.copy(startWorldPos);
      c.meshGroup.quaternion.copy(startWorldQuat);
      c.meshGroup.scale.copy(startWorldScale);

      cards.forEach((card) => {
        if (card !== c) {
          card.mat.transparent = true;
          card.mat.depthWrite = false;
        }
      });

      getInspectTransform();
      animCard = c;
      animDir = 1;
      animStartMs = performance.now();
      openFocusOverlay(idx);
    }

    window.addEventListener('elytek:spiral-close', () => toggleSelectCard(-1));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && inspectedIdx >= 0) toggleSelectCard(-1);
    });

    const raycaster = new THREE.Raycaster();
    const ptrVec = new THREE.Vector2();

    function updateSize() {
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < 640 ? 52 : 44;
      camera.updateProjectionMatrix();
      getInspectTransform();
    }
    new ResizeObserver(updateSize).observe(canvas);
    updateSize();

    stage.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      ptrNdcX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ptrNdcY = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);

      if (dragging && inspectedIdx < 0) {
        const dx = e.clientX - dragStartX;
        if (Math.abs(dx) > 4) didDrag = true;
        rotationY = dragStartRot + dx * 0.0055;
        targetRotationY = null;
        return;
      }

      if (inspectedIdx >= 0) {
        hoveredIdx = -1;
        canvas.style.cursor = 'pointer';
        return;
      }

      ptrVec.set(ptrNdcX, ptrNdcY);
      raycaster.setFromCamera(ptrVec, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length) {
        const nextHover = hits[0].object.userData.spiralIndex;
        if (nextHover !== hoveredIdx) {
          hoveredIdx = nextHover;
          const he = cards[hoveredIdx]?.entry;
          if (hud && he) hud.textContent = `${he.venue.toUpperCase()} — CLICK TO INSPECT`;
        }
        canvas.style.cursor = 'pointer';
      } else {
        if (hoveredIdx !== -1) {
          hoveredIdx = -1;
          if (hud) hud.textContent = defaultHud;
        }
        canvas.style.cursor = dragging ? 'grabbing' : 'grab';
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || inspectedIdx >= 0) return;
      dragging = true;
      didDrag = false;
      dragStartX = e.clientX;
      dragStartRot = rotationY;
      canvas.style.cursor = 'grabbing';
    });

    window.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = hoveredIdx >= 0 ? 'pointer' : 'grab';
    });

    stage.addEventListener('pointerenter', () => { hoveringCanvas = true; });
    stage.addEventListener('pointerleave', () => {
      hoveringCanvas = false;
      hoveredIdx = -1;
      ptrNdcX = 0;
      ptrNdcY = 0;
      if (hud) hud.textContent = defaultHud;
    });

    a11yRail?.addEventListener('focusin', () => { railFocused = true; });
    a11yRail?.addEventListener('focusout', () => { railFocused = false; });

    canvas.addEventListener('click', (e) => {
      if (didDrag) {
        didDrag = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      ptrVec.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ptrVec.y = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      raycaster.setFromCamera(ptrVec, camera);

      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length) {
        toggleSelectCard(hits[0].object.userData.spiralIndex);
      } else if (inspectedIdx >= 0) {
        toggleSelectCard(-1);
      }
    });

    let texturesRequested = false;
    new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible && !texturesRequested) {
        texturesRequested = true;
        let delayIdx = 0;
        textureCache.forEach((tex) => {
          setTimeout(() => tex.userData.loadImage?.(), (delayIdx++) * 16);
        });
      }
      if (visible && !rafId) {
        prevMs = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (!visible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }, { rootMargin: '240px 0px' }).observe(canvas);

    function tick(now) {
      rafId = 0;
      if (!visible || document.hidden) return;
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) * 0.001));
      prevMs = now;

      if (inspectedIdx < 0 && !dragging && !railFocused && hoveredIdx < 0) {
        if (targetRotationY !== null) {
          const a = 1 - Math.exp(-7 * dt);
          rotationY += (targetRotationY - rotationY) * a;
          if (Math.abs(targetRotationY - rotationY) < 0.005) targetRotationY = null;
        } else {
          const speed = hoveringCanvas ? 0.055 : 0.14;
          rotationY += (speed + ptrNdcX * 0.12) * dt;
        }
      } else if (targetRotationY !== null && inspectedIdx < 0 && !dragging) {
        const a = 1 - Math.exp(-7 * dt);
        rotationY += (targetRotationY - rotationY) * a;
        if (Math.abs(targetRotationY - rotationY) < 0.005) targetRotationY = null;
      }

      const targetTilt = hoveringCanvas && inspectedIdx < 0 ? ptrNdcY * 0.08 : 0;
      smoothTiltX += (targetTilt - smoothTiltX) * (1 - Math.exp(-5 * dt));

      spiralGroup.rotation.y = rotationY;
      spiralGroup.rotation.x = smoothTiltX;
      spiralGroup.updateWorldMatrix(true, false);

      const animRawT = animCard ? Math.min(1, (now - animStartMs) / animDuration) : 0;
      const animK = animCard ? (animDir > 0 ? easeCssOut(animRawT) : 1 - easeCssOut(animRawT)) : 0;

      const hoverAlpha = 1 - Math.exp(-12 * dt);
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const targetH = i === hoveredIdx && inspectedIdx < 0 ? 1 : 0;
        c.hoverMix += (targetH - c.hoverMix) * hoverAlpha;

        if (c !== animCard) {
          const splitPush = animK * (c.homeY >= (animCard ? animCard.homeY : 0) ? 1.55 : -1.55);
          const radialSpread = 1 + animK * 0.24;
          const hoverOut = 1 + c.hoverMix * 0.08;
          c.holder.position.set(
            c.homeX * radialSpread * hoverOut,
            c.homeY + splitPush,
            c.homeZ * radialSpread * hoverOut
          );
          const hScale = 1 + c.hoverMix * 0.26;
          c.meshGroup.scale.set(hScale, hScale, hScale);
          c.meshGroup.position.set(0, 0, 0);
          c.accentMat.opacity = c.hoverMix;
          c.mat.opacity = 1 - animK * 0.86;
        } else {
          c.mat.opacity = 1;
          c.accentMat.opacity = 0;
        }
      }

      if (animCard) {
        if (animDir < 0) {
          animCard.holder.updateWorldMatrix(true, false);
          animCard.holder.matrixWorld.decompose(startWorldPos, startWorldQuat, startWorldScale);
        }

        tmpPos.lerpVectors(startWorldPos, targetWorldPos, animK);
        tmpQuat.slerpQuaternions(startWorldQuat, targetWorldQuat, animK);
        tmpScale.lerpVectors(startWorldScale, targetWorldScale, animK);
        animCard.meshGroup.position.copy(tmpPos);
        animCard.meshGroup.quaternion.copy(tmpQuat);
        animCard.meshGroup.scale.copy(tmpScale);

        if (animDir < 0 && animRawT >= 1) {
          restoreAnimCardToHolder(animCard);
          cards.forEach((card) => {
            card.mat.transparent = false;
            card.mat.depthWrite = true;
            card.mat.opacity = 1;
            card.holder.position.set(card.homeX, card.homeY, card.homeZ);
          });
          animCard = null;
        }
      }

      renderer.render(world, camera);
    }
  } catch {
    stage.classList.add('is-reduced');
  }
}
