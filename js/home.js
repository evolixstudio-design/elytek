import { PILLARS, initNavigationAndReveals } from './data.js';
import { initHero3D } from './hero-3d.js';
import { initLiveArchitectureBus, initOpticalPitchLab } from './home-live.js';

async function bootstrapHome() {
  initNavigationAndReveals();

  const pillarGrid = document.getElementById('home-pillars-grid');
  if (pillarGrid) {
    pillarGrid.innerHTML = PILLARS.map(
      (p, i) => `
      <article class="service-pillar-card">
        <div class="pillar-card-top">
          <span class="mono">0${i + 1} // PILLAR</span>
          <span class="mono muted">${i === 0 ? 'LED WALLS' : i === 1 ? 'KIOSKS' : 'IT BACKBONE'}</span>
        </div>
        <h3>${p.title}</h3>
        <p>${p.desc}</p>
        <a class="text-link" href="${p.href}">${p.linkText}</a>
      </article>
    `
    ).join('');
  }

  const reelButtons = document.querySelectorAll('[data-reel]');
  const slideCounter = document.getElementById('hero-slide-counter');
  const syncReelUI = (idx) => {
    reelButtons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.reel) === idx)));
    if (slideCounter) {
      const total = String(reelButtons.length || 4).padStart(2, '0');
      slideCounter.textContent = `${String(idx + 1).padStart(2, '0')} / ${total}`;
    }
  };

  syncReelUI(0);
  const heroCtrl = await initHero3D({ onSlideChange: syncReelUI });
  reelButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.reel);
      heroCtrl.setReel(idx);
      syncReelUI(idx);
    });
  });

  await initOpticalPitchLab();
  initLiveArchitectureBus();
}

bootstrapHome();
