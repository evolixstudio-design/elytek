import { initNavigationAndReveals } from './data.js';
import { initSpiralGallery } from './spiral-gallery.js';

function initImageLightbox() {
  const dialog = document.getElementById('work-lightbox');
  const img = document.getElementById('work-lightbox-img');
  if (!dialog || !img) return;

  function openLightbox(src, alt) {
    if (!src) return;
    img.src = src;
    img.alt = alt || '';
    if (!dialog.open) dialog.showModal();
  }

  document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const childImg = trigger.querySelector('img');
      openLightbox(trigger.dataset.lightbox, childImg?.alt || '');
    });
  });

  document.addEventListener('elytek:open-image-lightbox', (e) => {
    openLightbox(e.detail?.src, e.detail?.alt);
  });

  dialog.querySelector('.lightbox-close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target === img) dialog.close();
  });
}

function bootstrapOurWork() {
  initNavigationAndReveals();
  initImageLightbox();
  initSpiralGallery();
}

bootstrapOurWork();
