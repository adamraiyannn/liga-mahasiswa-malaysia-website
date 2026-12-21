import { setupCurrentYear } from './site-document';

setupCurrentYear();
const root = document.documentElement;
const themeButton = document.querySelector<HTMLButtonElement>('#system-theme');
themeButton?.addEventListener('click', () => {
  const light = root.dataset.theme !== 'light';
  root.dataset.theme = light ? 'light' : 'dark';
  themeButton.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', light ? '#ffffff' : '#000000');
});

const burger = document.querySelector<HTMLButtonElement>('#system-burger');
burger?.addEventListener('click', () => {
  const pressed = burger.getAttribute('aria-pressed') !== 'true';
  burger.setAttribute('aria-pressed', String(pressed));
  burger.setAttribute('aria-label', pressed ? 'Preview close icon' : 'Preview menu icon');
  burger.querySelector('path')?.setAttribute('d', pressed ? 'm6 6 12 12M18 6 6 18' : 'M3 6h18M3 12h18M3 18h18');
});

const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.system-index nav a'));
const sections = Array.from(document.querySelectorAll<HTMLElement>('main>section[id]'));
const updateCurrent = (): void => {
  const current = sections.filter(section => section.getBoundingClientRect().top <= 160).at(-1) ?? sections[0];
  links.forEach(link => {
    if (link.hash === `#${current?.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
};
let scheduled = false;
window.addEventListener('scroll', () => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => { updateCurrent(); scheduled = false; });
}, { passive: true });
updateCurrent();
