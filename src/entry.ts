// The original intro stays untouched. Only top-level entry visits redirect;
// embedded replay frames remain under their landing-page host's control.
import { navigatePage, setupPageTransitions } from './page-transitions';
if (window.top === window.self) {
  setupPageTransitions();
  const replay = document.querySelector<HTMLButtonElement>('.replay');
  const proceed = (): void => {
    if (!replay || replay.hidden || document.documentElement.classList.contains('is-intro')) return;
    if (getComputedStyle(replay).visibility !== 'visible') return;
    navigatePage('/utama/', true);
  };
  const observer = new MutationObserver(proceed);
  observer.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['class', 'style', 'hidden'] });
  proceed();
}
