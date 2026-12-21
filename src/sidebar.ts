const sidebarIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
const closeIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';

export function setupSidebar(): void {
  const menu = document.querySelector<HTMLDialogElement>('#site-menu');
  const toggle = document.querySelector<HTMLButtonElement>('#menu-toggle');
  const closeButton = document.querySelector<HTMLButtonElement>('#menu-close');
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!menu || !toggle || !closeButton || !header) return;
  header.prepend(toggle);
  toggle.innerHTML = sidebarIcon;
  toggle.className = 'menu-toggle control-icon';
  toggle.setAttribute('aria-label', 'Buka navigasi');
  closeButton.innerHTML = closeIcon;
  closeButton.className = 'control-icon sidebar-close';
  closeButton.setAttribute('aria-label', 'Tutup navigasi');
  menu.classList.add('navigation-sidebar');
  const currentPath = location.pathname.replace(/\/+$/, '') || '/';
  menu.querySelectorAll<HTMLAnchorElement>('nav a[href]').forEach(link => {
    const linkPath = new URL(link.href, location.href).pathname.replace(/\/+$/, '') || '/';
    if (linkPath === currentPath) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let motion: Animation | undefined;
  let closing = false;
  let motionVersion = 0;
  const close = (immediate = false): void => {
    if (!menu.open || (closing && !immediate)) return;
    const version = ++motionVersion;
    closing = true;
    motion?.cancel();
    const finish = (): void => { if (version !== motionVersion) return; menu.close(); closing = false; };
    if (immediate || reduced.matches) { finish(); return; }
    motion = menu.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], { duration: 200, easing: 'ease-in' });
    void motion.finished.then(finish, finish);
  };
  toggle.addEventListener('click', () => {
    if (menu.open) { close(); return; }
    ++motionVersion;
    motion?.cancel();
    closing = false;
    menu.showModal();
    toggle.setAttribute('aria-expanded', 'true');
    if (!reduced.matches) motion = menu.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
  closeButton.addEventListener('click', () => close());
  menu.addEventListener('cancel', event => { event.preventDefault(); close(); });
  menu.addEventListener('close', () => toggle.setAttribute('aria-expanded', 'false'));
  menu.addEventListener('click', event => {
    const bounds = menu.getBoundingClientRect();
    if (event.target === menu && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) close();
  });
  menu.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    close(true);
    if (link.getAttribute('href')?.startsWith('#')) {
      event.preventDefault();
      history.replaceState(null, '', link.hash);
      document.getElementById(link.hash.slice(1))?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  }));
  matchMedia('(min-width:901px)').addEventListener('change', event => { if (event.matches) close(true); });
  window.addEventListener('pageshow', () => close(true));
}
