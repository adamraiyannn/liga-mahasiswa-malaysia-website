import './page-transitions.css';
import { sitePath } from './site-path';
import { setupNavigationPrefetch } from './navigation-prefetch';

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
let leaving = false;

export function navigatePage(url: string, replace = false): void {
  if (leaving) return;
  leaving = true;
  const target = sitePath(url);
  const navigate = (): void => { replace ? location.replace(target) : location.assign(target); };
  // Keep the departing document intact. Fading it to black before loading
  // the next document creates a blank frame on slower devices.
  navigate();
}

export function setupPageTransitions(): void {
  setupNavigationPrefetch();
  if (!reduced()) {
    const items = document.querySelectorAll<HTMLElement>('.route-intro>*,.registration-intro>*,.committee-section>h2,.committee-gallery .person-strip,.route-branches>li,.form-outline,.registration-form fieldset,.form-actions,.member-search,.card-design-picker,.member-search-status,.legal-content>*,.about-heading,.about-definition,.chapter-hero-copy>*,.chapter-hero-figure,.chapter-student-poster>.chapter-title,.chapter-about>*,.chapter-principles>h2,.chapter-principle-row,.chapter-principle-disclosure,.chapter-section-heading,.chapter-contact>*,.chapter-network');
    const reveal = (element: Element, order: number, initial = false): void => {
      element.animate([{ opacity: initial ? .65 : 0 }, { opacity: 1 }], {
        duration: initial ? 160 : 420, delay: initial ? 0 : Math.min(order * 55, 165), easing: 'ease-out', fill: 'backwards',
      });
    };
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        if (reduced()) return;
        reveal(entry.target, order++);
      });
    }, { threshold: 0.04 });
    let initialOrder = 0;
    items.forEach(item => {
      const bounds = item.getBoundingClientRect();
      // Start visible content synchronously before its first paint, avoiding
      // the visible -> hidden -> visible flash from the observer's first tick.
      if (bounds.height && bounds.top < innerHeight && bounds.bottom > 0) reveal(item, initialOrder++, true);
      else observer.observe(item);
    });
    window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !['http:', 'https:'].includes(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    event.preventDefault();
    navigatePage(url.href);
  });
  window.addEventListener('pageshow', () => {
    leaving = false;
    document.querySelector('main')?.getAnimations().forEach(animation => animation.cancel());
  });
}
