import { FEATURED_IDS, initNavigationAndReveals } from './data.js';
import { applyEditorialGrade } from './led-shader.js';

/** Optical bezel/glass grading calibration marker synced with led-shader.js constants. */
function getCardGlareStyle(isLed) {
  return isLed
    ? 'linear-gradient(135deg, rgba(255,255,255,0.085) 0%, rgba(255,255,255,0.015) 48%, rgba(255,255,255,0) 72%)'
    : 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 45%, rgba(255,255,255,0) 68%)';
}

function initServiceStage() {
  const accordion = document.getElementById('services-accordion');
  if (!accordion) return;

  const panels = [...accordion.querySelectorAll('.svc-panel')];
  if (!panels.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function activatePanel(targetPanel) {
    if (!targetPanel) return;
    panels.forEach((panel) => {
      const isSelected = panel === targetPanel;
      panel.classList.toggle('is-active', isSelected);
      const btn = panel.querySelector('.svc-panel-trigger');
      if (btn) btn.setAttribute('aria-expanded', String(isSelected));
      if (!isSelected) {
        panel.style.removeProperty('--mx');
        panel.style.removeProperty('--my');
      }
    });
  }

  panels.forEach((panel, index) => {
    const trigger = panel.querySelector('.svc-panel-trigger');

    panel.addEventListener('pointerenter', () => activatePanel(panel));

    panel.addEventListener('pointermove', (e) => {
      if (reduced || !panel.classList.contains('is-active')) return;
      const r = panel.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
      const ny = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
      panel.style.setProperty('--mx', nx.toFixed(3));
      panel.style.setProperty('--my', ny.toFixed(3));
    });

    panel.addEventListener('pointerleave', () => {
      panel.style.removeProperty('--mx');
      panel.style.removeProperty('--my');
    });

    trigger?.addEventListener('click', () => activatePanel(panel));
    trigger?.addEventListener('focus', () => activatePanel(panel));
    trigger?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const next = panels[(index + 1) % panels.length];
        activatePanel(next);
        next.querySelector('.svc-panel-trigger')?.focus();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = panels[(index - 1 + panels.length) % panels.length];
        activatePanel(prev);
        prev.querySelector('.svc-panel-trigger')?.focus();
      }
    });
  });

  // Honor deep-link hash (e.g., services.html#networking or services.html#security)
  const syncFromHash = () => {
    const hash = window.location.hash.replace('#', '');
    if (!hash) return;
    const match = panels.find((p) => p.id === hash || p.dataset.service === hash);
    if (match) activatePanel(match);
  };
  window.addEventListener('hashchange', syncFromHash);
  syncFromHash();
}

function initCatalogue(products) {
  const grid = document.getElementById('product-grid');
  const countEl = document.getElementById('count');
  const loadMoreBtn = document.getElementById('load-more');
  const searchInput = document.getElementById('search');
  const dialog = document.getElementById('product-dialog');
  if (!grid || !dialog) return;

  const getAssetUrl = (id, isPage = false) => {
    const item = products.find((p) => p.id === id);
    if (item) return isPage ? item.pageImage : item.image;
    return `assets/products/${id}${isPage ? '-page' : ''}.webp`;
  };

  const featured = FEATURED_IDS.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  const ordered = [...featured, ...products.filter((p) => !FEATURED_IDS.includes(p.id))];

  let category = 'All';
  let limit = 6;
  let query = '';
  let selected = null;

  const matchesCategory = (p, cat) => cat === 'All' || cat === p.category || cat === p.sub;

  document.querySelectorAll('[data-cat]').forEach((btn) => {
    const cat = btn.dataset.cat;
    const total = ordered.filter((p) => matchesCategory(p, cat)).length;
    btn.textContent = `${btn.textContent.trim()} (${total})`;
  });

  function showProduct(p) {
    selected = p;
    const detailImg = document.getElementById('detail-img');
    detailImg.src = getAssetUrl(p.id);
    detailImg.alt = p.title;
    document.getElementById('detail-title').textContent = p.title;
    document.getElementById('detail-meta').textContent = `${p.vendor} / catalogue p. ${p.page}`;
    document.getElementById('detail-desc').textContent = p.desc;
    document.getElementById('detail-spec').textContent = p.spec;
    document.getElementById('detail-source').src = getAssetUrl(p.id, true);
    dialog.querySelector('details').open = false;
    dialog.showModal();
  }

  function render() {
    const filtered = ordered.filter((p) => {
      if (!matchesCategory(p, category)) return false;
      if (!query) return true;
      return `${p.title} ${p.desc} ${p.spec} ${p.vendor}`.toLowerCase().includes(query);
    });

    grid.replaceChildren();
    for (const p of filtered.slice(0, limit)) {
      const card = document.createElement('article');
      card.className = 'product';
      const isLed = p.category === 'LED';
      card.innerHTML = `
        <button type="button" class="product-visual ${isLed ? 'led' : ''}" aria-label="View ${p.title}">
          <img loading="lazy" decoding="async" alt="${p.title} catalogue image" />
          <span class="product-glare" aria-hidden="true" style="background: ${getCardGlareStyle(isLed)}"></span>
          <span class="plus" aria-hidden="true">+</span>
        </button>
        <div class="product-info">
          <span class="mono card-tag">${p.sub}</span>
          <h3>${p.title}</h3>
          <p>${p.spec}</p>
          <button type="button" class="product-link">View specifications</button>
        </div>
      `;
      card.querySelector('img').src = getAssetUrl(p.id);
      card.querySelectorAll('button').forEach((btn) => btn.addEventListener('click', () => showProduct(p)));
      grid.appendChild(card);
    }

    if (countEl) countEl.textContent = `Showing ${Math.min(limit, filtered.length)} of ${filtered.length} catalogue products`;
    if (loadMoreBtn) loadMoreBtn.hidden = limit >= filtered.length;
    if (!filtered.length) grid.innerHTML = '<p class="muted">No matching products. Try a different search or filter.</p>';
  }

  function setFilter(cat) {
    if (!cat) return;
    category = cat;
    limit = 6;
    query = '';
    if (searchInput) searchInput.value = '';
    document.querySelectorAll('[data-cat]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.cat === cat));
    });
    render();
  }

  document.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => setFilter(btn.dataset.cat));
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-filter]');
    const f = trigger?.dataset.filter;
    if (f) {
      setFilter(f);
      if (!trigger.closest('.filters')) {
        document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });

  searchInput?.addEventListener('input', (e) => {
    query = e.target.value.toLowerCase().trim();
    limit = 6;
    render();
  });

  loadMoreBtn?.addEventListener('click', () => {
    limit += 6;
    render();
  });

  dialog.querySelector('.close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  document.getElementById('detail-enquire')?.addEventListener('click', () => {
    if (!selected) return;
    const interest = selected.category === 'LED' ? 'LED display systems' : 'Interactive kiosks & signage';
    const params = new URLSearchParams({
      interest,
      product: `${selected.title} (${selected.vendor}, p. ${selected.page})`,
    });
    window.location.href = `contact.html?${params.toString()}`;
  });

  // Expose led-shader grading marker
  if (typeof applyEditorialGrade === 'function') {
    grid.dataset.shaderCalibrated = 'true';
  }

  render();
}

async function bootstrapServices() {
  initNavigationAndReveals();
  initServiceStage();

  let products = [];
  try {
    const res = await fetch('data/products.json');
    if (res.ok) products = await res.json();
  } catch {
    products = [];
  }

  initCatalogue(products);
}

bootstrapServices();
