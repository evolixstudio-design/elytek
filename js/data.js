export const PILLARS = [
  {
    id: 'led',
    href: 'services.html#led',
    title: 'Architectural LED surfaces built for clarity',
    desc: 'Zero-bezel modular video walls, foldable LED posters, and high-brightness commercial displays engineered for continuous operation.',
    filter: 'LED',
    linkText: 'Explore LED systems',
  },
  {
    id: 'kiosks',
    href: 'services.html#kiosks',
    title: 'Interactive kiosks for wayfinding & self-service',
    desc: 'Capacitive horizontal touch tables, floor-standing retail totems, and customized commercial interfaces designed for public traffic.',
    filter: 'Kiosk',
    linkText: 'Browse kiosk systems',
  },
  {
    id: 'it',
    href: 'services.html#it-infrastructure',
    title: 'Digital signage backed by turnkey infrastructure',
    desc: 'From high-impact retail displays to structured LAN/Wi-Fi cabling, server continuity, and annual maintenance contracts.',
    filter: null,
    linkText: 'Explore IT capabilities',
  },
];

export const SERVICE_GROUPS = [
  ['Networks & connectivity', ['Network setup and cabling', 'LAN and Wi-Fi solutions', 'Structured cabling', 'IP PABX systems']],
  ['End-user & server support', ['Laptop, desktop and server support', 'Mac and all-brand screen replacement', 'Chip-level repairs', 'Printer service support']],
  ['Security & access', ['CCTV and access control installation', 'Gate barriers']],
  ['Business continuity', ['Data recovery and backup solutions', 'NAS storage redundancy', 'APC UPS support and installation']],
  ['Office infrastructure', ['Full office IT setup and commissioning', 'Hardware and software procurement']],
  ['Managed IT & hosting', ['IT AMC (Annual Maintenance Contract)', 'Website and email hosting']],
];

export const SECTORS = [
  [
    'Retail & shopping spaces',
    'Digital posters, menu boards, LED signage and interactive wayfinding deployed across flagship stores, malls, and quick-service venues.',
    'assets/sector-retail-02.webp',
    'DEPLOYMENT // Retail architectural totem',
    'Foldable iFlip posters, dual-sided HUSHIDA totems, and high-brightness storefront displays.',
  ],
  [
    'Corporate & meeting rooms',
    'Conference displays, interactive panels, structured wired networks, secure access control and reliable office infrastructure support.',
    'assets/sector-corporate-02.webp',
    'DEPLOYMENT // Executive iConference studio wall',
    'Fine-pitch 108"–216" Micro-LED walls, structured LAN/Wi-Fi, and enterprise server continuity.',
  ],
  [
    'Education & training',
    'Interactive teaching boards, hybrid classroom displays and campus-wide network infrastructure built for daily instruction.',
    'assets/sector-education-02.webp',
    'DEPLOYMENT // Smart seminar & lecture display',
    'Capacitive 4K teaching boards, push-pull blackboard retrofits, and managed campus Wi-Fi.',
  ],
  [
    'Hospitality & public spaces',
    'Outdoor signage, concourse directories, self-service check-in kiosks and commercial digital signage across high-footfall venues.',
    'assets/sector-hospitality-02.webp',
    'DEPLOYMENT // Concierge wayfinding kiosk hall',
    'Horizontal wayfinding touch tables, outdoor IP-rated totems, and gate/access integration.',
  ],
];

export const FEATURED_IDS = ['led4', 'led10', 'h26'];

export function initNavigationAndReveals() {
  const header = document.getElementById('site-header');
  const menu = document.getElementById('menu-toggle');
  const navlinks = document.getElementById('navlinks');

  const syncHeaderScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 36);
  };
  window.addEventListener('scroll', syncHeaderScroll, { passive: true });
  syncHeaderScroll();

  const closeMenu = () => {
    if (!navlinks || !menu) return;
    navlinks.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
  };

  menu?.addEventListener('click', () => {
    const open = navlinks.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });

  navlinks?.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav')) closeMenu();
  });

  const reveals = document.querySelectorAll('[data-reveal]');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    reveals.forEach((el) => obs.observe(el));
  }
}
