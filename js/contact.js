import { initNavigationAndReveals } from './data.js';
import { initContactParticleText } from './particle-text.js';

function initContactForm() {
  const form = document.getElementById('quote-form');
  const status = document.getElementById('form-status');
  const copyBtn = document.getElementById('copy-brief');
  const interestEl = document.getElementById('interest');
  const detailsEl = document.getElementById('details');
  if (!form) return;

  const params = new URLSearchParams(window.location.search);
  const interest = params.get('interest');
  const product = params.get('product');
  const sector = params.get('sector');

  if (interest && interestEl) {
    const opt = [...interestEl.options].find((o) => o.value === interest);
    if (opt) interestEl.value = opt.value;
  }
  if (product && detailsEl && !detailsEl.value) {
    detailsEl.value = `Interested in ${product}.\nPlease advise suitable configurations, availability and quotation.`;
  } else if (sector && detailsEl && !detailsEl.value) {
    detailsEl.value = `Project deployment enquiry for ${sector} environment:\n`;
  }

  // Deep-links from Services or Our Work scroll directly down to the pre-filled form
  if ((interest || product || sector) && !window.location.hash) {
    requestAnimationFrame(() => {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const buildBrief = () => {
    const data = new FormData(form);
    return (
      'PROJECT ENQUIRY — ELYTEK TECHNOLOGY\n\n' +
      [...data].map(([k, v]) => `${k}: ${v || '—'}`).join('\n\n')
    );
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = URL.createObjectURL(new Blob([buildBrief()], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ELYTEK-project-enquiry.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (status) status.textContent = 'Your enquiry brief was prepared for download. No message was sent.';
  });

  copyBtn?.addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(buildBrief());
      if (status) status.textContent = 'Enquiry brief copied to clipboard.';
    } catch {
      if (status) status.textContent = 'Clipboard unavailable — use Download enquiry brief instead.';
    }
  });
}

function bootstrapContact() {
  initNavigationAndReveals();
  initContactParticleText();
  initContactForm();
}

bootstrapContact();
